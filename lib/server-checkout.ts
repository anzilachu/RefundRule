import 'server-only'
import { randomUUID } from 'node:crypto'
import type { CaseRecord } from '@/lib/package-content'
import { ApiError, db, env } from '@/lib/server-cases'

type Checkout = { session_id: string; checkout_url: string; created_at: string }
type Product = { price: { type: string; price: number; currency: string; tax_inclusive?: boolean;
  pay_what_you_want?: boolean; purchasing_power_parity?: boolean; discount?: number; discount_bps?: number } }

async function dodo<T>(path: string, body?: object): Promise<T> {
  const mode = env('DODO_PAYMENTS_ENVIRONMENT')
  if (!['test_mode', 'live_mode'].includes(mode)) throw new ApiError(503, 'Checkout configuration needs attention.')
  const host = mode === 'test_mode' ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com'
  const response = await fetch(host + path, {
    method: body ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(9000),
    headers: { Authorization: 'Bearer ' + env('DODO_PAYMENTS_API_KEY'), 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw new ApiError(503, 'Checkout is unavailable. Please try again later.')
  return response.json()
}

export async function checkout(row: CaseRecord) {
  const returnUrl = new URL(env('DODO_PAYMENTS_RETURN_URL'))
  returnUrl.searchParams.set('case', row.id)
  if (row.paid) return returnUrl.href
  if (row.assessment.status !== 'potential') throw new ApiError(422, 'This assessment needs further review.')
  const product = env('DODO_PAYMENTS_PRODUCT_ID')
  const lock = randomUUID()
  const claimed = await db<boolean>('rpc/claim_case_checkout', 'POST', { p_case: row.id, p_lock: lock })
  if (!claimed) throw new ApiError(409, 'Another checkout is updating this case. Try again in a moment.')
  try {
    const [last] = await db<Checkout[]>('case_checkouts?select=session_id,checkout_url,created_at&case_id=eq.' +
      row.id + '&order=created_at.desc&limit=1')
    const refunded = last && await db<{ payment_id: string }[]>('case_payments?select=payment_id&refunded=is.true&session_id=eq.' + encodeURIComponent(last.session_id) + '&limit=1')
    if (last && !refunded?.length) {
      const status = await dodo<{ payment_status: string | null }>('/checkouts/' + encodeURIComponent(last.session_id))
      if (['succeeded', 'processing', 'requires_merchant_action', 'requires_capture', 'partially_captured', 'partially_captured_and_capturable'].includes(status.payment_status || '')) {
        return returnUrl.href
      }
      const fresh = Date.now() - Date.parse(last.created_at) < 30 * 60 * 1000
      if (fresh && !['failed', 'cancelled'].includes(status.payment_status || '')) return last.checkout_url
    }
    const { price } = await dodo<Product>('/products/' + encodeURIComponent(product))
    if (price?.type !== 'one_time_price' || price.price !== 300 || price.currency !== 'USD' ||
        !price.tax_inclusive || price.pay_what_you_want || price.purchasing_power_parity ||
        price.discount || price.discount_bps) {
      throw new ApiError(503, 'The $3 package is unavailable until its checkout price is configured.')
    }
    const session = await dodo<{ session_id: string; checkout_url: string }>('/checkouts', {
      product_cart: [{ product_id: product, quantity: 1 }], billing_currency: 'USD',
      feature_flags: { allow_currency_selection: false, allow_discount_code: false },
      metadata: { app: 'refundrule', case_id: row.id },
      return_url: returnUrl.href, cancel_url: new URL('/cases/' + row.id, returnUrl).href,
    })
    if (!session.session_id || !session.checkout_url || new URL(session.checkout_url).protocol !== 'https:') {
      throw new ApiError(502, 'Checkout did not return a payment link. Please try again.')
    }
    await db('rpc/save_case_checkout', 'POST', { p_case: row.id, p_lock: lock, p_session: session.session_id,
      p_product: product, p_url: session.checkout_url })
    return session.checkout_url
  } finally {
    // Matching the lease prevents a late request from releasing a newer reservation.
    await db('dispute_cases?id=eq.' + row.id + '&checkout_lock=eq.' + lock, 'PATCH', {
      checkout_lock: null, checkout_locked_at: null,
    })
  }
}
