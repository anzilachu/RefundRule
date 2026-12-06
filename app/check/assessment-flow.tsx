'use client'

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { countryOptions, currencies, currencyPrecision, networks, scenarios, questionFor, type Assessment, type Facts } from '@/lib/rules'
import { track } from '@/lib/analytics'

type Step = 'purchase' | 'details' | 'report'
type Choice = '' | 'yes' | 'no'
function ChoiceField({ label, value, change }: { label: string; value: Choice; change: (v: Choice) => void }) {
  return <fieldset className="field"><legend>{label}</legend><div className="choice-row">
    {(['yes', 'no'] as const).map(v => <label key={v}><input type="radio" name={label} checked={value === v} required onChange={() => change(v)} />{v === 'yes' ? 'Yes' : 'No'}</label>)}
  </div></fieldset>
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

const scenarioGroups = Array.from(new Set(scenarios.map(scenario => scenario.category)))
const categoryIcons: Record<string, string> = {
  'Products & digital purchases': '▱',
  'Services & subscriptions': '◌',
  'Travel & bookings': '⌁',
  'Payments & billing': '⊕',
  'Products & services': '◇',
  'Payments & fraud': '◈',
  Other: '⋯',
}
const sellerIssuePaths = [
  ['undelivered', 'The order never arrived'],
  ['counterfeit', 'The item may be counterfeit'],
  ['damaged', 'The item was damaged or defective'],
  ['description', 'The item or service was misrepresented'],
  ['unauthorized', 'I did not authorize the payment'],
] as const

function ScenarioPicker({ value, change }: { value: string; change: (value: string) => void }) {
  const selected = scenarios.find(scenario => scenario.id === value)
  const [activeCategory, setActiveCategory] = useState(selected?.category ?? '')
  useEffect(() => { if (selected) setActiveCategory(selected.category) }, [selected?.category])
  if (selected) return <div className="field scenario-picker"><span className="scenario-field-label">What happened?</span><div className="scenario-selected"><span className="scenario-selected-icon" aria-hidden="true">{categoryIcons[selected.category] ?? '•'}</span><span className="scenario-selected-text">{selected.label}</span><button type="button" className="scenario-change" onClick={() => { setActiveCategory(selected.category); change('') }}>Change</button></div></div>
  return <fieldset className="field scenario-picker"><legend>What happened?</legend><div className="category-options" aria-label="Dispute categories">
    {scenarioGroups.map(category => <button type="button" key={category} className={activeCategory === category ? 'category-option selected' : 'category-option'} aria-expanded={activeCategory === category} onClick={() => setActiveCategory(activeCategory === category ? '' : category)}><span className="category-icon" aria-hidden="true">{categoryIcons[category] ?? '•'}</span><span className="category-label">{category}</span><span className="category-chevron" aria-hidden="true">{activeCategory === category ? '−' : '+'}</span></button>)}
  </div>{activeCategory && <div className="scenario-options" aria-label={activeCategory + ' scenarios'}>{scenarios.filter(scenario => scenario.category === activeCategory).map(scenario => <button type="button" key={scenario.id} className="scenario-option" onClick={() => change(scenario.id)}><span className="scenario-label">{scenario.label}</span><span aria-hidden="true">→</span></button>)}</div>}</fieldset>
}

async function post(path: string, body?: unknown) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.error || 'The service is unavailable. Please try again.')
  return data
}

export function AssessmentFlow() {
  const [step, setStep] = useState<Step>('purchase')
  const [network, setNetwork] = useState<Facts['network'] | ''>('')
  const [scenario, setScenario] = useState('')
  const [sellerIssue, setSellerIssue] = useState('')
  const [merchant, setMerchant] = useState('')
  const [country, setCountry] = useState('')
  const [currency, setCurrency] = useState('USD')
  const money = new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' })
  const increment = 10 ** -currencyPrecision(currency)
  const [amount, setAmount] = useState('')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [eventDate, setEventDate] = useState('')
  const [contactDate, setContactDate] = useState('')
  const [confirmed, setConfirmed] = useState<Choice>('')
  const [contacted, setContacted] = useState<Choice>('')
  const [domestic, setDomestic] = useState<Choice>('')
  const [resolved, setResolved] = useState<Choice>('')
  const [report, setReport] = useState<Assessment | null>(null)
  const [assessedFacts, setAssessedFacts] = useState<Partial<Facts> | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const lastStep = useRef(step)
  const selected = scenarios.find(s => s.id === scenario)
  const index = ['purchase', 'details', 'report'].indexOf(step)
  const title = step === 'purchase' ? 'Tell us about your purchase.' : step === 'details' ? 'What happened next?' : report?.title
  const today = new Date().toLocaleDateString('en-CA')
  const facts = { ...(country === 'CN' && domestic && { domestic: domestic === 'yes' }), network, scenario, currency, amount: Number(amount), country, merchant: merchant.trim(), purchaseDate, eventDate, contacted: contacted === 'yes', ...(contacted === 'yes' && { contactDate }), confirmed: confirmed === 'yes', resolved: resolved === 'yes' }
  useEffect(() => { track('assessment_started') }, [])
  useEffect(() => {
    if (lastStep.current !== step) {
      heading.current?.focus()
      lastStep.current = step
    }
  }, [step])

  function move(next: Step) { setError(''); setStep(next) }

  async function evaluate(event: FormEvent) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget as HTMLFormElement)
    if (step === 'purchase') {
      if (!scenario) { setError('Choose the situation that best matches your purchase.'); return }
      setPurchaseDate(String(fields.get('purchaseDate') ?? ''))
      move('details')
      return
    }
    if (scenario === 'misleading' && !sellerIssue) { setError('Choose the issue that best describes what happened.'); return }
    const submittedScenario = scenario === 'misleading' ? sellerIssue : scenario
    const submitted = {
      ...facts,
      scenario: submittedScenario,
      eventDate: String(fields.get('eventDate') ?? ''),
      ...(contacted === 'yes' && { contactDate: String(fields.get('contactDate') ?? '') }),
    }
    setEventDate(submitted.eventDate)
    if (submitted.contactDate) setContactDate(submitted.contactDate)
    setBusy(true)
    setError('')
    try {
      const data = await post('/api/assess', submitted)
      setReport(data.assessment)
      track('assessment_completed')
      if (data.assessment?.status === 'potential') track('eligible_assessment')
      setAssessedFacts(submitted as Partial<Facts>)
      setSaved(null)
      move('report')
    } catch (err) { setError(err instanceof Error ? err.message : 'Please check your answers.') }
    finally { setBusy(false) }
  }

  async function prepare() {
    setBusy(true)
    setError('')
    try {
      const id = saved ?? (await post('/api/cases', { answers: assessedFacts ?? facts })).id
      setSaved(id)
      const { url } = await post('/api/cases/' + id + '/checkout')
      track('begin_checkout')
      window.location.assign(url)
    } catch (err) { setError(err instanceof Error ? err.message : 'Please try again.') }
    finally { setBusy(false) }
  }

  return <div className={step === 'report' ? 'check-grid report-grid' : 'check-grid'}>
    <aside className="check-side">
      <p className="check-kicker">Dispute assessment</p>
      <ol aria-label="Assessment steps">{['The purchase', 'The circumstances', 'Your assessment'].map((s, i) => <li key={s} aria-current={index === i ? 'step' : undefined}><span>{i < index ? '✓' : '0' + (i + 1)}</span>{s}</li>)}</ol>
      <div className="case-note"><strong>Your purchase</strong><dl>
        <div><dt>Network</dt><dd>{network || '—'}</dd></div>
        <div><dt>Amount</dt><dd>{Number(amount) > 0 ? money.format(Number(amount)) : '—'}</dd></div>
        {merchant && <div><dt>Merchant</dt><dd>{merchant}</dd></div>}
      </dl></div>

    </aside>

    <section className="check-card" aria-labelledby="form-heading">
      <p className="check-kicker">{step === 'report' ? 'Your free assessment' : 'Step ' + (index + 1) + ' of 3'}</p>
      <h1 id="form-heading" tabIndex={-1} ref={heading}>{title}</h1>
      {step !== 'report' ? <form onSubmit={evaluate}>
        {step === 'purchase' ? <>
          <p className="check-intro">Use the details on your receipt or statement. Keep card numbers and banking credentials private.</p>
          <fieldset className="field"><legend>Which payment network did you use?</legend><div className="choice-row">{networks.map(n => <label key={n}><input type="radio" name="network" value={n} checked={network === n} required onChange={() => { setNetwork(n); setConfirmed('') }} />{n}</label>)}</div></fieldset>
          <ScenarioPicker value={scenario} change={value => { setScenario(value); setSellerIssue(''); setEventDate(''); setConfirmed('') }} />
          <Field label="Merchant or business name"><input required maxLength={100} value={merchant} onChange={e => setMerchant(e.target.value)} autoComplete="off" placeholder="Name on your receipt" /></Field>
          <div className="field-pair"><Field label="Disputed amount"><input type="number" required min={increment} step={increment} inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" /></Field>
          <Field label="Purchase currency"><select value={currency} onChange={e => setCurrency(e.target.value)}>{currencies.map(code => <option key={code}>{code}</option>)}</select></Field></div>
          <Field label={scenario === 'recurring' ? 'Date of disputed charge' : 'Purchase date'}><input name="purchaseDate" type="date" required max={today} defaultValue={purchaseDate} onChange={e => setPurchaseDate(e.target.value)} /></Field>
          <Field label="Where was your card issued?"><select required value={country} onChange={e => setCountry(e.target.value)}><option value="">Select country or region</option>{countryOptions.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
        </> : selected && <>
          <p className="check-intro">{selected.label} · {network}</p>
          {scenario === 'misleading' && <fieldset className="field scenario-picker seller-path-picker"><legend>Which issue best describes the situation?</legend><div className="scenario-options">{sellerIssuePaths.map(([id, label]) => <button type="button" key={id} className={sellerIssue === id ? 'scenario-option selected' : 'scenario-option'} aria-pressed={sellerIssue === id} onClick={() => setSellerIssue(id)}><span className="scenario-label">{label}</span><span aria-hidden="true">→</span></button>)}</div></fieldset>}
          <Field label={selected.dateLabel}><input name="eventDate" required type="date" defaultValue={eventDate} onChange={e => setEventDate(e.target.value)} /></Field>
          {country === 'CN' && <ChoiceField label="Was the merchant also in mainland China?" value={domestic} change={setDomestic} />}
          <ChoiceField label={network ? questionFor(sellerIssue || scenario, network) : selected.question} value={confirmed} change={setConfirmed} />
          <ChoiceField label="Have you contacted the merchant about this issue?" value={contacted} change={setContacted} />
          {contacted === 'yes' && <Field label="When did you contact the merchant?"><input name="contactDate" type="date" required max={today} defaultValue={contactDate} onChange={e => setContactDate(e.target.value)} /></Field>}
          <ChoiceField label="Has the merchant already resolved the disputed amount in full?" value={resolved} change={setResolved} />
        </>}
        {error && <p role="alert" className="check-error">{error}</p>}
        <div className="form-actions">{step === 'details' && <button type="button" className="plain-action" onClick={() => move('purchase')}>Back</button>}
        <button type="submit" className="check-button" disabled={busy}>{busy ? 'Checking…' : step === 'purchase' ? 'Continue' : 'Check my dispute'} <span aria-hidden="true">→</span></button></div>
      </form> : report && <>
        <p className="check-intro">{selected?.label} · {money.format(Number(amount))} · {network}</p>
        <section className="rule-box"><p className="check-kicker">Condition to discuss with your bank</p><h2>{report.code} · {report.condition}</h2><a href={report.sourceUrl} target="_blank" rel="noreferrer">{report.sourceTitle} ↗</a></section>
        {report.immediateAction && <section className="urgent-box"><p className="check-kicker">Act now · free bank support</p><h2>Contact your bank’s fraud team</h2><p>{report.immediateAction}</p></section>}
        {report.status === 'potential' && <section className="purchase-box">
          <h2>Prepare your dispute package</h2>
          <p>A bank-ready letter, evidence checklist, timeline, and submission guide. Save your progress as your case develops.</p>
          <div className="purchase-actions"><div className="purchase-dock"><button className="check-button" disabled={busy} onClick={prepare}>{busy ? 'Opening checkout…' : 'Get my package · US$3'}</button></div>
            <a href="/sample-dispute-package.pdf" target="_blank" rel="noreferrer">Preview sample PDF ↗</a></div>
          <small>One-time payment through Dodo. Reopen your case with your checkout email.</small>
        </section>}
        {error && <p role="alert" className="check-error">{error}</p>}
        <h2>How your answers fit</h2><ul className="report-list">{report.findings.map(x => <li key={x}>{x}</li>)}</ul>
        <h2>Timing</h2><p>{report.deadline}</p>
        <h2>Evidence to gather</h2><ul className="report-list">{report.evidence.map(x => <li key={x}>{x}</li>)}</ul>
        <p className="check-muted">Your bank confirms the filing deadline, eligibility, and outcome. You can submit directly through its official dispute channel for free.</p>
        <button className="plain-action edit-answers" onClick={() => move('details')}>← Edit my answers</button>
      </>}
    </section>
  </div>
}
