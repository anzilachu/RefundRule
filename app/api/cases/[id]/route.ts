import { type NextRequest } from 'next/server'
import { ApiError, type Context, db, failure, json, objectBody, ownedCase, readProgress } from '@/lib/server-cases'

export async function GET(req: NextRequest, ctx: Context) {
  try {
    const row = await ownedCase(req, (await ctx.params).id)
    return json(row.paid ? row : { id: row.id, paid: false })
  }
  catch (e) { return failure(e) }
}

export async function PATCH(req: NextRequest, ctx: Context) {
  try {
    const row = await ownedCase(req, (await ctx.params).id)
    if (!row.paid) throw new ApiError(402, 'Payment confirmation is required to save case progress.')
    const body = await objectBody(req)
    const progress = readProgress(body, row.assessment.evidence, row.progress)
    const expected = body.expectedProgress === undefined ? row.progress : body.expectedProgress
    const match = '&progress=eq.' + encodeURIComponent(JSON.stringify(expected))
    const updated = await db<{id: string}[]>('dispute_cases?select=id&paid=is.true&id=eq.' + row.id + match, 'PATCH', { progress }, true)
    if (!updated.length) throw new ApiError(409, 'This case changed. Reload it before editing again.')
    return json({ progress })
  } catch (e) { return failure(e) }
}
