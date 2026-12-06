'use client'

import { useEffect, useState } from 'react'
import { ArrowUpRight, Download, FileText, Clock, ListChecks } from 'lucide-react'

import { amountLabel, dateLabel, packageContent, stages, type CaseRecord, type Progress } from '@/lib/package-content'
import { trackPurchaseOnce } from '@/lib/analytics'
import { CaseShell } from './shell'

export default function CaseWorkspace({ id, returning = false }: { id: string; returning?: boolean }) {
  const [record, setRecord] = useState<CaseRecord | null>(null)
  const [state, setState] = useState<'loading'|'pending'|'ready'|'locked'|'error'>('loading')
  const [refresh, setRefresh] = useState(0)
  const [polling, setPolling] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout>
    const controller = new AbortController()
    setState('loading'); setError(''); setPolling(false)
    async function load(attempt: number) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) { setState('locked'); return }
      try {
        const res = await fetch('/api/cases/' + id, { cache: 'no-store', signal: controller.signal })
        if (!active) return
        if (res.status === 403 || res.status === 404 || res.status === 401) { setState('locked'); setPolling(false); return }
        if (!res.ok) throw new Error('Could not load case')
        const data: CaseRecord = await res.json()
        if (!active) return
        setRecord(data)
        if (data.paid) {
          trackPurchaseOnce(data.id)
          setState('ready'); setPolling(false)
          if (returning) window.history.replaceState(null, '', '/cases/' + id)
        } else {
          setState('pending')
          // The hosted checkout can redirect before Dodo delivers the signed
          // webhook. Keep checking the server-side paid flag for up to ten
          // minutes; the browser never unlocks a case from the redirect alone.
          const again = returning && attempt < 120
          setPolling(again)
          if (again) timer = setTimeout(() => load(attempt + 1), 3000)
        }
      } catch { if (active) { setPolling(false); setState('error') } }
    }
    void load(0)
    return () => { active = false; clearTimeout(timer); controller.abort() }
  }, [id, refresh, returning])
  async function checkout() {
    setRetrying(true); setError('')
    try {
      const res = await fetch('/api/cases/' + id + '/checkout', { method: 'POST' })
      const data = await res.json()
      if (!res.ok || !data.url) throw new Error(data.error || 'Checkout is unavailable. Please try again.')
      window.location.assign(data.url)
    } catch (err) { setError(err instanceof Error ? err.message : 'Checkout could not open.'); setRetrying(false) }
  }
  if (state === 'ready' && record) return <CaseShell><PaidCase initial={record}/></CaseShell>
  return <CaseShell><section className="case-message" aria-live="polite">
    {state === 'loading' && <><h1>Opening your case…</h1><p>Checking your private case and payment status.</p></>}
    {state === 'locked' && <><h1>Open your case</h1><p>Verify the email you used at checkout to access this case.</p><a className="case-cta" href="/cases">Verify checkout email</a></>}
    {state === 'error' && <><h1>We couldn’t load your case</h1><p>Check your connection and try again.</p><button className="case-cta" onClick={() => setRefresh(n => n + 1)}>Try again</button></>}
    {state === 'pending' && <><span className="case-status"><Clock size={16}/> Awaiting confirmation</span><h1>{returning ? 'Checking your payment' : 'Your package is waiting'}</h1><p>{polling ? 'Dodo Payments is confirming your purchase. This page checks the verified server record automatically.' : 'Your payment may still be reaching our secure confirmation service. Refresh here, or open My cases with the checkout email once confirmation arrives.'}</p>
      <div className="case-actions"><button className="case-secondary" onClick={() => setRefresh(n => n + 1)}>Refresh status</button><a className="case-secondary" href="/cases">Open My cases</a>{!polling && <button className="case-cta" disabled={retrying} onClick={checkout}>{retrying ? 'Opening checkout…' : 'Open $3 checkout'}</button>}</div></>}
    {error && <p role="alert">{error}</p>}
  </section></CaseShell>
}

function PaidCase({ initial }: { initial: CaseRecord }) {
  const [record, setRecord] = useState(initial)
  const [draft, setDraft] = useState<Progress>(initial.progress)
  const [letterDraft, setLetterDraft] = useState(initial.progress.letterDraft ?? '')
  const [saving, setSaving] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [notice, setNotice] = useState('')
  const [pdfError, setPdfError] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const dirty = JSON.stringify(draft) !== JSON.stringify(record.progress)
  const content = packageContent({ ...record, progress: draft })
  const { answers, assessment } = record

  useEffect(() => {
    if (!dirty) return
    function preventLoss(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', preventLoss)
    return () => window.removeEventListener('beforeunload', preventLoss)
  }, [dirty])
  async function save(next: Progress) {
    setSaving(true)
    setNotice('Saving…')
    try {
      const res = await fetch('/api/cases/' + record.id, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...next, expectedProgress: record.progress }),
      })
      if (res.status === 409) {
        const response = await fetch('/api/cases/' + record.id, { cache: 'no-store' })
        if (!response.ok) throw new Error('Reload failed')
        const current: CaseRecord = await response.json()
        setDraft(current.progress)
        setLetterDraft(current.progress.letterDraft ?? '')
        setRecord(current)
        setNotice('This case changed in another window. The latest progress is shown. Please repeat your change.')
        return
      }
      if (!res.ok) throw new Error('Save failed')
      setRecord(previous => ({ ...previous, progress: next }))
      setNotice('All changes saved')
    } catch { setNotice('Couldn’t save your progress. Retry below.') }
    finally { setSaving(false) }
  }
  function update(change: Partial<Progress>) {
    const next = { ...draft, ...change }
    setDraft(next)
    void save(next)
  }
  async function copyLetter() {
    try {
      await navigator.clipboard.writeText(editableLetter)
      setCopyStatus('Copied')
    } catch { setCopyStatus('Select the letter below to copy it manually.') }
  }
  const editableLetter = letterDraft || content.generatedLetter.join('\n\n')
  const nextStep = draft.stage === 'resolved' ? 'Keep a copy of your bank’s decision.'
    : draft.stage !== 'preparing' ? 'Check for messages from your bank and record your next follow-up.'
    : draft.checked.length < assessment.evidence.length ? 'Gather the records below, then review your letter.'
    : 'Review your letter and submit it with your evidence through your bank.'
  async function download() {
    setDownloading(true); setPdfError('')
    try {
      const { buildPackagePdf } = await import('@/lib/package-pdf')
      const doc = buildPackagePdf({ ...record, progress: draft })
      await doc.save('RefundRule-' + record.id.slice(0,8) + '.pdf', { returnPromise: true })
    } catch { setPdfError('The PDF could not be created. Please try again.') }
    finally { setDownloading(false) }
  }
  return <>
    <div className="case-intro"><span className="case-id">CASE / {record.id.slice(0,8).toUpperCase()}</span><h1>Your dispute package</h1><p>{content.scenario.label} · {answers.merchant}</p></div>
    <div className="case-banner"><div><span>{answers.network} transaction</span><strong>{amountLabel(answers.amount, answers.currency)}</strong><small>Purchased {dateLabel(answers.purchaseDate)}</small></div><div><button className="case-cta" onClick={download} disabled={downloading}><Download size={18}/>{downloading ? 'Preparing PDF…' : 'Download package PDF'}</button>{pdfError && <p role="alert">{pdfError}</p>}</div></div>
    <div className="case-next"><strong>Next step</strong><span>{nextStep}</span></div>
    <section className="case-editor"><div className="case-grid"><section className="case-panel"><div className="case-panel-title"><ListChecks/><h2>Evidence checklist</h2></div><p>{draft.checked.length} of {assessment.evidence.length} ready. Keep the documents on your device and send copies directly to your bank.</p>
      <progress aria-label="Evidence gathered" max={assessment.evidence.length} value={draft.checked.length}/><div className="case-checks">
      {assessment.evidence.map(item => <label key={item}><input type="checkbox" disabled={saving} checked={draft.checked.includes(item)} onChange={e => update({ checked: e.target.checked ? [...draft.checked, item] : draft.checked.filter(i => i !== item) })}/>{item}</label>)}</div></section>
    <section className="case-panel"><div className="case-panel-title"><Clock/><h2>Case tracker</h2></div><div className="case-form"><label>Current stage<select disabled={saving} value={draft.stage} onChange={e => update({ stage: e.target.value as Progress['stage'] })}>{Object.entries(stages).map(([key,label]) => <option value={key} key={key}>{label}</option>)}</select></label>
      <label>Submitted to bank on<input type="date" disabled={saving} min={answers.purchaseDate} max={new Date().toLocaleDateString('en-CA')} value={draft.submittedOn} onChange={e => update({ submittedOn: e.target.value })}/></label>
      <label>Next follow-up<input type="date" disabled={saving} value={draft.followUp} onChange={e => update({ followUp: e.target.value })}/></label></div></section></div>
      <div className="case-save">{dirty && !saving && <button className="case-secondary" onClick={() => save(draft)}>Retry save</button>}<span role="status">{notice || (dirty ? 'Unsaved changes' : '')}</span></div></section>
    <section className="case-panel case-details"><div className="case-panel-title"><FileText/><h2>Inside your package</h2></div>
      <details open><summary>Personalized bank-facing dispute letter</summary><p>Edit the draft with your name, contact details and any facts your bank should know. It is saved privately with your case when you leave the editor.</p><textarea className="case-letter-editor" value={editableLetter} onChange={e => setLetterDraft(e.target.value)} onBlur={() => update({ letterDraft: letterDraft.trim() ? letterDraft : undefined })} aria-label="Editable dispute letter" /><div className="case-letter-actions"><button type="button" className="case-secondary case-copy" onClick={copyLetter}>Copy letter</button> <span role="status">{copyStatus || (letterDraft ? 'Draft saved with your case' : 'Generated draft — personalize before sending')}</span></div></details>
      <details open><summary>Case readiness check</summary><p>{content.readiness.length ? 'Resolve these items before submitting:' : 'Your package has the information currently needed for preparation.'}</p>{content.readiness.length ? <ul>{content.readiness.map(item => <li key={item}>{item}</li>)}</ul> : <p className="case-ready">Ready for your final review</p>}</details>
      <details><summary>Evidence preparation instructions</summary><p>These are practical preparation notes. Your bank may request different or additional records.</p><ul className="case-evidence-guide">{content.evidencePreparation.map(item => <li key={item.item}><strong>{item.item}</strong><span>{item.instruction}</span></li>)}</ul></details>
      <details><summary>Applicable dispute rules</summary><h3>{assessment.code} · {assessment.condition}</h3><ul>{assessment.findings.map(f => <li key={f}>{f}</li>)}</ul><p>{assessment.deadline}</p><a className="case-link" href={assessment.sourceUrl} target="_blank" rel="noreferrer">{assessment.sourceTitle} <ArrowUpRight size={15}/></a><p>Final eligibility and deadlines are determined by your issuing bank.</p></details>
      <details><summary>Case timeline</summary><ul className="case-timeline">{content.timeline.map(item => <li key={item.date + item.label}><time>{dateLabel(item.date)}</time>{item.label}</li>)}</ul></details>
      <details><summary>Bank submission guide</summary><ol>{content.guide.map(step => <li key={step}>{step}</li>)}</ol></details>
      <details><summary>Follow-up letter templates</summary><p>Copy a template, adjust the details, and send it through your bank’s official secure channel.</p>{Object.entries(content.templates).map(([key, value]) => <div className="case-template" key={key}><h3>{key === 'merchantFollowUp' ? 'Merchant follow-up' : key === 'bankInformation' ? 'Reply to a bank information request' : 'Request reconsideration after rejection'}</h3><pre>{value}</pre><button type="button" className="case-secondary" onClick={() => navigator.clipboard.writeText(value)}>Copy template</button></div>)}</details>
      <details><summary>Responding to bank requests or rejection</summary><ul>{content.responseGuide.map(step => <li key={step}>{step}</li>)}</ul></details>
    </section></>
}
