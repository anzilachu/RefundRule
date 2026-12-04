import 'server-only'
import { assess, ruleCatalog, type Facts } from './rules'

type Rule = typeof ruleCatalog[number]

async function publishedRule(facts: Facts): Promise<Rule | undefined> {
  const project = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!project || !serviceKey) return

  const url = new URL('/rest/v1/dispute_rules', project)
  url.searchParams.set('select', 'definition')
  url.searchParams.set('payment_network', 'eq.' + facts.network)
  url.searchParams.set('dispute_category', 'eq.' + facts.scenario)
  const response = await fetch(url, {
    headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey },
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(2000),
  })
  if (!response.ok) return
  const rows: {definition: Rule}[] = await response.json()
  const rule = rows[0]?.definition
  if (rule?.network === facts.network && rule.scenario === facts.scenario) return rule
}

export async function evaluateCase(facts: Facts) {
  try {
    const rule = await publishedRule(facts)
    if (rule) return assess(facts, new Date(), [rule])
  } catch {
    // The versioned local catalog also serves installations before the first migration.
  }
  return assess(facts)
}
