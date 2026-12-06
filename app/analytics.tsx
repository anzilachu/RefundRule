'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { GA_MEASUREMENT_ID, analyticsConsent, setAnalyticsConsent, track } from '@/lib/analytics'

export function Analytics() {
  const pathname = usePathname()
  const [consent, setConsent] = useState<'unknown' | 'granted' | 'denied'>('unknown')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('refundrule_analytics_consent')
      if (saved === 'granted' || saved === 'denied') setConsent(saved)
    } catch { setConsent('denied') }
  }, [])

  useEffect(() => {
    const publicPath = pathname === '/' || pathname === '/check' || pathname === '/cases'
    if (loaded && consent !== 'denied' && publicPath) track('page_view', { page_path: pathname || '/' })
  }, [loaded, consent, pathname])

  function accept() {
    setAnalyticsConsent('granted')
    setConsent('granted')
    window.gtag?.('consent', 'update', { analytics_storage: 'granted' })
  }
  function reject() {
    setAnalyticsConsent('denied')
    setConsent('denied')
    window.gtag?.('consent', 'update', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' })
  }

  return <>
    {consent !== 'denied' && <Script id="refundrule-ga4" src={'https://www.googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID} strategy="afterInteractive" onLoad={() => {
      window.dataLayer = window.dataLayer || []
      window.gtag = (...args: unknown[]) => { window.dataLayer?.push(args) }
      window.gtag('consent', 'default', { analytics_storage: consent === 'granted' ? 'granted' : 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 })
      window.gtag('js', new Date())
      window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, ads_data_redaction: true, anonymize_ip: true })
      if (consent === 'granted') window.gtag('consent', 'update', { analytics_storage: 'granted' })
      setLoaded(true)
    }} />}
    {consent === 'unknown' && <aside className="analytics-consent" aria-label="Analytics choices"><div><strong>Help us improve RefundRule</strong><p>We start with storage disabled, so basic measurement uses cookieless signals. We never send case details, emails, merchant names or payment information.</p></div><div className="analytics-consent-actions"><button type="button" className="analytics-reject" onClick={reject}>No analytics</button><button type="button" className="analytics-accept" onClick={accept}>Allow cookies</button></div></aside>}
  </>
}
