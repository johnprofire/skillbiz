import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const token = (req.headers.authorization || '')
    .replace(/^Bearer\s+/i, '')

  if (!token) {
    return res.status(401).json({ error: 'Please sign in first.' })
  }

  const url = process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const apiKey = process.env.GEMINI_API_KEY

  if (!url || !anonKey || !apiKey) {
    return res.status(500).json({
      error: 'Server configuration is incomplete.'
    })
  }

  const supabase = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  })

  const { data, error } = await supabase.auth.getUser(token)

  if (error || !data.user) {
    return res.status(401).json({ error: 'Invalid session.' })
  }

  const messages = req.body?.messages

  if (
    !Array.isArray(messages) ||
    messages.length < 1 ||
    messages.length > 12 ||
    messages[messages.length - 1]?.role !== 'user' ||
    messages.some(m =>
      !['user', 'assistant'].includes(m?.role) ||
      typeof m?.content !== 'string' ||
      !m.content.trim() ||
      m.content.length > 4000
    )
  ) {
    return res.status(400).json({
      error: 'Please send a valid message.'
    })
  }

  try {
    const response = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
      {
        method: 'POST',
        signal: AbortSignal.timeout(20000),
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: 'You are SkillBiz AI Business Doctor, an assistant for informal businesses and skilled workers, especially in Nigeria. Give practical, clear, affordable steps for business growth, pricing, customer service, record keeping, marketing and finding work. Use naira when relevant. Never invent facts, guarantee profits, or present legal or financial guesses as certainty. Ask a brief clarifying question when necessary.'
            }]
          },
          contents: messages.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
          })),
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 800
          }
        })
      }
    )

    const result = await response.json()
    const reply = result.candidates?.[0]?.content?.parts
      ?.map(part => part.text || '')
      .join('')
      .trim()

    if (!response.ok || !reply) {
      console.error('Gemini request failed:', {
        httpStatus: response.status,
        apiStatus: result.error?.status || null,
        apiMessage: result.error?.message || null,
        finishReason: result.candidates?.[0]?.finishReason || null
      })
      return res.status(502).json({
        error: 'Gemini could not answer right now. Please try again.'
      })
    }

    return res.status(200).json({ reply })
  } catch (err) {
    console.error('AI Doctor error:', err.message)
    return res.status(502).json({
      error: 'Unable to reach the AI service. Please try again.'
    })
  }
}
