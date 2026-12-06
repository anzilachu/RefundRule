export const GA_MEASUREMENT_ID = 'G-PNFCJ9ECF3'
const CONSENT_KEY = 'refundrule_analytics_consent'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export function analyticsConsent() {
  if (typeof window === 'undefined') return 'denied' as const
  try {
    const value = window.localStorage.getItem(CONSENT_KEY)
    return value === 'denied' ? 'denied' : value === 'granted' ? 'granted' : 'unknown'
  } catch { return 'unknown' as const }
}

export function setAnalyticsConsent(value: 'granted' | 'denied') {
  try { window.localStorage.setItem(CONSENT_KEY, value) } catch { /* private browsing may block storage */ }
}

export function track(event: string, params: Record<string, string | number | boolean> = {}) {
  if (analyticsConsent() === 'denied' || typeof window === 'undefined' || typeof window.gtag !== 'function') return
  window.gtag('event', event, params)
}

export function trackPurchaseOnce(caseId: string) {
  if (typeof window === 'undefined' || analyticsConsent() === 'denied') return
  const key = 'refundrule_purchase_recorded:' + caseId
  try {
    if (window.localStorage.getItem(key) === '1') return
    window.localStorage.setItem(key, '1')
  } catch { return }
  // The verified purchase happens on a private case route. Override GA's
  // automatic location with a public, non-identifying route.
  track('purchase', { currency: 'USD', value: 3, page_location: window.location.origin + '/success' })
}
