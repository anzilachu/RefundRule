'use client'

import { Analytics } from '@vercel/analytics/next'
import { useEffect, useState, type CSSProperties } from 'react'
import { LandingSections } from './landing-sections'
import { ScrollMotion } from './scroll-motion'

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <i />
      <i />
    </span>
  )
}

function Arrow() {
  return <span aria-hidden="true" className="arrow">→</span>
}

function AnalysisCard() {
  return (
      <div className="visual" data-scroll-reveal style={{ '--reveal-delay': '120ms' } as CSSProperties}>
      <picture className="analysis-artwork">
        <img
          src="/premium-dispute-card.png"
          alt="Dispute analysis card showing a potentially eligible merchandise-not-received case and three steps to submit it to the bank"
          width="1448"
          height="1086"
          fetchPriority="high"
        />
      </picture>
    </div>
  )
}

const metrics = [
  { icon: 'layers', value: 'Real rules', lines: <>Official network<br />sources</> },
  { icon: 'users', value: 'Private by design', lines: <>No banking<br />credentials</> },
  { icon: 'globe', value: 'Just $3', lines: <>Optional dispute<br />package</> },
]

function MetricIcon({ kind }: { kind: string }) {
  if (kind === 'users') return <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12" cy="10" r="5"/><path d="M3 27v-2a9 9 0 0 1 18 0v2M21 6a5 5 0 0 1 0 10M25 19a8 8 0 0 1 4 7v1"/></svg>
  if (kind === 'layers') return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 4 13 7-13 7-13-7 13-7Z"/><path d="m4 16 12 7 12-7M4 21l12 7 12-7"/></svg>
  return <svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13"/><path d="M3 16h26M16 3a21 21 0 0 1 0 26M16 3a21 21 0 0 0 0 26M6 8h20M6 24h20"/></svg>
}

export default function Page() {
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    if (window.location.hash.includes('access_token=') || window.location.hash.includes('error_code=otp_')) {
      window.location.replace('/cases' + window.location.hash)
    }
  }, [])
  useEffect(() => {
    if (!menuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])
  return (
    <main className="page-shell">
      <ScrollMotion />
      <header className="site-header">
        <a className="brand" href="#top" aria-label="RefundRule home"><BrandMark /><span>RefundRule</span></a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a href="#how-it-works">How it works</a><a href="#rules">Rules</a><a href="#pricing">Pricing</a><a href="/cases">My cases</a>
        </nav>
        <div className="header-actions"><a className="header-cta" href="/check">Check a dispute <Arrow /></a></div>
        <a className="mobile-case-link" href="/cases">My cases</a>
        <button className="menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><span /><span /><span /></button>
        {menuOpen && <><button className="menu-backdrop" aria-label="Dismiss navigation menu" onClick={() => setMenuOpen(false)} /><nav className="mobile-menu" aria-label="Mobile navigation"><a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a><a href="#rules" onClick={() => setMenuOpen(false)}>Rules</a><a href="#pricing" onClick={() => setMenuOpen(false)}>Pricing</a><a href="/cases" onClick={() => setMenuOpen(false)}>My cases</a><a href="/check" onClick={() => setMenuOpen(false)}>Check a dispute</a></nav></>}
      </header>

      <section className="hero" id="top">
        <div className="hero-copy" data-scroll-reveal>
          <div className="trust-row">
            <span className="visa-wordmark">VISA</span><span className="brand-divider" />
            <span className="mastercard" aria-label="Mastercard"><i /><i /></span>
            <span className="rules-badge">Built on official dispute rules</span>
          </div>
          <h1 className="desktop-title">Your money might<br className="desktop-break" /> <em>not be lost.</em></h1>
          <h1 className="mobile-title">Your money might<br /><em>not be lost.</em></h1>
          <p className="hero-description">Refund refused? Order never arrived? Charged unfairly? Find out if you can get your money back using the actual dispute rules of Visa and Mastercard.</p>
          <div className="hero-actions">
            <a className="primary-cta" href="/check">Check my refund options <Arrow /></a>
            <a className="video-link" href="#how-it-works"><span className="play-button"><span /></span><span>See how it works</span></a>
          </div>
          <p className="hero-reassurance">Free assessment. No sign-up. No card details.</p>
          <section className="metrics" aria-label="Platform coverage">
            {metrics.map((metric) => <article className="metric" key={metric.value}><MetricIcon kind={metric.icon} /><div><strong>{metric.value}</strong><p>{metric.lines}</p></div></article>)}
          </section>
        </div>
        <AnalysisCard />
      </section>
      <LandingSections />
      {process.env.NODE_ENV === 'production' && <Analytics />}
    </main>
  )
}
