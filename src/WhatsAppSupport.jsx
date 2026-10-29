import { useEffect, useRef, useState } from 'react'
import { Headset, X, Minus, Move, Send } from 'lucide-react'
import './WhatsAppSupport.css'

const NUMBER = '2349047651983'
const MESSAGE = 'Hello SkillBiz Support, I need help with SkillBiz.'

export default function WhatsAppSupport() {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ right: 22, bottom: 22 })
  const [dragging, setDragging] = useState(false)
  const drag = useRef(null)
  const moved = useRef(false)

  useEffect(() => {
    const move = (event) => {
      if (!drag.current) return
      const d = drag.current
      const dx = event.clientX - d.x
      const dy = event.clientY - d.y
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved.current = true

      setPosition({
        right: Math.max(8, Math.min(window.innerWidth - 72, d.right - dx)),
        bottom: Math.max(8, Math.min(window.innerHeight - 72, d.bottom - dy)),
      })
    }
    const end = () => {
      drag.current = null
      setDragging(false)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
    }
  }, [])

  const startDrag = (event) => {
    if (event.button !== undefined && event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      right: window.innerWidth - rect.right,
      bottom: window.innerHeight - rect.bottom,
    }
    moved.current = false
    setDragging(true)
  }

  const toggle = () => {
    if (moved.current) {
      moved.current = false
      return
    }
    setOpen((value) => !value)
  }

  const link = `https://wa.me/${NUMBER}?text=${encodeURIComponent(MESSAGE)}`

  return (
    <div
      className={`skillbiz-support${dragging ? ' is-dragging' : ''}`}
      style={{ right: position.right, bottom: position.bottom }}
    >
      {open && (
        <section className="skillbiz-support-panel" aria-label="SkillBiz customer support">
          <header className="skillbiz-support-header">
            <div className="skillbiz-support-avatar"><Headset size={23} /></div>
            <div className="skillbiz-support-heading">
              <strong>SkillBiz Support</strong>
              <span><i /> Contact us on WhatsApp</span>
            </div>
            <button type="button" aria-label="Minimize support" onClick={() => setOpen(false)}>
              <Minus size={18} />
            </button>
            <button type="button" aria-label="Close support" onClick={() => setOpen(false)}>
              <X size={18} />
            </button>
          </header>

          <div className="skillbiz-support-body">
            <span className="skillbiz-support-eyebrow">WE'RE HERE TO HELP</span>
            <h3>Need help with SkillBiz?</h3>
            <p>Questions about your profile, work records, or business tools? Send us a message and we'll help.</p>
            <div className="skillbiz-support-preview">{MESSAGE}</div>
            <a className="skillbiz-support-whatsapp" href={link} target="_blank" rel="noopener noreferrer">
              <Send size={17} /> Chat with us on WhatsApp
            </a>
            <small>WhatsApp will open so you can send your message.</small>
          </div>
          <footer className="skillbiz-support-footer">SkillBiz AI · Customer Support</footer>
        </section>
      )}

      <button
        type="button"
        className="skillbiz-support-bubble"
        aria-label={open ? 'Close SkillBiz support' : 'Open SkillBiz support'}
        aria-expanded={open}
        title="Drag to move · Tap for support"
        onPointerDown={startDrag}
        onClick={toggle}
      >
        <span className="skillbiz-support-bubble-icon">
          {open ? <X size={27} /> : <Headset size={28} />}
        </span>
        <span>Need help?</span>
        <span className="skillbiz-support-move" aria-hidden="true"><Move size={12} /></span>
      </button>
    </div>
  )
}
