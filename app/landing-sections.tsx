import type { CSSProperties } from 'react'

const steps = [
  { number: '01', title: 'Describe the purchase', body: 'Choose your card network and tell us what happened. You can start without an account.' },
  { number: '02', title: 'Read your free assessment', body: 'See the relevant rule, timing estimate, and evidence to gather.' },
  { number: '03', title: 'Submit through your bank', body: 'Prepare the documents yourself or use the optional package. Your bank reviews the dispute.' },
]

const situations = [
  { title: 'Product never arrived', amount: '$350' },
  { title: 'Refund not received', amount: '$150' },
  { title: 'Subscription kept charging', amount: '$49' },
  { title: 'Hotel booking not honored', amount: '$600' },
  { title: 'Counterfeit item received', amount: '$250' },
  { title: 'Charged twice', amount: '$120' },
  { title: 'Not as described', amount: '$400' },
  { title: 'Cancelled service, no refund', amount: '$800' },
]

const packageItems = [
  { title: 'Personalized dispute letter', body: 'A clear draft based on the facts you provide.' },
  { title: 'Evidence checklist', body: 'Know which records to collect before you submit.' },
  { title: 'Applicable rules', body: 'Relevant dispute conditions and official references.' },
  { title: 'Case timeline', body: 'Organize purchase, delivery, contact, and dispute dates.' },
  { title: 'Bank submission guide', body: 'Understand how to use your bank’s own dispute process.' },
  { title: 'Case tracking and follow-up dates', body: 'Track progress and keep relevant dates and next steps in view.' },
]

function StepsSection() {
  return (
    <section className="landing-section steps-section" id="how-it-works" aria-labelledby="steps-heading">
      <div className="landing-section-heading" data-scroll-reveal>
        <p className="section-kicker font-mono">FROM QUESTION TO SUBMISSION</p>
        <h2 id="steps-heading">From purchase to bank submission.</h2>
      </div>
      <ol className="steps-list">
        {steps.map((step, index) => (
          <li className="step-item" data-scroll-reveal key={step.number} style={{ '--reveal-delay': `${index * 70}ms` } as CSSProperties}>
            <span className="step-number" aria-hidden="true">{step.number}</span>
            <div>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function AssessmentSection() {
  return (
    <section className="landing-section rules-section" id="rules" aria-labelledby="rules-heading">
      <div className="rules-copy" data-scroll-reveal>
        <p className="section-kicker font-mono">THE RULES BEHIND THE ANSWER</p>
        <h2 id="rules-heading">See the rule behind your result.</h2>
        <p className="section-lead">RefundRule is built around published Visa and Mastercard dispute rules. The assessment is structured and source-backed, so you can see why a condition may apply and what information still matters.</p>
        <ul className="rules-points">
          <li>Potential dispute conditions and reason codes</li>
          <li>Relevant deadlines and merchant-contact requirements</li>
          <li>Evidence to gather and possible reasons for rejection</li>
        </ul>
      </div>
      <article className="assessment-card" data-scroll-reveal id="assessment-preview" aria-label="Illustrative dispute assessment">
        <div className="assessment-card-label"><span className="assessment-indicator" /> ILLUSTRATIVE ASSESSMENT</div>
        <h3>Potentially eligible</h3>
        <p className="assessment-subtitle">Merchandise or services not received</p>
        <div className="assessment-summary">
          <div><span>Amount in dispute</span><strong>$350.00</strong></div>
          <div><span>Payment network</span><strong>VISA</strong></div>
          <div className="assessment-condition"><span>Potentially applicable condition</span><strong>13.1 — Merchandise / Services Not Received</strong></div>
        </div>
        <div className="assessment-checks" aria-label="Assessment factors">
          <div><span className="check-mark" aria-hidden="true">✓</span><span>Paid with an eligible card</span><strong>Matched</strong></div>
          <div><span className="check-mark" aria-hidden="true">✓</span><span>Product was not received</span><strong>Matched</strong></div>
          <div><span className="check-mark" aria-hidden="true">✓</span><span>Merchant has been contacted</span><strong>Matched</strong></div>
          <div><span className="pending-mark" aria-hidden="true">•</span><span>Supporting evidence</span><strong>Prepare next</strong></div>
        </div>
        <p className="assessment-disclaimer">Example only. Final eligibility and outcomes are determined by the issuing bank.</p>
      </article>
    </section>
  )
}

function SituationsSection() {
  return (
    <section className="landing-section situations-section" aria-labelledby="situations-heading">
      <div className="landing-section-heading situations-heading" data-scroll-reveal>
        <p className="section-kicker font-mono">COMMON REASONS PEOPLE ASK</p>
        <h2 id="situations-heading">Start with what happened to your purchase.</h2>
        <p>Choose the situation that best matches your purchase in the free assessment.</p>
      </div>
      <ul className="situations-grid">
        {situations.map((situation, index) => (
          <li className="situation-item" data-scroll-reveal key={situation.title} style={{ '--reveal-delay': `${(index % 4) * 55}ms` } as CSSProperties}>
            <span>{situation.title}</span>
            <strong>{situation.amount}</strong>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PackageSection() {
  return (
    <section className="landing-section package-section" id="pricing" aria-labelledby="package-heading">
      <div className="package-intro" data-scroll-reveal>
        <p className="section-kicker font-mono">OPTIONAL, ONE-TIME SUPPORT</p>
        <h2 id="package-heading">A dispute package for your bank.</h2>
        <p>If your assessment identifies a potential dispute, you can prepare your letter and organize the evidence for US$3.</p>
        <a className="package-cta" href="/sample-dispute-package.pdf" target="_blank" rel="noreferrer">Preview a sample PDF <span aria-hidden="true">→</span></a>
        <p><a className="primary-cta" href="/check">Check my dispute <span aria-hidden="true">→</span></a></p>
        <p className="package-free-note">You can always prepare and submit a dispute directly through your bank for free.</p>
      </div>
      <div className="package-details" data-scroll-reveal style={{ '--reveal-delay': '100ms' } as CSSProperties}>
        <div className="package-price-row"><span>PERSONALIZED DISPUTE PACKAGE</span><strong>$3 <small>one-time</small></strong></div>
        <ul className="package-list">
          {packageItems.map((item) => (
            <li key={item.title}>
              <span className="package-check" aria-hidden="true">✓</span>
              <div><strong>{item.title}</strong><p>{item.body}</p></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function LandingFooter() {
  return (
    <footer className="landing-footer" data-scroll-reveal>
      <div className="footer-brand-row">
        <a className="footer-brand" href="#top">RefundRule</a>
        <nav aria-label="Footer navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#rules">Rules</a>
          <a href="#pricing">Pricing</a><a href="/cases">My cases</a>
        </nav>
      </div>
      <p>RefundRule is an independent information and preparation tool. It is not a bank, payment processor, or legal service. RefundRule does not file disputes or guarantee outcomes. Your bank makes the final decision.</p>
    </footer>
  )
}

export function LandingSections() {
  return (
    <>
      <StepsSection />
      <AssessmentSection />
      <SituationsSection />
      <PackageSection />
      <LandingFooter />
    </>
  )
}
