import CaseWorkspace from '../cases/workspace'
import { CaseShell } from '../cases/shell'

export default async function SuccessPage({ searchParams }: { searchParams: Promise<{ case?: string }> }) {
  const { case: id } = await searchParams
  if (!id || typeof id !== 'string') return <CaseShell><section className="case-message"><h1>Find your dispute package</h1><p>Open your saved case to check payment confirmation and access your documents.</p><a className="case-cta" href="/cases">Open my cases</a></section></CaseShell>
  return <CaseWorkspace id={id} returning />
}
