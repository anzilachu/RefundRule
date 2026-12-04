import type { NextRequest } from 'next/server'
import { validateFacts } from '@/lib/rules'
import { evaluateCase } from '@/lib/server-assessment'
import { failure, json, objectBody } from '@/lib/server-cases'

export async function POST(request: NextRequest) {
  let input
  try { input = await objectBody(request) }
  catch (error) { return failure(error) }

  let facts
  try { facts = validateFacts(input) }
  catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Check your purchase details.' }, 422)
  }
  return json({ assessment: await evaluateCase(facts) })
}
