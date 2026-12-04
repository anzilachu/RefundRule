'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { CaseShell } from './shell'
import { dateLabel, stages } from '@/lib/package-content'

type Purchase = { id: string; merchant: string; stage: keyof typeof stages; purchase_date: string }
type Library = { email: string | null; cases: Purchase[] }

async function readLibrary(): Promise<Library> {
  const res = await fetch('/api/cases', {cache:'no-store'})
  if (!res.ok) throw new Error('Your cases could not be loaded. Please try again.')
  return res.json()
}

export default function CasesPage() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const accessToken = hash.get('access_token')
    const authError = hash.get('error_description')
    if (accessToken) {
      window.history.replaceState({}, '', '/cases')
      fetch('/api/cases/session', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({email: hash.get('user_email') || '', accessToken}),
      }).then(async response => {
        if (!response.ok) throw new Error((await response.json()).error || 'This email link has expired. Request a new one.')
        return readLibrary()
      }).then(value => { if (active) setLibrary(value) }).catch(e => { if (active) setError(e.message) })
    } else if (authError && active) {
      window.history.replaceState({}, '', '/cases')
      setError('This email link has expired. Request a new one.')
    }
    readLibrary().then(value => { if (active) setLibrary(value) }).catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/cases/session', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({email:email.trim(), ...(sent && {code:code.trim()})}),
      })
      if (!res.ok) throw new Error((await res.json()).error || 'Please try again.')
      if (sent) setLibrary(await readLibrary())
      else setSent(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Please try again.') }
    finally { setBusy(false) }
  }

  async function signOut() {
    setBusy(true)
    try {
      const res = await fetch('/api/cases/session', {method:'DELETE'})
      if (!res.ok) throw new Error()
      setLibrary({email:null,cases:[]}); setEmail(''); setCode(''); setSent(false); setError('')
    } catch { setError('Could not sign out. Try again.') }
    finally { setBusy(false) }
  }

  return <CaseShell><div className="case-intro"><h1>My cases</h1>
    <p>{library?.email ? library.email : 'Use the email you entered at checkout to open your purchased packages.'}</p></div>
    <section className="case-panel">
      {library?.email ? <>
        {library.cases.length ? <ul className="case-recent">{library.cases.map(item => <li key={item.id}><a href={'/cases/' + item.id}><span><strong>{item.merchant}</strong><br/>{dateLabel(item.purchase_date)} · {stages[item.stage]}</span><span aria-hidden="true">↗</span></a></li>)}</ul> : <p>No purchased packages are linked to this email yet. <a className="case-link" href="/check">Check a dispute</a></p>}
        <button className="case-secondary" disabled={busy} onClick={signOut}>Sign out</button>
      </> : library ? <form className="case-form" onSubmit={submit}>
        {sent ? <><p>Enter the code from {email}, or open the confirmation link in that email.</p><label>Email verification code<input autoComplete="one-time-code" inputMode="numeric" required pattern="[0-9]{6,10}" value={code} onChange={e=>setCode(e.target.value)} /></label></> :
          <label>Checkout email<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} /></label>}
        <button className="case-cta" disabled={busy}>{busy ? 'Please wait…' : sent ? 'Open my cases' : 'Email me a code'}</button>
        {sent && <button type="button" className="case-link" disabled={busy} onClick={()=>{setSent(false);setError('');setCode('')}}>Use another email or resend</button>}
      </form> : error ? <button className="case-secondary" onClick={()=>location.reload()}>Try again</button> : <p>Loading your cases…</p>}
      {error && <p role="alert">{error}</p>}
    </section></CaseShell>
}
