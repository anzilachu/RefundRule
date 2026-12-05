import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { validateFacts, type Facts } from '@/lib/rules'

import { evaluateCase } from '@/lib/server-assessment'
import type { Progress, CaseRecord } from '@/lib/package-content'

export type Context = { params: Promise<{ id: string }> }
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export function json(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export function failure(e: unknown) {
  if (e instanceof ApiError) return json({ error: e.message }, e.status)
  return json({ error: 'The service is temporarily unavailable. Please try again.' }, 503)
}

export function env(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new ApiError(503, 'This service has not been configured yet.')
  return value
}

export async function db<T>(path: string, method = 'GET', body?: unknown, returnRows = false): Promise<T> {
  const key = env('SUPABASE_SERVICE_ROLE_KEY')
  const response = await fetch(new URL('/rest/v1/' + path, env('NEXT_PUBLIC_SUPABASE_URL')), {
    method, cache: 'no-store', signal: AbortSignal.timeout(10000),
    headers: {
      apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
      ...(returnRows ? { Prefer: 'return=representation' } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) throw new ApiError(503, 'Case storage is unavailable. Please try again.')
  const raw = await response.text()
  return raw ? JSON.parse(raw) : null
}

export function sameSite(req: NextRequest) {
  const origin = req.headers.get('origin')
  if ((origin && origin !== req.nextUrl.origin) || req.headers.get('sec-fetch-site') === 'cross-site') {
    throw new ApiError(403, 'Open this action from RefundRule.')
  }
}

export async function objectBody(req: NextRequest): Promise<Record<string, unknown>> {
  sameSite(req)
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
    throw new ApiError(415, 'Send a JSON request.')
  }
  const reader = req.body?.getReader()
  if (!reader) throw new ApiError(400, 'Missing request.')
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 16384) {
      await reader.cancel()
      throw new ApiError(413, 'The request is too large.')
    }
    chunks.push(value)
  }
  let data
  try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { throw new ApiError(400, 'Invalid request.') }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new ApiError(400, 'Invalid request.')
  return data
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const keyPattern = /^[A-Za-z0-9_-]{43}$/
const digest = (key: string) => createHash('sha256').update(key).digest('hex')

export async function verifiedEmail(req: NextRequest) {
  const token = req.cookies.get('cbl_session')?.value
  if (!token) return null
  const response = await fetch(new URL('/auth/v1/user', env('NEXT_PUBLIC_SUPABASE_URL')), {
    headers: { apikey: env('NEXT_PUBLIC_SUPABASE_ANON_KEY'), Authorization: 'Bearer ' + token },
    cache: 'no-store', signal: AbortSignal.timeout(10000),
  })
  if (response.status === 401 || response.status === 403) return null
  if (!response.ok) throw new ApiError(503, 'Email verification is temporarily unavailable.')
  const user = await response.json()
  return user.email_confirmed_at && typeof user.email === 'string' ? user.email.trim().toLowerCase() as string : null
}

export async function purchasedIds(email: string, id?: string) {
  const query = new URLSearchParams({select:'case_id', checkout_email:'eq.' + email})
  if (id) query.set('case_id','eq.' + id)
  return db<{case_id:string}[]>('purchased_case_owners?' + query)
}

export async function ownedCase(req: NextRequest, id: string) {
  if (!uuid.test(id)) throw new ApiError(404, 'Case not found.')
  const path = 'dispute_cases?select=id,answers,assessment,paid,progress&id=eq.' + id
  const key = req.cookies.get('cbl_' + id)?.value
  if (key && keyPattern.test(key)) {
    const [row] = await db<CaseRecord[]>(path + '&recovery_hash=eq.' + digest(key))
    if (row) return row
  }
  const email = await verifiedEmail(req)
  if (email && (await purchasedIds(email, id)).length) {
    const [row] = await db<CaseRecord[]>(path + '&paid=is.true')
    if (row) return row
  }
  throw new ApiError(404, 'Verify your checkout email to access this case.')
}

export function setAccess(result: NextResponse, id: string, key: string, req: NextRequest) {
  result.cookies.set('cbl_' + id, key, {
    path: '/api/cases/' + id, httpOnly: true, secure: req.nextUrl.protocol === 'https:',
    sameSite: 'lax', maxAge: 60 * 60 * 24 * 365,
  })
  return result
}

export async function createCase(req: NextRequest) {
  const { answers } = await objectBody(req)
  let facts: Facts
  try { facts = validateFacts(answers) }
  catch (e) { throw new ApiError(400, e instanceof Error ? e.message : 'Review your answers.') }
  const assessment = await evaluateCase(facts)
  if (assessment.status !== 'potential') throw new ApiError(422, 'Review the free assessment before preparing a paid package.')
  const key = randomBytes(32).toString('base64url')
  const [row] = await db<{id: string}[]>('dispute_cases?select=id', 'POST', {
    recovery_hash: digest(key), answers: facts, assessment,
  }, true)
  return setAccess(json({ id: row.id }, 201), row.id, key, req)
}

function dateOrEmpty(value: unknown): value is string {
  if (value === '') return true
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const d = new Date(value + 'T00:00:00Z')
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value
}

export function readProgress(body: Record<string, unknown>, options: string[], previous?: Progress): Progress {
  const { checked, stage, followUp, submittedOn, letterDraft } = body
  if (!Array.isArray(checked) || checked.length > options.length ||
    checked.some(x => typeof x !== 'string' || !options.includes(x)) ||
    !['preparing', 'submitted', 'under_review', 'resolved'].includes(String(stage)) ||
    !dateOrEmpty(followUp) || !dateOrEmpty(submittedOn) ||
    (letterDraft !== undefined && (typeof letterDraft !== 'string' || letterDraft.length > 20000))) {
    throw new ApiError(400, 'Check your case stage, dates, and evidence selections.')
  }
  return { checked: Array.from(new Set(checked)), stage: stage as Progress['stage'], followUp, submittedOn, ...(letterDraft !== undefined ? { letterDraft } : previous?.letterDraft ? { letterDraft: previous.letterDraft } : {}) }
}
