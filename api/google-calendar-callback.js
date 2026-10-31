import {
  createCipheriv,
  createHash,
  randomBytes,
} from 'node:crypto'

function encryptRefreshToken(token, keyHex) {
  if (!/^[a-f0-9]{64}$/i.test(keyHex || '')) {
    throw new Error('Invalid token encryption configuration')
  }

  const key = Buffer.from(keyHex, 'hex')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)

  const encrypted = Buffer.concat([
    cipher.update(token, 'utf8'),
    cipher.final(),
  ])

  const tag = cipher.getAuthTag()

  return [
    'enc:v1',
    iv.toString('hex'),
    tag.toString('hex'),
    encrypted.toString('hex'),
  ].join(':')
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).send('Method not allowed')
  }

  const {
    SUPABASE_URL: supabaseUrl,
    SUPABASE_SERVICE_ROLE_KEY: serviceKey,
    GOOGLE_CLIENT_ID: clientId,
    GOOGLE_CLIENT_SECRET: clientSecret,
    GOOGLE_REDIRECT_URI: redirectUri,
    GOOGLE_TOKEN_ENCRYPTION_KEY: encryptionKey,
  } = process.env

  const appUrl = 'https://skillbiz.vercel.app'
  const { code, state, error } = req.query

  if (error) {
    return res.redirect(
      302,
      `${appUrl}/?calendar_error=google_authorization_denied`,
    )
  }

  if (
    !supabaseUrl ||
    !serviceKey ||
    !clientId ||
    !clientSecret ||
    !redirectUri ||
    !encryptionKey ||
    !/^[a-f0-9]{64}$/i.test(encryptionKey) ||
    typeof code !== 'string' ||
    typeof state !== 'string' ||
    !/^[a-f0-9]{64}$/.test(state)
  ) {
    return res.status(400).send(
      'Invalid callback request or server configuration.',
    )
  }

  try {
    const stateHash = createHash('sha256')
      .update(state)
      .digest('hex')

    const headers = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
    }

    const stateResponse = await fetch(
      `${supabaseUrl}/rest/v1/google_calendar_oauth_states` +
        `?state_hash=eq.${stateHash}&select=user_id,expires_at`,
      { headers },
    )

    if (!stateResponse.ok) {
      return res.status(500).send(
        'Could not verify the Google Calendar connection request.',
      )
    }

    const states = await stateResponse.json()
    const savedState = states[0]

    if (
      !savedState ||
      new Date(savedState.expires_at).getTime() <= Date.now()
    ) {
      return res.status(400).send(
        'This connection request has expired. Please try again.',
      )
    }

    const deleteResponse = await fetch(
      `${supabaseUrl}/rest/v1/google_calendar_oauth_states` +
        `?state_hash=eq.${stateHash}` +
        `&user_id=eq.${savedState.user_id}`,
      {
        method: 'DELETE',
        headers: {
          ...headers,
          Prefer: 'return=representation',
        },
      },
    )

    if (!deleteResponse.ok) {
      return res.status(500).send(
        'Could not verify the connection request.',
      )
    }

    const deletedRows = await deleteResponse.json()

    if (!Array.isArray(deletedRows) || deletedRows.length !== 1) {
      return res.status(400).send(
        'This connection request has already been used.',
      )
    }

    const tokenResponse = await fetch(
      'https://oauth2.googleapis.com/token',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      },
    )

    const tokens = await tokenResponse.json()

    if (!tokenResponse.ok || !tokens.refresh_token) {
      console.error(
        'Google Calendar token exchange failed:',
        tokenResponse.status,
      )

      return res.redirect(
        302,
        `${appUrl}/?calendar_error=token_exchange_failed`,
      )
    }

    const encryptedRefreshToken = encryptRefreshToken(
      tokens.refresh_token,
      encryptionKey,
    )

    const connectionResponse = await fetch(
      `${supabaseUrl}/rest/v1/google_calendar_connections`,
      {
        method: 'POST',
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          user_id: savedState.user_id,
          refresh_token: encryptedRefreshToken,
          calendar_id: 'primary',
          updated_at: new Date().toISOString(),
        }),
      },
    )

    if (!connectionResponse.ok) {
      console.error(
        'Google Calendar connection storage failed:',
        connectionResponse.status,
      )

      return res.status(500).send(
        'Could not securely save the Google Calendar connection.',
      )
    }

    return res.redirect(
      302,
      `${appUrl}/?calendar_connected=1`,
    )
  } catch (err) {
    console.error(
      'Google Calendar callback failed:',
      err.message,
    )

    return res.status(500).send(
      'Google Calendar connection failed. Please try again.',
    )
  }
}	

