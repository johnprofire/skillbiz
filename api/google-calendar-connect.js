import { createHash, randomBytes } from 'node:crypto'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const clientId = process.env.GOOGLE_CLIENT_ID
  const redirectUri = process.env.GOOGLE_REDIRECT_URI

  if (
    !supabaseUrl ||
    !serviceKey ||
    !publishableKey ||
    !clientId ||
    !redirectUri
  ) {
    return res.status(500).json({
      error: 'Google Calendar server configuration is incomplete.',
    })
  }

  const authorization = req.headers.authorization || ''
  const accessToken = authorization.startsWith('Bearer ')
    ? authorization.slice(7)
    : ''

  if (!accessToken) {
    return res.status(401).json({ error: 'Please sign in to SkillBiz first.' })
  }

  try {
    const userResponse = await fetch(
      `${supabaseUrl}/auth/v1/user`,
      {
        headers: {
          apikey: publishableKey,
          Authorization: `Bearer ${accessToken}`,
        },
      },
    )

    if (!userResponse.ok) {
      return res.status(401).json({ error: 'Your session is invalid. Please sign in again.' })
    }

    const user = await userResponse.json()

    if (!user?.id) {
      return res.status(401).json({ error: 'Unable to verify your account.' })
    }

    const state = randomBytes(32).toString('hex')
    const stateHash = createHash('sha256').update(state).digest('hex')
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

    const stateResponse = await fetch(
      `${supabaseUrl}/rest/v1/google_calendar_oauth_states`,
      {
        method: 'POST',
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          state_hash: stateHash,
          user_id: user.id,
          expires_at: expiresAt,
        }),
      },
    )

    if (!stateResponse.ok) {
      console.error('Google Calendar state storage failed:', stateResponse.status)
      return res.status(500).json({
        error: 'Could not start Google Calendar connection. Please try again.',
      })
    }

    const googleUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    googleUrl.searchParams.set('client_id', clientId)
    googleUrl.searchParams.set('redirect_uri', redirectUri)
    googleUrl.searchParams.set('response_type', 'code')
    googleUrl.searchParams.set(
      'scope',
      'https://www.googleapis.com/auth/calendar.events',
    )
    googleUrl.searchParams.set('access_type', 'offline')
    googleUrl.searchParams.set('prompt', 'consent')
    googleUrl.searchParams.set('include_granted_scopes', 'true')
    googleUrl.searchParams.set('state', state)

    return res.status(200).json({ authorizationUrl: googleUrl.toString() })
  } catch (error) {
    console.error('Google Calendar connection setup failed:', error.message)
    return res.status(500).json({
      error: 'Could not start Google Calendar connection. Please try again.',
    })
  }
}
