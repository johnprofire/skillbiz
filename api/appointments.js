function getConfig() {
  return {
    url: process.env.SUPABASE_URL,
    key: process.env.SUPABASE_SERVICE_ROLE_KEY,
    publishableKey:
      process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  }
}

async function getUser(req, config) {
  const authorization = req.headers.authorization || ''

  if (!authorization.startsWith('Bearer ')) {
    return null
  }

  const response = await fetch(`${config.url}/auth/v1/user`, {
    headers: {
      apikey: config.publishableKey,
      Authorization: authorization,
    },
  })

  if (!response.ok) return null

  const user = await response.json()
  return user?.id ? user : null
}

export default async function handler(req, res) {
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST, PATCH, DELETE')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const config = getConfig()

  if (!config.url || !config.key || !config.publishableKey) {
    return res.status(500).json({
      error: 'Appointments server configuration is incomplete.',
    })
  }

  try {
    const user = await getUser(req, config)

    if (!user) {
      return res.status(401).json({
        error: 'Please sign in again.',
      })
    }

    const baseUrl =
      `${config.url}/rest/v1/skillbiz_appointments`

    const headers = {
      apikey: config.key,
      Authorization: `Bearer ${config.key}`,
      'Content-Type': 'application/json',
    }

    if (req.method === 'GET') {
      const response = await fetch(
        `${baseUrl}?user_id=eq.${user.id}&select=*&order=start_time.asc`,
        { headers },
      )

      const data = await response.json()

      if (!response.ok) {
        return res.status(500).json({
          error: 'Could not load appointments.',
        })
      }

      return res.status(200).json({ appointments: data })
    }

    if (req.method === 'POST') {
      const {
        title,
        customer,
        customer_email,
        description,
        location,
        start_time,
        end_time,
      } = req.body || {}

      if (
        typeof title !== 'string' ||
        !title.trim() ||
        title.trim().length > 160 ||
        !start_time ||
        !end_time ||
        !Number.isFinite(Date.parse(start_time)) ||
        !Number.isFinite(Date.parse(end_time)) ||
        Date.parse(end_time) <= Date.parse(start_time)
      ) {
        return res.status(400).json({
          error: 'Enter a title and valid start and end times.',
        })
      }

      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          ...headers,
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          user_id: user.id,
          title: title.trim(),
          customer: typeof customer === 'string'
            ? customer.trim().slice(0, 160) : null,
          customer_email: typeof customer_email === 'string' && customer_email.trim()
            ? customer_email.trim().slice(0, 254).toLowerCase() : null,
          description: typeof description === 'string'
            ? description.trim().slice(0, 2000) : null,
          location: typeof location === 'string'
            ? location.trim().slice(0, 300) : null,
          start_time,
          end_time,
          status: 'scheduled',
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        return res.status(500).json({
          error: 'Could not save the appointment.',
        })
      }

      return res.status(201).json({
        appointment: data[0],
      })
    }

    const id = req.query?.id

    if (
      typeof id !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)
    ) {
      return res.status(400).json({
        error: 'A valid appointment ID is required.',
      })
    }

    const lookup = `${baseUrl}?id=eq.${id}&user_id=eq.${user.id}`

    if (req.method === 'DELETE') {
      const response = await fetch(lookup, {
        method: 'DELETE',
        headers,
      })

      if (!response.ok) {
        return res.status(500).json({
          error: 'Could not delete the appointment.',
        })
      }

      return res.status(200).json({ success: true })
    }

    const allowed = [
      'title',
      'customer',
      'customer_email',
      'description',
      'location',
      'start_time',
      'end_time',
      'status',
    ]

    const input = req.body || {}
    const update = {}

    for (const field of allowed) {
      if (Object.prototype.hasOwnProperty.call(input, field)) {
        update[field] = input[field]
      }
    }

    if (update.customer_email !== undefined) {
      if (typeof update.customer_email !== 'string' || !update.customer_email.trim()) {
        update.customer_email = null
      } else {
        update.customer_email = update.customer_email.trim().toLowerCase()
        if (
          update.customer_email.length > 254 ||
          !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(update.customer_email)
        ) {
          return res.status(400).json({ error: 'Enter a valid customer email address.' })
        }
      }
    }

    if (
      Object.keys(update).length === 0 ||
      (update.title !== undefined &&
        (typeof update.title !== 'string' ||
          !update.title.trim() ||
          update.title.length > 160)) ||
      (update.status !== undefined &&
        !['scheduled', 'completed', 'cancelled'].includes(update.status))
    ) {
      return res.status(400).json({
        error: 'No valid appointment changes were provided.',
      })
    }

    const existingResponse = await fetch(
      `${lookup}&select=start_time,end_time`,
      { headers },
    )

    const existing = await existingResponse.json()

    if (!existingResponse.ok || !existing.length) {
      return res.status(404).json({
        error: 'Appointment not found.',
      })
    }

    const start = update.start_time ?? existing[0].start_time
    const end = update.end_time ?? existing[0].end_time

    if (
      !Number.isFinite(Date.parse(start)) ||
      !Number.isFinite(Date.parse(end)) ||
      Date.parse(end) <= Date.parse(start)
    ) {
      return res.status(400).json({
        error: 'The end time must be after the start time.',
      })
    }

    if (update.title !== undefined) {
      update.title = update.title.trim()
    }

    update.updated_at = new Date().toISOString()

    const response = await fetch(lookup, {
      method: 'PATCH',
      headers: {
        ...headers,
        Prefer: 'return=representation',
      },
      body: JSON.stringify(update),
    })

    const data = await response.json()

    if (!response.ok) {
      return res.status(500).json({
        error: 'Could not update the appointment.',
      })
    }

    return res.status(200).json({
      appointment: data[0],
    })
  } catch (error) {
    console.error('Appointments API failed:', error.message)

    return res.status(500).json({
      error: 'An unexpected appointments error occurred.',
    })
  }
}

