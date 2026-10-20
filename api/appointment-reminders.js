import nodemailer from 'nodemailer'

function config() {
  return {
    url: process.env.SUPABASE_URL,
    key: process.env.SUPABASE_SERVICE_ROLE_KEY,
    gmail: process.env.GMAIL_USER,
    password: process.env.GMAIL_APP_PASSWORD,
    cronSecret: process.env.CRON_SECRET,
  }
}

function response(res, status, body) {
  return res.status(status).json(body)
}

async function supabaseRequest(url, key, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  const text = await response.text()
  let data = null

  try {
    data = text ? JSON.parse(text) : null
  } catch {}

  if (!response.ok) {
    throw new Error(`Database request failed (${response.status}).`)
  }

  return data
}

function validEmail(value) {
  return typeof value === 'string' &&
    value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])
}

function formatDate(value) {
  return new Intl.DateTimeFormat('en-NG', {
    dateStyle: 'full',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  }).format(new Date(value))
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    return response(res, 405, { error: 'Method not allowed' })
  }

  const cfg = config()

  if (
    !cfg.url ||
    !cfg.key ||
    !cfg.gmail ||
    !cfg.password ||
    !cfg.cronSecret
  ) {
    return response(res, 500, {
      error: 'Appointment reminder configuration is incomplete.',
    })
  }

  const authorization = req.headers.authorization || ''
  const cronHeader = req.headers['x-cron-secret']

  if (
    authorization !== `Bearer ${cfg.cronSecret}` &&
    cronHeader !== cfg.cronSecret
  ) {
    return response(res, 401, { error: 'Unauthorized.' })
  }

  const base = `${cfg.url}/rest/v1`
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: cfg.gmail,
      pass: cfg.password,
    },
  })

  const now = Date.now()
  const windows = [
    { type: '24_hours', offset: 24 * 60 * 60 * 1000 },
    { type: '30_minutes', offset: 30 * 60 * 1000 },
  ]

  const stats = {
    appointmentsChecked: 0,
    emailsSent: 0,
    skipped: 0,
    failed: 0,
  }

  let lockClaimed = false

  try {
    const claimed = await supabaseRequest(
      `${base}/rpc/claim_appointment_reminder_job`,
      cfg.key,
      {
        method: 'POST',
        body: JSON.stringify({}),
      },
    )

    if (claimed !== true) {
      return response(res, 200, {
        success: true,
        skipped: true,
        reason: 'Another reminder job holds the lock.',
      })
    }

    lockClaimed = true

    for (const window of windows) {
      const target = now + window.offset
      const from = new Date(target - 10 * 60 * 1000).toISOString()
      const to = new Date(target + 5 * 60 * 1000).toISOString()

      const appointments = await supabaseRequest(
        `${base}/skillbiz_appointments?select=id,user_id,title,customer,customer_email,description,location,start_time,end_time,status&status=eq.scheduled&start_time=gte.${encodeURIComponent(from)}&start_time=lte.${encodeURIComponent(to)}&limit=200`,
        cfg.key,
      )

      for (const appointment of appointments || []) {
        stats.appointmentsChecked += 1

        if (
          !appointment.start_time ||
          new Date(appointment.start_time).getTime() <= now
        ) {
          stats.skipped += 1
          continue
        }

        const owner = await supabaseRequest(
          `${cfg.url}/auth/v1/admin/users/${encodeURIComponent(appointment.user_id)}`,
          cfg.key,
        ).catch(() => null)

        const recipients = [
          appointment.customer_email,
          owner?.user?.email || owner?.email,
        ]
          .filter(validEmail)
          .map((email) => email.trim().toLowerCase())

        const uniqueRecipients = [...new Set(recipients)]

        for (const email of uniqueRecipients) {
          const existing = await supabaseRequest(
            `${base}/appointment_reminders?select=id,status,created_at&appointment_id=eq.${appointment.id}&reminder_type=eq.${window.type}&recipient_email=eq.${encodeURIComponent(email)}&limit=1`,
            cfg.key,
          )

          let reminder = existing?.[0] || null

          if (reminder?.status === 'sent') {
            stats.skipped += 1
            continue
          }

          if (reminder) {
            const staleProcessing =
              reminder.status === 'processing' &&
              reminder.created_at &&
              Date.now() - new Date(reminder.created_at).getTime() > 10 * 60 * 1000

            if (reminder.status !== 'failed' && !staleProcessing) {
              stats.skipped += 1
              continue
            }

            const reclaimed = await supabaseRequest(
              `${base}/appointment_reminders?id=eq.${reminder.id}&status=eq.${reminder.status}&select=id`,
              cfg.key,
              {
                method: 'PATCH',
                headers: { Prefer: 'return=representation' },
                body: JSON.stringify({
                  status: 'processing',
                  last_error: null,
                }),
              },
            )

            if (!reclaimed?.length) {
              stats.skipped += 1
              continue
            }

            reminder = { ...reminder, status: 'processing' }
          } else {
            const inserted = await supabaseRequest(
              `${base}/appointment_reminders`,
              cfg.key,
              {
                method: 'POST',
                headers: {
                  Prefer: 'return=representation,resolution=ignore-duplicates',
                },
                body: JSON.stringify({
                  appointment_id: appointment.id,
                  reminder_type: window.type,
                  recipient_email: email,
                  status: 'processing',
                }),
              },
            ).catch(() => null)

            if (!inserted?.length) {
              stats.skipped += 1
              continue
            }

            reminder = inserted[0]
          }

          const title = window.type === '24_hours'
            ? 'Appointment reminder: tomorrow'
            : 'Appointment reminder: in 30 minutes'

          const greeting = email.toLowerCase() ===
            String(appointment.customer_email || '').toLowerCase()
            ? `Hello${appointment.customer ? ` ${escapeHtml(appointment.customer)}` : ''},`
            : 'Hello, here is a reminder for your upcoming appointment.'

          const details = [
            `Appointment: ${escapeHtml(appointment.title)}`,
            `Date and time: ${escapeHtml(formatDate(appointment.start_time))}`,
            appointment.location
              ? `Location: ${escapeHtml(appointment.location)}`
              : '',
            appointment.description
              ? `Details: ${escapeHtml(appointment.description)}`
              : '',
          ].filter(Boolean)

          try {
            await transporter.sendMail({
              from: `"SkillBiz" <${cfg.gmail}>`,
              to: email,
              subject: title,
              text: `${greeting}\n\n${details.join('\n')}\n\nIf this appointment has changed, please contact the person who scheduled it.\n\nSkillBiz`,
              html: `
                <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px;color:#1a2744">
                  <h2>${escapeHtml(title)}</h2>
                  <p>${greeting}</p>
                  <div style="padding:16px;background:#f3f6fb;border-radius:12px">
                    ${details.map((item) => `<p>${item}</p>`).join('')}
                  </div>
                  <p>If this appointment has changed, please contact the person who scheduled it.</p>
                  <p>SkillBiz</p>
                </div>
              `,
            })

            await supabaseRequest(
              `${base}/appointment_reminders?id=eq.${reminder.id}`,
              cfg.key,
              {
                method: 'PATCH',
                body: JSON.stringify({
                  status: 'sent',
                  sent_at: new Date().toISOString(),
                  last_error: null,
                }),
              },
            )

            stats.emailsSent += 1
          } catch (error) {
            await supabaseRequest(
              `${base}/appointment_reminders?id=eq.${reminder.id}`,
              cfg.key,
              {
                method: 'PATCH',
                body: JSON.stringify({
                  status: 'failed',
                  last_error: String(error.message || 'Email delivery failed').slice(0, 500),
                }),
              },
            ).catch(() => null)

            stats.failed += 1
          }
        }
      }
    }

    return response(res, 200, {
      success: true,
      ...stats,
      checkedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Appointment reminder job failed:', error.message)

    return response(res, 500, {
      error: 'The appointment reminder job failed.',
      ...stats,
    })
  } finally {
    if (lockClaimed) {
      await supabaseRequest(
        `${base}/rpc/release_appointment_reminder_job`,
        cfg.key,
        {
          method: 'POST',
          body: JSON.stringify({}),
        },
      ).catch((error) => {
        console.error('Could not release appointment reminder lock:', error.message)
      })
    }
  }
}
