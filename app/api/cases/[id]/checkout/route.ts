import { type NextRequest } from 'next/server'
import { type Context, failure, json, ownedCase, sameSite } from '@/lib/server-cases'
import { checkout } from '@/lib/server-checkout'

export async function POST(req: NextRequest, ctx: Context) {
  try {
    sameSite(req)
    const row = await ownedCase(req, (await ctx.params).id)
    return json({ url: await checkout(row) })
  } catch (e) { return failure(e) }
}
