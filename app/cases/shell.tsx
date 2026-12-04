import type { ReactNode } from 'react'
import './workspace.css'

export function CaseShell({ children }: { children: ReactNode }) {
  return <main className="case-shell">
    <header className="case-header"><a className="brand" href="/" aria-label="RefundRule home"><span className="brand-mark" aria-hidden="true"><i/><i/></span>RefundRule</a><nav aria-label="Case navigation"><a href="/cases">My cases</a></nav></header>
    {children}
  </main>
}
