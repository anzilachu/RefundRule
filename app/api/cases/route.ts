import { type NextRequest } from 'next/server'
import { createCase, failure, verifiedEmail, json, db } from '@/lib/server-cases'

export async function GET(req: NextRequest) {
  try {
    const email = await verifiedEmail(req)
    if (!email) return json({ email:null, cases:[] })
    const rows = await db('rpc/list_purchased_cases','POST',{p_email:email})
    return json({email,cases:rows})
  } catch (e) { return failure(e) }
}

export async function POST(req: NextRequest) {
  try { return await createCase(req) }
  catch (e) { return failure(e) }
}
