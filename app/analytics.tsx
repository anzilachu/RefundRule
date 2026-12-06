'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { GA_MEASUREMENT_ID, analyticsConsent, setAnalyticsConsent, track } from '@/lib/analytics'

// Google Consent Mode applies the stricter default only in regions where
// consent requirements commonly apply. Visitors elsewhere get standard
// standard GA4 measurement without an interrupting banner.
const restrictedRegions = ['AT','BE','BG','CH','CY','CZ','DE','DK','EE','ES','FI','FR','GB','GR','HR','HU','IE','IS','IT','LI','LT','LU','LV','MT','NL','NO','PL','PT','RO','SE','SI','SK']

export function Analytics() {
  const pathname = usePathname()
  const [consent, setConsent] = useState<'unknown' | 'granted' | 'denied'>('unknown')
  const [loaded, setLoaded] = useState(false)
  const [choicesOpen, setChoicesOpen] = useState(false)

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

  useEffect(() => {
    if (loaded && window.gtag && consent !== 'unknown') window.gtag('consent', 'update', { analytics_storage: consent === 'granted' ? 'granted' : 'denied' })
  }, [loaded, consent])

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
    {consent !== 'denied' && <>
      <Script id="refundrule-ga4-init" strategy="afterInteractive">{`window.dataLayer = window.dataLayer || []; window.gtag = window.gtag || function(){ window.dataLayer.push(arguments); }; window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }); window.gtag('consent', 'default', { analytics_storage: 'denied', region: ${JSON.stringify(restrictedRegions)}, wait_for_update: 500 });`}</Script>
      <Script id="refundrule-ga4" src={'https://www.googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID} strategy="afterInteractive" onLoad={() => {
        window.dataLayer = window.dataLayer || []
        window.gtag = window.gtag || ((...args: unknown[]) => { window.dataLayer?.push(args) })
        const granted = analyticsConsent() === 'granted'
        const debugMode = new URLSearchParams(window.location.search).get('rr_debug') === '1'
        window.gtag('js', new Date())
        window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, ads_data_redaction: true, anonymize_ip: true, ...(debugMode ? { debug_mode: true } : {}) })
        if (granted) window.gtag('consent', 'update', { analytics_storage: 'granted' })
        setLoaded(true)
      }} />
    </>}
    {consent === 'unknown' && <>
      {!choicesOpen && <button type="button" className="analytics-settings" onClick={() => setChoicesOpen(true)}>Privacy choices</button>}
      {choicesOpen && <aside className="analytics-consent" aria-label="Analytics choices"><div><strong>Help us improve RefundRule</strong><p>We start with storage disabled, so basic measurement uses cookieless signals. We never send case details, emails, merchant names or payment information.</p></div><div className="analytics-consent-actions"><button type="button" className="analytics-reject" onClick={reject}>No analytics</button><button type="button" className="analytics-accept" onClick={accept}>Allow cookies</button></div></aside>}
    </>}
  </>
}
