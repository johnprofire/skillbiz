import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Coins,
  Plus,
  Sparkles,
  Wrench,
} from 'lucide-react'
import './DemoScreen.css'

function dateOffset(daysAgo) {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString().slice(0, 10)
}

const sampleSkills = [
  { name: 'Electrical Installation', category: 'Electrical', level: 'Advanced' },
  { name: 'Fault Diagnosis', category: 'Electrical', level: 'Intermediate' },
  { name: 'Wiring and Maintenance', category: 'Electrical', level: 'Advanced' },
]

const sampleWorkRecords = [
  {
    service: 'House Wiring',
    customer: 'Chinedu Okafor',
    amount: 85000,
    status: 'Completed',
    workDate: dateOffset(1),
  },
  {
    service: 'Electrical Fault Repair',
    customer: 'Amina Yusuf',
    amount: 18000,
    status: 'Completed',
    workDate: dateOffset(2),
  },
  {
    service: 'Lighting Installation',
    customer: 'Samuel Ade',
    amount: 32000,
    status: 'Pending',
    workDate: dateOffset(3),
  },
  {
    service: 'Socket Replacement',
    customer: 'Fatima Bello',
    amount: 12000,
    status: 'Completed',
    workDate: dateOffset(5),
  },
]

function formatMoney(value) {
  return `₦${Number(value || 0).toLocaleString('en-NG')}`
}

function formatDate(value) {
  if (!value) return 'Recently'
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
  })
}

export default function DemoScreen({ onContinue, onBack, onCreateAccount, onSignIn }) {
  const [records, setRecords] = useState(sampleWorkRecords)
  const [skills, setSkills] = useState(sampleSkills)
  const [demoReady, setDemoReady] = useState(false)

  useEffect(() => {
    try {
      const savedSkills = localStorage.getItem('skillbiz_skills')
      const savedRecords = localStorage.getItem('skillbiz_work_records')

      if (savedSkills) {
        const parsed = JSON.parse(savedSkills)
        if (Array.isArray(parsed)) setSkills(parsed)
      } else {
        localStorage.setItem('skillbiz_skills', JSON.stringify(sampleSkills))
      }

      if (savedRecords) {
        const parsed = JSON.parse(savedRecords)
        if (Array.isArray(parsed)) setRecords(parsed)
      } else {
        localStorage.setItem(
          'skillbiz_work_records',
          JSON.stringify(sampleWorkRecords),
        )
      }

      if (!localStorage.getItem('skillbiz_user_name')) {
        localStorage.setItem('skillbiz_user_name', 'Demo Business Owner')
      }

      setDemoReady(true)
    } catch (error) {
      console.error('Could not prepare demo data:', error)
    }
  }, [])

  const completedRecords = records.filter(
    (record) => record.status === 'Completed',
  )

  const totalEarnings = completedRecords.reduce(
    (total, record) => total + Number(record.amount || 0),
    0,
  )

  const pendingCount = records.filter(
    (record) => record.status === 'Pending',
  ).length

  return (
    <main className="demo-screen">
      <div className="demo-screen__container">
        <header className="demo-header">
          <button
            className="demo-back"
            type="button"
            onClick={onBack}
            aria-label="Go back"
          >
            <ArrowLeft size={19} />
          </button>

          <div className="demo-brand">
            <span className="demo-brand__mark">S</span>
            <span>SkillBiz AI</span>
          </div>

          <span className="demo-label">
            <Sparkles size={13} />
            LIVE DEMO
          </span>
        </header>

        <section className="demo-welcome">
          <div>
            <span className="demo-eyebrow">YOUR BUSINESS WORKSPACE</span>
            <h1>Welcome to your demo.</h1>
            <p>
              Explore how SkillBiz helps you track your work,
              skills and business performance.
            </p>
          </div>
          <div className="demo-welcome__icon">
            <BriefcaseBusiness size={28} />
          </div>
        </section>

        <section className="demo-dashboard">
          <div className="demo-dashboard__heading">
            <div>
              <span className="demo-eyebrow">OVERVIEW</span>
              <h2>Business snapshot</h2>
            </div>
            <span className="demo-period">Sample data</span>
          </div>

          <div className="demo-stats">
            <article className="demo-stat demo-stat--earnings">
              <span className="demo-stat__icon"><Coins size={18} /></span>
              <span className="demo-stat__label">Completed earnings</span>
              <strong>{formatMoney(totalEarnings)}</strong>
              <small>From completed jobs</small>
            </article>

            <article className="demo-stat">
              <span className="demo-stat__icon"><CheckCircle2 size={18} /></span>
              <span className="demo-stat__label">Completed jobs</span>
              <strong>{completedRecords.length}</strong>
              <small>Recorded projects</small>
            </article>

            <article className="demo-stat">
              <span className="demo-stat__icon"><Clock3 size={18} /></span>
              <span className="demo-stat__label">Pending jobs</span>
              <strong>{pendingCount}</strong>
              <small>Awaiting completion</small>
            </article>

            <article className="demo-stat">
              <span className="demo-stat__icon"><Wrench size={18} /></span>
              <span className="demo-stat__label">Skills listed</span>
              <strong>{skills.length}</strong>
              <small>On your demo profile</small>
            </article>
          </div>

          <section className="demo-panel">
            <div className="demo-panel__heading">
              <div>
                <h3>Recent work records</h3>
                <p>See how completed and pending work is organised.</p>
              </div>
              <span className="demo-count">{records.length} records</span>
            </div>

            <div className="demo-records">
              {records.slice(0, 4).map((record, index) => (
                <article className="demo-record" key={`${record.service}-${index}`}>
                  <div className="demo-record__icon">
                    <Wrench size={17} />
                  </div>
                  <div className="demo-record__details">
                    <strong>{record.service}</strong>
                    <span>{record.customer} · {formatDate(record.workDate || record.date)}</span>
                  </div>
                  <div className="demo-record__amount">
                    <strong>{formatMoney(record.amount)}</strong>
                    <span className={`demo-status ${record.status === 'Completed' ? 'is-completed' : 'is-pending'}`}>
                      {record.status}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="demo-panel demo-skills">
            <div className="demo-panel__heading">
              <div>
                <h3>Skills and services</h3>
                <p>Show customers what you can do.</p>
              </div>
            </div>

            <div className="demo-skill-list">
              {skills.slice(0, 5).map((skill, index) => (
                <span className="demo-skill" key={`${skill.name}-${index}`}>
                  <CheckCircle2 size={14} />
                  {skill.name}
                </span>
              ))}
            </div>
          </section>
        </section>

        <section className="demo-cta">
          <div>
            <span className="demo-eyebrow">READY TO GET STARTED?</span>
            <h2>Make this workspace yours.</h2>
            <p>
              Create an account when you're ready to save your real
              business records and profile.
            </p>
          </div>

          <button
            type="button"
            className="demo-primary-button"
            disabled={!demoReady}
            onClick={() => onContinue?.()}
          >
            Explore demo
            <ArrowRight size={18} />
          </button>

          <button
            type="button"
            className="demo-create-account"
            onClick={() => onCreateAccount?.()}
          >
            Create an account instead
          </button>
          <p className="entry-signin">
            Already have an account?{' '}
            <button type="button" onClick={onSignIn}>Sign in</button>
          </p>
        </section>

        <p className="demo-disclaimer">
          This workspace uses sample information. No real customer records
          or business transactions are being displayed.
        </p>
      </div>
    </main>
  )
}
