import { NextRequest } from 'next/server'
import { ApiError, env, failure, json, objectBody, sameSite, verifiedEmail, purchasedIds } from '@/lib/server-cases'

export async function POST(req: NextRequest) {
  try {
    const { email, code, accessToken } = await objectBody(req)
    const linkToken = typeof accessToken === 'string' ? accessToken : undefined
    const requestedEmail = typeof email === 'string' ? email.trim() : ''
    if ((!linkToken && (!requestedEmail || !/^[^\s@]+@[^\s@]+$/.test(requestedEmail))) || requestedEmail.length > 254) {
      throw new ApiError(400, 'Enter your checkout email.')
    }
    const verify = code !== undefined
    if (verify && (typeof code !== 'string' || !/^\d{6,10}$/.test(code))) {
      throw new ApiError(400, 'Enter the code from your email.')
    }
    if (linkToken) {
      const userResponse = await fetch(new URL('/auth/v1/user', env('NEXT_PUBLIC_SUPABASE_URL')), {
        method: 'GET', cache: 'no-store', signal: AbortSignal.timeout(10000),
        headers: {apikey: env('NEXT_PUBLIC_SUPABASE_ANON_KEY'), Authorization: 'Bearer ' + linkToken},
      })
      if (!userResponse.ok) throw new ApiError(401, 'That email link is invalid or expired. Request a new one.')
      const user = await userResponse.json()
      if (!user.email) throw new ApiError(401, 'That email link has no verified address.')
      const result = json({ok:true})
      result.cookies.set('cbl_session', linkToken, {
        path:'/api/cases', httpOnly:true, secure:req.nextUrl.protocol === 'https:', sameSite:'lax', maxAge:3600,
      })
      return result
    }
    const response = await fetch(new URL('/auth/v1/' + (verify ? 'verify' : 'otp'), env('NEXT_PUBLIC_SUPABASE_URL')), {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(10000),
      headers: {apikey: env('NEXT_PUBLIC_SUPABASE_ANON_KEY'), 'Content-Type': 'application/json'},
      // The root URL is the existing Supabase Site URL. The homepage forwards
      // the returned auth hash to /cases, so this also works before a /cases
      // redirect is added to the project's allowlist.
      body: JSON.stringify(verify ? {email, token: code, type:'email'} : {email, create_user:true, redirect_to: req.nextUrl.origin}),
    })
    if (response.status === 429) throw new ApiError(429, 'Wait a minute before requesting or entering another code.')
    if (!response.ok) {
      if (verify) throw new ApiError(401, 'That code is invalid or expired. Request a new one.')
      const detail = await response.json().catch(() => null) as {msg?: unknown; message?: unknown; error_description?: unknown} | null
      const reason = [detail?.msg, detail?.message, detail?.error_description].find(value => typeof value === 'string')
      throw new ApiError(503, reason ? 'Supabase could not send the email: ' + reason : 'Supabase could not send the email. Check the SMTP settings and sender address.')
    }
    const result = json({ok:true})
    if (verify) {
      const session = await response.json()
      if (!session.user?.email_confirmed_at || !session.access_token) throw new ApiError(401, 'Verify your email to continue.')
      result.cookies.set('cbl_session', session.access_token, {
        path:'/api/cases', httpOnly:true, secure:req.nextUrl.protocol === 'https:', sameSite:'lax', maxAge:session.expires_in,
      })
    }
    return result
  } catch (error) { return failure(error) }
}

export async function DELETE(req: NextRequest) {
  try {
    sameSite(req)
    const result = json({ok:true})
    const email = await verifiedEmail(req)
    if (email) {
      for (const {case_id} of await purchasedIds(email)) {
        result.cookies.set('cbl_' + case_id, '', {path:'/api/cases/' + case_id, maxAge:0})
      }
    }
    result.cookies.set('cbl_session', '', { path:'/api/cases', maxAge:0 })
    return result
  } catch (error) { return failure(error) }
}
