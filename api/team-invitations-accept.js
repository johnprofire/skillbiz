import { createClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed.' })
  }

  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const invitationToken = String(req.body?.token || '').trim()

  if (!token) {
    return res.status(401).json({ error: 'Please sign in first.' })
  }

  if (!/^[a-f0-9]{64}$/i.test(invitationToken)) {
    return res.status(400).json({ error: 'Invalid invitation link.' })
  }

  const url = process.env.SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY

  if (!url || !anonKey) {
    return res.status(500).json({ error: 'Server configuration is incomplete.' })
  }

  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
  })

  try {
    const { data: authData, error: authError } =
      await client.auth.getUser(token)

    if (authError || !authData.user) {
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' })
    }

    const tokenHash = createHash('sha256')
      .update(invitationToken)
      .digest('hex')

    const { data, error } = await client.rpc('accept_team_invitation', {
      p_token_hash: tokenHash,
    })

    if (error) {
      console.error('Invitation acceptance failed:', error.message)
      return res.status(400).json({
        error: error.message || 'Could not accept this invitation.',
      })
    }

    return res.status(200).json({
      success: true,
      workspace_id: data?.workspace_id,
      message: 'You have joined the team successfully.',
    })
  } catch (error) {
    console.error('Invitation acceptance error:', error.message)
    return res.status(500).json({ error: 'Could not accept the invitation.' })
  }
}
