import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { supabase } from './lib/supabase'
import { useAuth } from './lib/AuthContext'

export default function AiDoctor() {
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [historyLoading, setHistoryLoading] = useState(true)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    if (!user?.id) return

    let cancelled = false

    async function loadHistory() {
      setHistoryLoading(true)
      const { data, error } = await supabase
        .from('messages')
        .select('id, role, content, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })
        .limit(100)

      if (cancelled) return

      if (error) {
        setError('Could not load chat history. Check the messages table and its permissions.')
      } else {
        setMessages(data || [])
      }

      setHistoryLoading(false)
    }

    loadHistory()

    return () => {
      cancelled = true
    }
  }, [user?.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(event) {
    event.preventDefault()
    const question = input.trim()

    if (!question || loading || !user?.id) return

    setError('')
    setInput('')
    setLoading(true)

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession()

      const session = sessionData?.session

      if (sessionError || !session?.access_token) {
        throw new Error('Please sign in again and retry.')
      }

      const { data: savedUserMessage, error: saveError } = await supabase
        .from('messages')
        .insert({
          user_id: user.id,
          role: 'user',
          content: question,
        })
        .select('id, role, content, created_at')
        .single()

      if (saveError) throw saveError

      setMessages(previous => [...previous, savedUserMessage])

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 30000)

      let response
      let result

      try {
        response = await fetch('/api/ai-doctor', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            messages: [...messages, { role: 'user', content: question }]
              .slice(-12)
              .map(message => ({
                role: message.role,
                content: message.content,
              })),
          }),
        })

        const text = await response.text()

        try {
          result = text ? JSON.parse(text) : {}
        } catch {
          throw new Error(
            `AI Doctor returned an invalid response (HTTP ${response.status}).`
          )
        }
      } finally {
        clearTimeout(timeout)
      }

      if (!response.ok) {
        throw new Error(result.error || 'AI Doctor could not respond.')
      }

      if (!result.reply || typeof result.reply !== 'string') {
        throw new Error('The AI returned an empty response. Please retry.')
      }

      const { data: savedReply, error: replyError } = await supabase
        .from('messages')
        .insert({
          user_id: user.id,
          role: 'assistant',
          content: result.reply,
        })
        .select('id, role, content, created_at')
        .single()

      if (replyError) throw replyError

      setMessages(previous => [...previous, savedReply])
    } catch (err) {
      setError(
        err.name === 'AbortError'
          ? 'AI Doctor took too long to respond. Please try again.'
          : err.message || 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  async function clearHistory() {
    if (!user?.id || loading) return
    if (!window.confirm('Clear your AI Doctor conversation?')) return

    setError('')

    const { error: deleteError } = await supabase
      .from('messages')
      .delete()
      .eq('user_id', user.id)

    if (deleteError) {
      setError('Could not clear chat history.')
      return
    }

    setMessages([])
  }

  return (
    <section className="ai-doctor">
      <header className="ai-doctor-header">
        <div>
          <span className="ai-doctor-eyebrow">SKILLBIZ AI</span>
          <h1>AI Business Doctor</h1>
          <p>Practical business guidance for Nigerian entrepreneurs.</p>
        </div>
        <button
          type="button"
          className="ai-doctor-clear"
          onClick={clearHistory}
          disabled={loading || historyLoading || messages.length === 0}
        >
          Clear chat
        </button>
      </header>

      <div className="ai-doctor-chat" aria-live="polite">
        {historyLoading ? (
          <p className="ai-doctor-status">Loading your conversation...</p>
        ) : messages.length === 0 ? (
          <div className="ai-doctor-welcome">
            <div className="ai-doctor-symbol"><Sparkles size={28} aria-hidden="true" /></div>
            <h2>What can we improve in your business?</h2>
            <p>
              Ask about pricing, profit, expenses, customers, or growing
              your business.
            </p>
            <div className="ai-doctor-prompts">
              {[
                'How do I calculate my profit?',
                'How should I price my services?',
                'How can I attract more customers?',
              ].map(prompt => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setInput(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map(message => (
            <article
              key={message.id}
              className={`ai-doctor-message ${message.role}`}
            >
              <span>
                {message.role === 'user' ? 'You' : 'AI Business Doctor'}
              </span>
              <p>{message.content}</p>
            </article>
          ))
        )}

        {loading && (
          <p className="ai-doctor-status">Thinking through your question...</p>
        )}

        <div ref={bottomRef} />
      </div>

      {error && (
        <p className="ai-doctor-error" role="alert">{error}</p>
      )}

      <form className="ai-doctor-form" onSubmit={sendMessage}>
        <textarea
          value={input}
          onChange={event => setInput(event.target.value)}
          placeholder="Ask about your business..."
          rows={2}
          maxLength={4000}
          disabled={loading || historyLoading}
          aria-label="Your business question"
        />
        <button
          type="submit"
          disabled={loading || historyLoading || !input.trim()}
        >
          {loading ? 'Thinking...' : 'Send'}
        </button>
      </form>

      <p className="ai-doctor-note">
        AI advice is a starting point. Verify important financial and business
        decisions before acting.
      </p>
    </section>
  )
}
