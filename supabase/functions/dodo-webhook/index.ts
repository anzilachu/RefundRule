import { Webhook } from 'npm:standardwebhooks@1.0.0'

type Payment = {
  customer?: { email?: string }
  payment_id: string
  metadata?: { app?: string; case_id?: string }
  checkout_session_id: string
  status: string
  total_amount: number
  currency: string
  refund_status?: string
  product_cart?: { product_id: string; quantity: number }[]
}

export async function handle(req: Request) {
  if (req.method !== 'POST') return new Response('POST required', { status: 405 })
  const secret = Deno.env.get('DODO_PAYMENTS_WEBHOOK_KEY')?.trim()
  if (!secret) return new Response('Webhook not configured', { status: 503 })

  const headers = new Headers(req.headers)
  console.log(JSON.stringify({
    event: 'dodo_webhook_received',
    hasWebhookId: Boolean(headers.get('webhook-id')),
    hasWebhookTimestamp: Boolean(headers.get('webhook-timestamp')),
    hasWebhookSignature: Boolean(headers.get('webhook-signature')),
  }))

  let event: { type: string; data?: { payment_id?: string } }
  try {
    event = new Webhook(secret).verify(await req.text(), Object.fromEntries(headers)) as typeof event
  } catch (error) {
    console.error(JSON.stringify({
      event: 'dodo_webhook_signature_failed',
      message: error instanceof Error ? error.message : 'unknown signature error',
    }))
    return new Response('Invalid signature', { status: 401 })
  }
  if (event.type !== 'payment.succeeded' && event.type !== 'refund.succeeded') return new Response('Ignored')
  const paymentId = event.data?.payment_id
  if (!paymentId || !/^[A-Za-z0-9_-]{1,100}$/.test(paymentId)) return new Response('Missing payment ID', { status: 400 })

  const mode = Deno.env.get('DODO_PAYMENTS_ENVIRONMENT')
  const apiKey = Deno.env.get('DODO_PAYMENTS_API_KEY')
  const dbUrl = Deno.env.get('SUPABASE_URL')
  const dbKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!['test_mode', 'live_mode'].includes(mode || '') || !apiKey || !dbUrl || !dbKey) {
    return new Response('Webhook not configured', { status: 503 })
  }
  try {
    // Look up current settlement data, including refunds delivered before the success event.
    const host = mode === 'test_mode' ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com'
    const response = await fetch(host + '/payments/' + paymentId, {
      headers: { Authorization: 'Bearer ' + apiKey }, signal: AbortSignal.timeout(9000),
    })
    if (!response.ok) return new Response('Payment lookup unavailable', { status: 503 })
    const payment: Payment = await response.json()
    if (payment.metadata?.app !== 'refundrule' && payment.metadata?.app !== 'chargebacklens') return new Response('Ignored')
    const cart = payment.product_cart
    if (payment.payment_id !== paymentId || payment.status !== 'succeeded' ||
      payment.currency !== 'USD' || payment.total_amount !== 300 ||
      !payment.metadata.case_id || !payment.checkout_session_id ||
      !cart || cart.length !== 1 || cart[0].quantity !== 1 || !cart[0].product_id) {
      return new Response('Payment does not match the package', { status: 422 })
    }
    if (event.type === 'refund.succeeded' && !payment.refund_status) {
      return new Response('Awaiting refund confirmation', { status: 503 })
    }
    if (!payment.customer?.email) return new Response('Missing checkout email', { status: 503 })
    const saved = await fetch(new URL('/rest/v1/rpc/settle_case_purchase', dbUrl), {
      method: 'POST', signal: AbortSignal.timeout(9000),
      headers: { apikey: dbKey, Authorization: 'Bearer ' + dbKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_case: payment.metadata.case_id, p_session: payment.checkout_session_id, p_email: payment.customer.email,
        p_product: cart[0].product_id, p_payment: paymentId, p_refunded: payment.refund_status === 'full',
      }),
    })
    if (!saved.ok) return new Response('Case settlement unavailable', { status: 503 })
    return new Response('Recorded')
  } catch {
    return new Response('Settlement unavailable', { status: 503 })
  }
}

if (import.meta.main) Deno.serve(handle)
