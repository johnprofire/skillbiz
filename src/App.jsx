import { useEffect, useState } from 'react'
import {
  LayoutDashboard, UserRound, Wrench, ClipboardList, Plus, Coins,
  FileUser, CalendarDays, Store, Sparkles, Settings, Menu, Pencil, Trash2, UsersRound
} from 'lucide-react'
import Auth, { PasswordReset } from './Auth.jsx'
import LandingPage from './LandingPage.jsx'
import AiDoctor from './AiDoctor.jsx'
import Scheduler from './Scheduler.jsx'
import CvPortfolio from './CvPortfolio.jsx'
import BusinessManager from './BusinessManager.jsx'
import TeamWorkspace from './TeamWorkspace.jsx'
import { useAuth } from './lib/AuthContext.jsx'
import { supabase } from './lib/supabase'
import './App.css'
import WhatsAppSupport from './WhatsAppSupport.jsx'
import Onboarding from './Onboarding.jsx'
import ThemeSelection from './ThemeSelection.jsx'
import DemoScreen from './DemoScreen.jsx'
import PreSignupSurvey from './PreSignupSurvey.jsx'
import { claimPendingPreSignupSurvey } from './lib/preSignupSurvey'

function App() {
  const { user, loading, passwordRecovery } = useAuth()
  const [onboarded, setOnboarded] = useState(false)
  const [checkingOnboarding, setCheckingOnboarding] = useState(true)

  useEffect(() => {
    let active = true

    async function checkOnboarding() {
      if (!user) {
        if (active) {
          setOnboarded(false)
          setCheckingOnboarding(false)
        }
        return
      }

      try {
        const { data, error } = await supabase
          .from('worker_profiles')
          .select('onboarded, full_name')
          .eq('user_id', user.id)
          .maybeSingle()

        if (error) throw error

        if (active) {
          setOnboarded(
            data?.onboarded === true
          )
          setCheckingOnboarding(false)
        }
      } catch (error) {
        console.error('Onboarding status check failed:', error)
        if (active) {
          setOnboarded(false)
          setCheckingOnboarding(false)
        }
      }
    }

    checkOnboarding()

    return () => {
      active = false
    }
  }, [user])

  const hasInvitation = () =>
    new URLSearchParams(window.location.search).has('teamInvite') ||
    new URLSearchParams(window.location.search).has('token')

  const [showAuth, setShowAuth] = useState(hasInvitation)
  const [entryStep, setEntryStep] = useState('landing')
  const [authMode, setAuthMode] = useState('signin')

  const openSignIn = () => {
    setAuthMode('signin')
    setShowAuth(true)
  }

  const openSignUp = () => {
    setAuthMode('signup')
    setShowAuth(true)
  }

  // Claim a previously saved anonymous survey after authentication.
  useEffect(() => {
    if (!user) return

    let active = true

    claimPendingPreSignupSurvey()
      .then(result => {
        if (active && result.claimed) {
          console.info('Pre-registration survey linked to account.')
        }
      })
      .catch(error => {
        console.error('Survey claim failed:', error)
      })

    return () => {
      active = false
    }
  }, [user])

  if (loading) {
    return (
      <div className="auth-loading">
        Loading SkillBiz...
      </div>
    )
  }

  if (passwordRecovery) {
    return <PasswordReset />
  }

  if (!user) {
    return (
      <>
        {showAuth ? (
          <Auth initialMode={authMode} />
        ) : entryStep === 'theme' ? (
          <ThemeSelection
            onContinue={() => setEntryStep('demo')}
            onSignIn={openSignIn}
          />
        ) : entryStep === 'demo' ? (
          <DemoScreen
            onBack={() => setEntryStep('theme')}
            onContinue={() => setEntryStep('survey')}
            onCreateAccount={() => setEntryStep('survey')}
            onSignIn={openSignIn}
          />
        ) : entryStep === 'survey' ? (
          <PreSignupSurvey
            onBack={() => setEntryStep('demo')}
            onContinue={openSignUp}
            onSignIn={openSignIn}
          />
        ) : (
          <LandingPage
            onGetStarted={() => setEntryStep('theme')}
            onSignIn={openSignIn}
          />
        )}
        <WhatsAppSupport />
      </>
    )
  }

  if (checkingOnboarding) {
    return <div className="auth-loading">Preparing your SkillBiz workspace...</div>
  }

  if (!onboarded) {
    return <Onboarding user={user} onComplete={() => setOnboarded(true)} />
  }

  return (
    <>
      <Dashboard key={user.id} user={user} />
      <WhatsAppSupport />
    </>
  )
}

function getEarningsChartData(workRecords) {
  const dailyTotals = new Map()

  workRecords.forEach((work) => {
    if (String(work.status).toLowerCase() !== 'completed') return

    const date = work.workDate || work.work_date || work.date
    if (!date || !/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) return

    const amount =
      Number(String(work.amount || 0).replace(/,/g, '')) || 0

    dailyTotals.set(date, (dailyTotals.get(date) || 0) + amount)
  })

  const recent = [...dailyTotals.entries()]
    .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
    .slice(-7)

  const maxAmount = Math.max(1, ...recent.map(([, amount]) => amount))

  return recent.map(([date, amount]) => ({
    label: new Date(`${date}T12:00:00`).toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
    }),
    date,
    amount,
    height: Math.max(5, (amount / maxAmount) * 100),
  }))
}

function Dashboard({ user }) {
  const { signOut } = useAuth()

  const [userName, setUserName] = useState(() => {
    const savedName = localStorage.getItem(`skillbiz_user_name_${user.id}`)
    const profileName = user?.user_metadata?.full_name

    return savedName && savedName.trim()
      ? savedName
      : profileName && profileName.trim()
        ? profileName
        : user?.email?.split('@')[0] || 'Member'
  })
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem('skillbiz_theme')
    return ['light', 'dark', 'street'].includes(savedTheme)
      ? savedTheme
      : 'dark'
  })

  useEffect(() => {
    const root = document.documentElement

    root.setAttribute('data-theme', theme)
    root.style.colorScheme = theme === 'light' ? 'light' : 'dark'

    localStorage.setItem('skillbiz_theme', theme)
  }, [theme])

  const currentHour = new Date().getHours()

  const greeting =
    currentHour < 12
      ? 'Good morning'
      : currentHour < 18
        ? 'Good afternoon'
        : 'Good evening'

  const [active, setActive] = useState(() =>
    new URLSearchParams(window.location.search).has('teamInvite')
      ? 'team'
      : 'dashboard'
  )
  const [calendarDate, setCalendarDate] = useState(() => new Date())
  const [calendarView, setCalendarView] = useState('month')
  const [skills, setSkills] = useState(() => {
    const saved = localStorage.getItem(`skillbiz_skills_${user.id}`)
    try {
      return saved ? JSON.parse(saved) : []
    } catch {
      localStorage.removeItem(`skillbiz_skills_${user.id}`)
      return []
    }
  })
  const [skillsLoaded, setSkillsLoaded] = useState(false)

  const [showSkillForm, setShowSkillForm] = useState(false)
  const [editingSkill, setEditingSkill] = useState(null)

  const [newSkill, setNewSkill] = useState({
    name: '',
    category: '',
    level: 'Beginner',
  })

  const [showWorkForm, setShowWorkForm] = useState(false)
  const [editingWork, setEditingWork] = useState(null)
  const [workFormMessage, setWorkFormMessage] = useState('')
  const [workRecordsLoading, setWorkRecordsLoading] = useState(true)
  const [workRecords, setWorkRecords] = useState(() => {
    const saved = localStorage.getItem(`skillbiz_work_records_${user.id}`)
    try {
      return saved ? JSON.parse(saved) : []
    } catch {
      localStorage.removeItem(`skillbiz_work_records_${user.id}`)
      return []
    }
  })
  const [newWork, setNewWork] = useState({
    service: '',
    customer: '',
    amount: '',
    status: 'Completed',
    workDate: '',
  })

  useEffect(() => {
    let cancelled = false

    async function loadWorkRecords() {
      try {
        const { data, error } = await supabase
          .from('work_records')
          .select('*')
          .eq('user_id', user.id)
          .order('work_date', { ascending: false })

        if (error) throw error
        if (cancelled) return

        if (data && data.length > 0) {
          setWorkRecords(data.map((record) => ({
            ...record,
            workDate: record.work_date,
            date: record.work_date,
          })))
          return
        }

        const saved = localStorage.getItem(`skillbiz_work_records_${user.id}`)
        let localRecords = []

        try {
          localRecords = saved ? JSON.parse(saved) : []
        } catch {
          localRecords = []
        }

        if (localRecords.length > 0) {
          const rows = localRecords.map((record) => {
            const candidate = record.workDate || record.work_date
            const workDate =
              /^\d{4}-\d{2}-\d{2}$/.test(candidate || '')
                ? candidate
                : null

            return {
              user_id: user.id,
              service: String(record.service || 'Untitled job'),
              customer: String(record.customer || 'Not provided'),
              amount: Number(
                String(record.amount || 0).replace(/,/g, '')
              ) || 0,
              status: ['Completed', 'Pending', 'Cancelled'].includes(
                record.status
              ) ? record.status : 'Completed',
              work_date: workDate,
            }
          })

          const { data: migrated, error: migrationError } = await supabase
            .from('work_records')
            .insert(rows)
            .select('*')

          if (cancelled) return

          if (migrationError) {
            setWorkFormMessage(
              'Cloud migration failed. Your device records are preserved.'
            )
            return
          }

          setWorkRecords((migrated || []).map((record) => ({
            ...record,
            workDate: record.work_date,
            date: record.work_date,
          })))
        }
      } catch (error) {
        if (!cancelled) {
          setWorkFormMessage(
            'Could not load cloud records. Your device copy is preserved.'
          )
          console.error('Work records loading failed:', error)
        }
      } finally {
        if (!cancelled) setWorkRecordsLoading(false)
      }
    }

    loadWorkRecords()
    return () => {
      cancelled = true
    }
  }, [user.id])

  useEffect(() => {
    if (workRecordsLoading) return

    localStorage.setItem(
      `skillbiz_work_records_${user.id}`,
      JSON.stringify(workRecords)
    )
  }, [workRecords, workRecordsLoading, user.id])


  async function handleSaveWorkRecord() {
    if (
      !newWork.service.trim() ||
      !newWork.customer.trim() ||
      newWork.amount === ''
    ) {
      setWorkFormMessage(
        'Please fill in the service, customer, and amount.'
      )
      return
    }

    const amount = Number(
      String(newWork.amount).replace(/,/g, '')
    )

    if (!Number.isFinite(amount) || amount < 0) {
      setWorkFormMessage('Please enter a valid amount.')
      return
    }

    const payload = {
      user_id: user.id,
      service: newWork.service.trim(),
      customer: newWork.customer.trim(),
      amount,
      status: newWork.status,
      work_date: newWork.workDate || null,
    }

    setWorkFormMessage('Saving work record...')

    try {
      let savedRecord

      if (editingWork !== null) {
        const existing = workRecords[editingWork]

        if (!existing?.id) {
          setWorkFormMessage(
            'This record has no cloud ID. Please refresh and try again.'
          )
          return
        }

        const { data, error } = await supabase
          .from('work_records')
          .update({
            ...payload,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id)
          .eq('user_id', user.id)
          .select()
          .single()

        if (error) throw error
        savedRecord = data

        setWorkRecords((current) =>
          current.map((record) =>
            record.id === savedRecord.id
              ? {
                  ...savedRecord,
                  workDate: savedRecord.work_date,
                  date: savedRecord.work_date,
                }
              : record
          )
        )
      } else {
        const { data, error } = await supabase
          .from('work_records')
          .insert(payload)
          .select()
          .single()

        if (error) throw error
        savedRecord = data

        setWorkRecords((current) => [
          {
            ...savedRecord,
            workDate: savedRecord.work_date,
            date: savedRecord.work_date,
          },
          ...current,
        ])
      }

      setNewWork({
        service: '',
        customer: '',
        amount: '',
        status: 'Completed',
        workDate: '',
      })
      setEditingWork(null)
      setShowWorkForm(false)
      setWorkFormMessage('Work record saved successfully.')
    } catch (error) {
      console.error('Saving work record failed:', error)
      setWorkFormMessage(
        'Could not save to the database. Your existing records are preserved.'
      )
    }
  }


  useEffect(() => {
    localStorage.setItem(`skillbiz_user_name_${user.id}`, userName)
  }, [userName, user.id])

  useEffect(() => {
    localStorage.setItem(
      `skillbiz_skills_${user.id}`,
      JSON.stringify(skills)
    )
  }, [skills, user.id])

  useEffect(() => {
    if (!skillsLoaded) return

    let cancelled = false

    async function saveSkillsToCloud() {
      const { error } = await supabase
        .from('worker_profiles')
        .upsert(
          {
            user_id: user.id,
            skills,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        )

      if (error && !cancelled) {
        console.error('Saving skills to cloud failed:', error)
      }
    }

    saveSkillsToCloud()

    return () => {
      cancelled = true
    }
  }, [skills, skillsLoaded, user.id])

  const [compactSidebar, setCompactSidebar] = useState(false)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)

  const [profileSaved, setProfileSaved] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileLoading, setProfileLoading] = useState(true)

  const [profile, setProfile] = useState(() => {
    const key = `skillbiz_profile_${user.id}`
    try {
      const saved = localStorage.getItem(key)
      return saved ? JSON.parse(saved) : {
        fullName: userName,
        title: '',
        location: '',
        bio: '',
        experience: 'Beginner',
        portfolio: '',
      }
    } catch {
      return {
        fullName: userName,
        title: '',
        location: '',
        bio: '',
        experience: 'Beginner',
        portfolio: '',
      }
    }
  })

  useEffect(() => {
    localStorage.setItem(
      `skillbiz_profile_${user.id}`,
      JSON.stringify(profile)
    )
  }, [profile, user.id])

  useEffect(() => {
    let cancelled = false

    async function loadProfile() {
      const { data, error } = await supabase
        .from('worker_profiles')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      if (cancelled) return

      if (error) {
        setProfileMessage(
          'Could not load the cloud profile. Your device copy is preserved.'
        )
      } else {
        const localSkillsKey = `skillbiz_skills_${user.id}`
        let localSkills = []

        try {
          const savedSkills = localStorage.getItem(localSkillsKey)
          localSkills = savedSkills ? JSON.parse(savedSkills) : []
          if (!Array.isArray(localSkills)) localSkills = []
        } catch {
          localSkills = []
        }

        if (data) {
          setProfile({
            fullName: data.full_name ?? '',
            title: data.title ?? '',
            location: data.location ?? '',
            bio: data.bio ?? '',
            experience: data.experience ?? 'Beginner',
            portfolio: data.portfolio ?? '',
          })

          const cloudSkills = Array.isArray(data.skills) ? data.skills : []

          if (cloudSkills.length > 0) {
            setSkills(cloudSkills)
          } else if (localSkills.length > 0) {
            setSkills(localSkills)

            const { error: migrationError } = await supabase
              .from('worker_profiles')
              .update({
                skills: localSkills,
                updated_at: new Date().toISOString(),
              })
              .eq('user_id', user.id)

            if (migrationError) {
              console.error('Migrating skills to cloud failed:', migrationError)
            }
          } else {
            setSkills([])
          }
        } else {
          setSkills(localSkills)
        }

        if (!cancelled) setSkillsLoaded(true)
      }

      if (!cancelled) setProfileLoading(false)
    }

    loadProfile()

    return () => {
      cancelled = true
    }
  }, [user.id])

  const updateProfile = (field, value) => {
    setProfileSaved(false)
    setProfileMessage('')
    setProfile((current) => ({
      ...current,
      [field]: value,
    }))
  }

  const handleProfileSave = async (event) => {
    event.preventDefault()

    const fullName = profile.fullName.trim()
    if (!fullName) return

    setProfileSaving(true)
    setProfileSaved(false)
    setProfileMessage('')

    try {
      const { error } = await supabase
        .from('worker_profiles')
        .upsert({
          user_id: user.id,
          full_name: fullName,
          title: profile.title,
          location: profile.location,
          bio: profile.bio,
          experience: profile.experience,
          portfolio: profile.portfolio,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'user_id' })

      if (error) throw error

      setUserName(fullName)
      setProfileSaved(true)
      setProfileMessage('Profile saved successfully to Supabase.')
    } catch (error) {
      setProfileMessage(
        `Cloud save failed: ${error.message || 'Please try again.'}`
      )
    } finally {
      setProfileSaving(false)
    }
  }

  const profileFields = [
    profile.fullName,
    profile.title,
    profile.location,
    profile.bio,
    profile.experience,
    profile.portfolio,
    skills.length ? 'has-skills' : '',
  ]
  const profileCompletion = Math.round(
    (profileFields.filter((value) => String(value || '').trim()).length / profileFields.length) * 100
  )


  const navItems = [
    { id: 'team', label: 'Team', icon: UsersRound },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'profile', label: 'Profile', icon: UserRound },
    { id: 'skills', label: 'My Skills', icon: Wrench },
    { id: 'work', label: 'Work Records', icon: ClipboardList },
    { id: 'cv', label: 'CV & Portfolio', icon: FileUser },
    { id: 'scheduler', label: 'Scheduler', icon: CalendarDays },
    { id: 'business', label: 'Business', icon: Store },
    { id: 'ai', label: 'AI Doctor', icon: Sparkles },
  ]

  return (
    <div className={`app-shell ${compactSidebar ? 'sidebar-compact' : ''}`}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo">S</div>
          <div>
            <strong>SkillBiz</strong>
            <span>AI WORKSPACE</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="sidebar-label">WORKSPACE</div>

          {navItems.map((item) => (
            <button
              key={item.id}
              className={active === item.id ? 'active' : ''}
              onClick={() => setActive(item.id)}
              type="button"
            >
              <span className="sidebar-icon"><item.icon size={19} strokeWidth={1.8} aria-hidden="true" /></span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-label">ACCOUNT</div>

          <button
            className={active === 'settings' ? 'active' : ''}
            onClick={() => setActive('settings')}
            type="button"
          >
            <span className="sidebar-icon"><Settings size={19} strokeWidth={1.8} aria-hidden="true" /></span>
            <span>Settings</span>
          </button>

          <div className="sidebar-user">
            <div className="sidebar-avatar">
              {(userName || 'A').charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{userName}</strong>
              <span>SkillBiz member</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="mobile-navigation">
        {mobileMoreOpen && (
          <>
            <button
              className="mobile-more-backdrop"
              type="button"
              aria-label="Close More menu"
              onClick={() => setMobileMoreOpen(false)}
            />
            <div className="mobile-more-menu" role="menu" aria-label="More pages">
              {[
                { id: 'cv', label: 'CV & Portfolio', icon: FileUser },
                { id: 'scheduler', label: 'Scheduler', icon: CalendarDays },
                { id: 'team', label: 'Team Workspace', icon: UsersRound },
                { id: 'ai', label: 'AI Doctor', icon: Sparkles },
                { id: 'settings', label: 'Settings', icon: Settings },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  className={active === item.id ? 'active' : ''}
                  onClick={() => {
                    setActive(item.id)
                    setMobileMoreOpen(false)
                  }}
                >
                  <item.icon size={19} strokeWidth={1.8} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          {[
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'skills', label: 'Skills', icon: Wrench },
            { id: 'work', label: 'Work', icon: ClipboardList },
            { id: 'business', label: 'Business', icon: Store },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={active === item.id ? 'active' : ''}
              onClick={() => {
                setActive(item.id)
                setMobileMoreOpen(false)
              }}
              aria-current={active === item.id ? 'page' : undefined}
            >
              <span className="mobile-nav-icon" aria-hidden="true">
                <item.icon size={19} strokeWidth={1.8} />
              </span>
              <span className="mobile-nav-label">{item.label}</span>
            </button>
          ))}
          <button
            type="button"
            className={mobileMoreOpen || ['cv', 'scheduler', 'team', 'ai', 'settings'].includes(active) ? 'active' : ''}
            aria-expanded={mobileMoreOpen}
            aria-label="More navigation options"
            onClick={() => setMobileMoreOpen((open) => !open)}
          >
            <span className="mobile-nav-icon" aria-hidden="true">
              <Menu size={19} strokeWidth={1.8} />
            </span>
            <span className="mobile-nav-label">More</span>
          </button>
        </nav>
      </div>

      <main className="main-content">

        <header className="topbar">
          <span className="eyebrow">SKILLBIZ AI</span>

          <div className="welcome-row">
            <h1>{greeting}, {userName}.</h1>

          </div>

          <p className="subtitle">
            Here's a quick look at your business performance.
          </p>

        </header>


        {active === 'dashboard' && (
          <>
            <section className="quick-actions">
        <button
          type="button"
          onClick={() => setActive('skills')}
        >
          <span><Wrench size={22} strokeWidth={1.9} /></span>
          <strong>Manage Skills</strong>
          <small>Add or update your services</small>
        </button>

        <button
          type="button"
          onClick={() => {
            setActive('work')
            setShowWorkForm(true)
          }}
        >
          <span><Plus size={22} strokeWidth={2} /></span>
          <strong>Add Work Record</strong>
          <small>Track a completed job</small>
        </button>

        <button
          type="button"
          onClick={() => setActive('business')}
        >
          <span><Store size={22} strokeWidth={1.9} /></span>
          <strong>Business Center</strong>
          <small>View your business activity</small>
        </button>
      </section>

      <section className="stats">
              <div className="card">
                <small>Total Earnings</small>
                <strong>
                  ₦{workRecords
                    .filter(
                      (work) =>
                        String(work.status).toLowerCase() === 'completed'
                    )
                    .reduce(
                      (total, work) =>
                        total + Number(String(work.amount || 0).replace(/,/g, '')),
                      0
                    )
                    .toLocaleString()}
                </strong>
                <span>From completed jobs</span>
              </div>

              <div className="card">
                <small>Active Jobs</small>
                <strong>
                  {workRecords.filter(
                    (work) =>
                      String(work.status).toLowerCase() === 'pending'
                  ).length}
                </strong>
                <span>Jobs currently pending</span>
              </div>

              <div className="card">
                <small>Jobs Completed</small>
                <strong>
                  {workRecords.filter(
                    (work) =>
                      String(work.status).toLowerCase() === 'completed'
                  ).length}
                </strong>
                <span>Successfully completed</span>
              </div>

              <div className="card">
                <small>Skills Listed</small>
                <strong>{skills.length}</strong>
                <span>
                  {skills.length === 1 ? 'Skill on profile' : 'Skills on profile'}
                </span>
              </div>
            </section>

            <section className="earnings-overview panel">
        <div className="earnings-header">
          <div>
            <span className="section-label">EARNINGS OVERVIEW</span>
            <h2>Business earnings</h2>
            <p>Based on completed work records.</p>
          </div>

          <button
            type="button"
            onClick={() => setActive('work')}
          >
            View records
          </button>
        </div>

        <div className="earnings-main">
          <strong>
            ₦{workRecords
              .filter(
                (work) =>
                  String(work.status).toLowerCase() === 'completed'
              )
              .reduce(
                (total, work) =>
                  total +
                  Number(String(work.amount || 0).replace(/,/g, '')),
                0
              )
              .toLocaleString()}
          </strong>

          <span>
            {workRecords.filter(
              (work) =>
                String(work.status).toLowerCase() === 'completed'
            ).length}{' '}
            completed{' '}
            {workRecords.filter(
              (work) =>
                String(work.status).toLowerCase() === 'completed'
            ).length === 1
              ? 'job'
              : 'jobs'}
          </span>
        </div>
        <div className="earnings-chart">
          <div className="earnings-chart-heading">
            <span>Daily earnings</span>
            <small>Last 7 dates with completed work</small>
          </div>

          {getEarningsChartData(workRecords).length === 0 ? (
            <p className="earnings-chart-empty">
              Complete a work record to see your earnings chart here.
            </p>
          ) : (
            <div className="earnings-bars">
              {getEarningsChartData(workRecords).map((item, index) => (
                <div className="earnings-bar-item" key={`${item.label}-${index}`}>
                  <div className="earnings-bar-track">
                    <div
                      className="earnings-bar-fill"
                      style={{ height: `${item.height}%` }}
                      title={`₦${item.amount.toLocaleString()}`}
                    />
                  </div>
                  <strong>₦{item.amount.toLocaleString()}</strong>
                  <span title={item.date}>{item.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="activity-panel panel">
        <div className="activity-header">
          <div>
            <span className="section-label">RECENT ACTIVITY</span>
            <h2>Latest work</h2>
          </div>

          <button
            type="button"
            onClick={() => setActive('work')}
          >
            View all
          </button>
        </div>

        <div className="activity-list">
          {workRecords.length === 0 ? (
            <div className="activity-empty">
              <strong>No activity yet</strong>
              <span>Your latest work records will appear here.</span>
            </div>
          ) : (
            workRecords
              .slice(-5)
              .reverse()
              .map((record, index) => (
                <div className="activity-item" key={index}>
                  <div className="activity-icon"><Coins size={22} strokeWidth={1.9} aria-hidden="true" /></div>

                  <div className="activity-info">
                    <strong>{record.service}</strong>
                    <span>
                      {record.customer} · {record.date}
                    </span>
                  </div>

                  <div className="activity-value">
                    ₦{Number(record.amount || 0).toLocaleString()}
                  </div>
                </div>
              ))
          )}
        </div>
      </section>

      <section className="dashboard-grid">
              <article className="panel">
                <span className="section-label">✦ AI INSIGHT</span>

                <h2>
                  {workRecords.length === 0
                    ? 'Start building your business.'
                    : workRecords.filter(
                        (work) =>
                          String(work.status).toLowerCase() === 'completed'
                      ).length > 0
                      ? 'Your business is active.'
                      : 'Your next job is an opportunity.'}
                </h2>

                <p>
                  {workRecords.length === 0 ? (
                    'Add your first work record to start tracking jobs, earnings, and business activity.'
                  ) : (
                    <>
                      You currently have {workRecords.length} work record
                      {workRecords.length === 1 ? '' : 's'} in your SkillBiz workspace.
                    </>
                  )}
                </p>

                <div className="recommendation">
                  <strong>💡 AI Recommendation</strong>
                  <p>
                    {skills.length === 0
                      ? 'Add your skills to make your profile more useful to potential customers.'
                      : workRecords.length === 0
                        ? 'Record your completed jobs so SkillBiz can help you understand your earnings.'
                        : 'Keep your work records updated to build a clearer picture of your business performance.'}
                  </p>
                </div>
              </article>

              <article className="panel">
                <span className="section-label">◉ PROFILE OVERVIEW</span>
                <h2>{userName}</h2>
                <p>{user?.email || 'SkillBiz member'}</p>

                <div className="score">
                  <strong>{Math.min(skills.length * 10, 100)}%</strong>
                  <div className="progress">
                    <div
                      style={{
                        width: Math.min(skills.length * 10, 100) + '%'
                      }}
                    ></div>
                  </div>
                </div>

                <div className="tags">
                  {skills.length > 0 ? (
                    skills.slice(0, 3).map((skill, index) => (
                      <span key={index}>{skill.name}</span>
                    ))
                  ) : (
                    <span>Add skills to complete your profile</span>
                  )}
                </div>
              </article>
            </section>

            <section className="panel work-section">
              <span className="section-label">RECENT ACTIVITY</span>
              <h2>Recent Work</h2>

              {showWorkForm && (
                <div className="work-form">
                  <label>Service or job</label>
                  <input
                    type="text"
                    placeholder="Service or job title"
                    value={newWork.service}
                    onChange={(e) =>
                      setNewWork({ ...newWork, service: e.target.value })
                    }
                  />

                  <label>Customer name</label>
                  <input
                    type="text"
                    placeholder="Customer name"
                    value={newWork.customer}
                    onChange={(e) =>
                      setNewWork({ ...newWork, customer: e.target.value })
                    }
                  />

                  <label>Amount earned</label>
                  <input
                    type="number"
                    placeholder="e.g. 15000"
                    value={newWork.amount}
                    onChange={(e) =>
                      setNewWork({ ...newWork, amount: e.target.value })
                    }
                  />

                  <label>Work Date (optional)</label>
                  <input
                    type="date"
                    value={newWork.workDate || ''}
                    onChange={(e) =>
                      setNewWork({ ...newWork, workDate: e.target.value })
                    }
                  />

                  <label>Status</label>
                  <select
                    value={newWork.status}
                    onChange={(e) =>
                      setNewWork({ ...newWork, status: e.target.value })
                    }
                  >
                    <option>Completed</option>
                    <option>Pending</option>
                    <option>Cancelled</option>
                  </select>

                  <button
                    className="add-work-btn"
                    onClick={handleSaveWorkRecord}
                  >
                    {editingWork !== null ? 'Update Work Record' : 'Save Work Record'}
                  </button>
                </div>
              )}

              <div className="work-list">
                {workRecords.length === 0 ? (
                  <div className="empty-work-state">
                    <strong>No work records yet</strong>
                    <p>Add your first completed job to start tracking your earnings.</p>
                    <button
                      className="empty-state-btn"
                      onClick={() => setShowWorkForm(true)}
                    >
                      + Add your first job
                    </button>
                  </div>
                ) : (
                  workRecords.map((record, index) => (
                    <div className="work-item" key={index}>
                      <div>
                        <strong>{record.service}</strong>
                        <small>{record.customer} · {record.date}</small>
                      </div>
                      <strong>₦{Number(record.amount).toLocaleString()}</strong>
                      <span>{record.status}</span>
                    </div>
                  ))
                )}

              </div>
            </section>
          </>
        )}

        {active === 'profile' && (
          <section className="profile-page">
            <div className="page-heading">
              <span className="section-label">MY PROFILE</span>
              <h2>Professional Profile</h2>
              <p>Show clients who you are and what you can do.</p>
            </div>

            <section className="profile-summary card">
              <div className="profile-avatar">
                {(profile.fullName || 'M').charAt(0).toUpperCase()}
              </div>
              <div className="profile-summary-info">
                <h3>{profile.fullName || 'Your name'}</h3>
                <p>{profile.title || 'Add your professional title'}</p>
                <span>{profile.location || 'Add your location'}</span>
              </div>
              <div className="profile-progress">
                <strong>{profileCompletion}%</strong>
                <span>Profile complete</span>
                <div className="profile-progress-track">
                  <div style={{ width: `${profileCompletion}%` }} />
                </div>
              </div>
            </section>

            <form className="profile-form card" onSubmit={handleProfileSave}>
              <h3>Basic information</h3>
              <label>Full name
                <input value={profile.fullName}
                  onChange={(e) => updateProfile('fullName', e.target.value)}
                  placeholder="Enter your full name" maxLength={100} required />
              </label>
              <label>Professional title
                <input value={profile.title}
                  onChange={(e) => updateProfile('title', e.target.value)}
                  placeholder="e.g. Electrician, Tailor, Web Developer" maxLength={120} />
              </label>
              <label>Location
                <input value={profile.location}
                  onChange={(e) => updateProfile('location', e.target.value)}
                  placeholder="City or state" maxLength={100} />
              </label>
              <label>About me
                <textarea value={profile.bio}
                  onChange={(e) => updateProfile('bio', e.target.value)}
                  placeholder="Describe your experience and services"
                  rows={5} maxLength={1000} />
              </label>
              <label>Experience level
                <select value={profile.experience}
                  onChange={(e) => updateProfile('experience', e.target.value)}>
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Experienced</option>
                  <option>Expert</option>
                </select>
              </label>
              <label>Portfolio link (optional)
                <input type="url" value={profile.portfolio}
                  onChange={(e) => updateProfile('portfolio', e.target.value)}
                  placeholder="https://..." maxLength={500} />
              </label>

              <h3>My skills</h3>
              {skills.length ? (
                <div className="profile-skill-list">
                  {skills.map((skill, i) => (
                    <span key={skill.id || `${skill.name}-${i}`}>{skill.name}</span>
                  ))}
                </div>
              ) : (
                <p>No skills added yet. Add skills in My Skills.</p>
              )}
              <button
                type="submit"
                className="profile-save-button"
                disabled={profileLoading || profileSaving}
              >
                {profileLoading
                  ? 'Loading profile...'
                  : profileSaving
                    ? 'Saving...'
                    : 'Save profile'}
              </button>
              {profileMessage && (
                <p className="profile-save-status" role="status">
                  {profileMessage}
                </p>
              )}
            </form>
          </section>
        )}

        {active === 'cv' && (
          <CvPortfolio
            user={user}
            profile={profile}
            skills={skills}
            workRecords={workRecords}
          />
        )}

        {active === 'skills' && (
          <section className="skills-page">
            <div className="page-heading">
              <span className="section-label">MY SKILLS</span>
              <h2>My Skills</h2>
              <p>Build trust by showing clients what you can do.</p>
            </div>

            <section className="panel">
              <div className="work-header">
                <h2>Your Skills</h2>
                <button
                  className="add-work-btn"
                  onClick={() => setShowSkillForm(!showSkillForm)}
                >
                  {showSkillForm ? 'Close' : '+ Add Skill'}
                </button>
              </div>

              {showSkillForm && (
                <div className="work-form">
                  <input
                    placeholder="Skill name"
                    value={newSkill.name}
                    onChange={(e) =>
                      setNewSkill({...newSkill, name: e.target.value})
                    }
                  />

                  <select
                    value={newSkill.category}
                    onChange={(e) =>
                      setNewSkill({...newSkill, category: e.target.value})
                    }
                  >
                    <option value="">Select category</option>
                    <option>Technology</option>
                    <option>Design & Creative</option>
                    <option>Beauty & Personal Care</option>
                    <option>Construction & Repairs</option>
                    <option>Fashion & Tailoring</option>
                    <option>Food & Catering</option>
                    <option>Photography & Video</option>
                    <option>Business & Finance</option>
                    <option>Education & Tutoring</option>
                    <option>Marketing & Social Media</option>
                    <option>Transportation</option>
                    <option>Cleaning & Home Services</option>
                    <option>Other</option>
                  </select>

                  <select
                    value={newSkill.level}
                    onChange={(e) =>
                      setNewSkill({...newSkill, level: e.target.value})
                    }
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Advanced</option>
                    <option>Expert</option>
                  </select>

                  <button
                    className="add-work-btn"
                    onClick={() => {
                      if (!newSkill.name || !newSkill.category) return

                      if (editingSkill !== null) {
                        setSkills(
                          skills.map((skill, index) =>
                            index === editingSkill ? newSkill : skill
                          )
                        )
                      } else {
                        setSkills([...skills, newSkill])
                      }

                      setNewSkill({
                        name: '',
                        category: '',
                        level: 'Beginner'
                      })

                      setEditingSkill(null)
                      setShowSkillForm(false)
                    }}
                  >
                    {editingSkill !== null ? 'Update Skill' : 'Save Skill'}
                  </button>
                </div>
              )}

              <div className="work-list">
                {skills.length === 0 ? (
                  <div className="empty-work-state">
                    <strong>No skills added yet</strong>
                    <p>Add your first skill to start building your profile.</p>
                    <button
                      className="empty-state-btn"
                      onClick={() => setShowSkillForm(true)}
                    >
                      + Add your first skill
                    </button>
                  </div>
                ) : (
                  skills.map((skill, index) => (
                    <div className="work-item" key={index}>
                    <div>
                      <strong>{skill.name}</strong>
                      <small>{skill.category}</small>
                    </div>

                    <span>{skill.level}</span>

                    <div className="work-actions">
                      <button
                        onClick={() => {
                          setNewSkill(skill)
                          setEditingSkill(index)
                          setShowSkillForm(true)
                        }}
                      >
                        <Pencil size={15} aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => {
                          if (
                            window.confirm(
                              'Are you sure you want to delete this skill?'
                            )
                          ) {
                            setSkills(
                              skills.filter((_, skillIndex) => skillIndex !== index)
                            )
                          }
                        }}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                  ))
                )}
              </div>
            </section>
          </section>
        )}

        {active === 'settings' && (
          <section className="page-section settings-page">
            <div className="section-heading">
              <div>
                <span className="eyebrow">ACCOUNT</span>
                <h2>Settings</h2>
                <p>Manage your SkillBiz workspace and preferences.</p>
              </div>
            </div>

            <div className="settings-grid">
              <div className="settings-card">
                <div className="settings-card-heading">
                  <div className="settings-card-icon">🎨</div>
                  <div>
                    <h3>Appearance</h3>
                    <p>Choose how SkillBiz looks.</p>
                  </div>
                </div>

                <label className="settings-field">
                  <span>Theme</span>
                  <select
                    value={theme}
                    onChange={(e) => setTheme(e.target.value)}
                    aria-label="Choose theme"
                  >
                    <option value="light">Light Mode</option>
                    <option value="dark">Dark Mode</option>
                    <option value="street">Street Mode</option>
                  </select>
                </label>
              </div>

              <div className="settings-card">
                <div className="settings-card-heading">
                  <div className="settings-card-icon">🔔</div>
                  <div>
                    <h3>Notifications</h3>
                    <p>Control workspace notifications.</p>
                  </div>
                </div>

                <div className="settings-option">
                  <div>
                    <strong>Workspace updates</strong>
                    <span>Receive updates about your SkillBiz activity.</span>
                  </div>
                  <input type="checkbox" defaultChecked />
                </div>

                <div className="settings-option">
                  <div>
                    <strong>New opportunities</strong>
                    <span>Get notified when relevant opportunities appear.</span>
                  </div>
                  <input type="checkbox" defaultChecked />
                </div>
              </div>

              <div className="settings-card">
                <div className="settings-card-heading">
                  <div className="settings-card-icon">🔐</div>
                  <div>
                    <h3>Account</h3>
                    <p>Information connected to this account.</p>
                  </div>
                </div>

                <div className="account-detail">
                  <span>Email</span>
                  <strong>{user?.email || 'No email available'}</strong>
                </div>

                <div className="account-detail">
                  <span>Account status</span>
                  <strong className="account-status">Active</strong>
                </div>
              </div>

              <div className="settings-card danger-card">
                <div className="settings-card-heading">
                  <div className="settings-card-icon">🚪</div>
                  <div>
                    <h3>Sign out</h3>
                    <p>Sign out of this SkillBiz account.</p>
                  </div>
                </div>

                <button
                  className="sign-out-btn"
                  type="button"
                  onClick={async () => {
                    await signOut()
                    localStorage.removeItem('skillbiz_theme')
                    document.documentElement.removeAttribute('data-theme')
                    document.documentElement.style.colorScheme = 'dark'
                  }}
                >
                  Sign out
                </button>
              </div>
            </div>
          </section>
        )}

        {active === 'business' && (
          <section className="business-page">
            <BusinessManager user={user} />

            <div className="page-heading">
              <span className="section-label">BUSINESS CENTER</span>
              <h2>Business</h2>
              <p>Manage your services, customers, and business performance.</p>
            </div>

            <section className="stats">
              <div className="card">
                <small>Total Earnings</small>
                <strong>
                  ₦{workRecords
                    .filter(
                      (work) =>
                        String(work.status).toLowerCase() === 'completed'
                    )
                    .reduce(
                      (total, work) =>
                        total + Number(String(work.amount || 0).replace(/,/g, '')),
                      0
                    )
                    .toLocaleString()}
                </strong>
                <span>From completed jobs</span>
              </div>

              <div className="card">
                <small>Jobs Completed</small>
                <strong>
                  {workRecords.filter(
                    (work) =>
                      String(work.status).toLowerCase() === 'completed'
                  ).length}
                </strong>
                <span>Completed work</span>
              </div>

              <div className="card">
                <small>Skills</small>
                <strong>{skills.length}</strong>
                <span>Skills listed</span>
              </div>

              <div className="card">
                <small>Customer Reviews</small>
                <strong>—</strong>
                <span>Reviews coming soon</span>
              </div>
            </section>

            <section className="dashboard-grid">
              <article className="panel">
                <span className="section-label">YOUR BUSINESS</span>
                <h2>{userName}'s Skills</h2>
                <p>
                  {skills.length === 0 ? (
                    'Add your first skill to start building your business profile.'
                  ) : (
                    <>
                      {skills.length} skill{skills.length === 1 ? '' : 's'} currently listed.
                    </>
                  )}
                </p>

                <div className="tags">
                  {skills.length === 0 ? (
                    <span>No skills added yet</span>
                  ) : (
                    skills.slice(0, 5).map((skill, index) => (
                      <span key={index}>{skill.name}</span>
                    ))
                  )}
                </div>
              </article>

              <article className="panel">
                <span className="section-label">BUSINESS INSIGHT</span>
                <h2>
                  {workRecords.length === 0
                    ? 'Start building your records'
                    : 'Keep building your business'}
                </h2>
                <p>
                  {workRecords.length === 0
                    ? 'Start building your records'
                    : (
                        <>
                          You currently have {workRecords.length} work record
                          {workRecords.length === 1 ? '' : 's'} and {skills.length} skill
                          {skills.length === 1 ? '' : 's'} listed.
                        </>
                      )}                </p>

                <div className="recommendation">
                  <strong>💡 Next step</strong>
                  <p>
                    {skills.length === 0
                      ? 'Add your skills so customers can understand what you offer.'
                      : workRecords.length === 0
                        ? 'Add a work record whenever you complete a job.'
                        : 'Keep your work records updated so your business dashboard stays accurate.'}
                  </p>
                </div>
              </article>
            </section>
          </section>
        )}

        {active === 'work' && (
          <section className="work-page">
            <div className="page-heading">
              <span className="section-label">WORK HISTORY</span>
              <h2>Work Records</h2>
              <p>Track completed jobs, earnings, and customer activity.</p>
            </div>

            <section className="stats work-summary">
              <div className="card">
                <small>Total Records</small>
                <strong>{workRecords.length}</strong>
                <span>All recorded jobs</span>
              </div>

              <div className="card">
                <small>Completed</small>
                <strong>
                  {workRecords.filter(
                    (work) =>
                      String(work.status).toLowerCase() === 'completed'
                  ).length}
                </strong>
                <span>Finished jobs</span>
              </div>

              <div className="card">
                <small>Pending</small>
                <strong>
                  {workRecords.filter(
                    (work) =>
                      String(work.status).toLowerCase() === 'pending'
                  ).length}
                </strong>
                <span>Awaiting completion</span>
              </div>

              <div className="card">
                <small>Total Earnings</small>
                <strong>
                  ₦{workRecords
                    .filter(
                      (work) =>
                        String(work.status).toLowerCase() === 'completed'
                    )
                    .reduce(
                      (total, work) =>
                        total +
                        Number(String(work.amount || 0).replace(/,/g, '')),
                      0
                    )
                    .toLocaleString()}
                </strong>
                <span>Completed work</span>
              </div>
            </section>

            <section className="panel work-section">
              <div className="work-header">
                <h2>Recent Work</h2>
                <button
                  className="add-work-btn"
                  onClick={() => setShowWorkForm(!showWorkForm)}
                >
                  {showWorkForm ? 'Close' : '+ Add Work Record'}
                </button>
              </div>

              {showWorkForm && (
                <div className="work-form">
                  <label>Service or job</label>
                  <input
                    placeholder="e.g. Haircut, Logo design, Plumbing"
                    value={newWork.service}
                    onChange={(e) =>
                      setNewWork({...newWork, service: e.target.value})
                    }
                  />

                  <label>Customer name</label>
                  <input
                    placeholder="e.g. Daniel"
                    value={newWork.customer}
                    onChange={(e) =>
                      setNewWork({...newWork, customer: e.target.value})
                    }
                  />

                  <input
                    type="number"
                    placeholder="Amount (₦)"
                    value={newWork.amount}
                    onChange={(e) =>
                      setNewWork({...newWork, amount: e.target.value})
                    }
                  />

                  <label>Work Date (optional)</label>
                  <input
                    type="date"
                    value={newWork.workDate || ''}
                    onChange={(e) =>
                      setNewWork({ ...newWork, workDate: e.target.value })
                    }
                  />

                  <label>Status</label>
                  <select
                    value={newWork.status}
                    onChange={(e) =>
                      setNewWork({...newWork, status: e.target.value})
                    }
                  >
                    <option>Completed</option>
                    <option>Pending</option>
                    <option>Cancelled</option>
                  </select>

                  {workFormMessage && (
                    <p className="form-message">{workFormMessage}</p>
                  )}

                  <button
                    className="add-work-btn"
                    onClick={handleSaveWorkRecord}
                  >
                    {editingWork !== null ? 'Update Work Record' : 'Save Work Record'}
                  </button>
                </div>
              )}
              <div className="work-list">
                {workRecords.length === 0 ? (
                  <div className="empty-work-state">
                    <strong>No work records yet</strong>
                    <p>Add a job to keep track of your work and earnings.</p>
                    <button
                      className="empty-state-btn"
                      onClick={() => setShowWorkForm(true)}
                    >
                      + Add your first job
                    </button>
                  </div>
                ) : (
                  workRecords.map((record, index) => (
                    <div className="work-item" key={index}>
                    <div className="work-item-main">
                      <strong>{record.service}</strong>
                      <small>{record.customer} · {record.date}</small>
                    </div>

                    <span className="work-item-amount">
                      ₦{Number(record.amount).toLocaleString()}
                    </span>

                    <span
                      className={
                        'work-status work-status-' +
                        String(record.status || 'Completed').toLowerCase()
                      }
                    >
                      {record.status || 'Completed'}
                    </span>

                    <div className="work-actions">
                    <button
                      onClick={() => {
                        setNewWork({
                          service: record.service,
                          customer: record.customer,
                          amount: record.amount,
                          status: record.status || 'Completed',
                          workDate: record.workDate || record.work_date || new Date().toLocaleDateString('en-CA')
                        })
                        setEditingWork(index)
                        setShowWorkForm(true)
                      }}
                    >
                      <Pencil size={15} aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={async () => {
                        if (!window.confirm('Are you sure you want to delete this record?')) {
                          return
                        }

                        if (!record.id) {
                          window.alert('This record has no cloud ID. Refresh your records before deleting it.')
                          return
                        }

                        try {
                          const { error } = await supabase
                            .from('work_records')
                            .delete()
                            .eq('id', record.id)
                            .eq('user_id', user.id)

                          if (error) throw error

                          setWorkRecords((current) =>
                            current.filter((item) => item.id !== record.id)
                          )
                          setWorkFormMessage('Work record deleted successfully.')
                        } catch (error) {
                          console.error('Deleting work record failed:', error)
                          window.alert('Could not delete the record from the database. Please try again.')
                        }
                      }}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                    </div>
                  </div>
                  ))
                )}
              </div>
            </section>
          </section>
        )}

        {active === 'scheduler' && (
          <Scheduler
            calendarDate={calendarDate}
            setCalendarDate={setCalendarDate}
            calendarView={calendarView}
            setCalendarView={setCalendarView}
            workRecords={workRecords}
          />
        )}

        {active === 'team' && <TeamWorkspace key={user.id} user={user} />}

        {active === 'ai' && (
          <section className="ai-doctor-page">
            <div className="page-heading">
              <span className="section-label">SKILLBIZ AI</span>
              <h2>AI Business Doctor</h2>
              <p>Ask questions and get practical advice for your business.</p>
            </div>
            <AiDoctor />
          </section>
        )}

      </main>
    </div>
  )
}

export default App
