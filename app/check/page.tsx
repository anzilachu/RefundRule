import type { Metadata } from 'next'
import { AssessmentFlow } from './assessment-flow'
import './check.css'

export const metadata: Metadata = { title: 'Check your refund options | RefundRule' }

export default function CheckPage() {
  return <main className="check-shell">
    <header className="check-header">
      <a className="brand" href="/"><span className="brand-mark" aria-hidden="true"><i/><i/></span>RefundRule</a>
      <a href="/cases">My cases <span aria-hidden="true">↗</span></a>
    </header>
    <AssessmentFlow />
  </main>
}
