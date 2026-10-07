import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [userName, setUserName] = useState(() => {
    const savedName = localStorage.getItem('skillbiz_user_name')
    return savedName && savedName.trim() ? savedName : 'Alex'
  })
  const [editingName, setEditingName] = useState(false)

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('skillbiz_theme') || 'dark-red'
  })
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('skillbiz_theme', theme)
  }, [theme])

  const currentHour = new Date().getHours()

  const greeting =
    currentHour < 12
      ? 'Good morning'
      : currentHour < 18
        ? 'Good afternoon'
        : 'Good evening'

  const [active, setActive] = useState('dashboard')
  const [skills, setSkills] = useState(() => {
    const saved = localStorage.getItem('skillbiz_skills')
    return saved ? JSON.parse(saved) : []
  })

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
  const [workRecords, setWorkRecords] = useState(() => {
    const saved = localStorage.getItem('skillbiz_work_records')
    return saved ? JSON.parse(saved) : []
  })
  const [newWork, setNewWork] = useState({
    service: '',
    customer: '',
    amount: '',
    status: 'Completed',
  })

  useEffect(() => {
    localStorage.setItem(
      'skillbiz_work_records',
      JSON.stringify(workRecords)
    )
  }, [workRecords])

  useEffect(() => {
    localStorage.setItem('skillbiz_user_name', userName)
  }, [userName])

  useEffect(() => {
    localStorage.setItem(
      'skillbiz_skills',
      JSON.stringify(skills)
    )
  }, [skills])

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
    { id: 'skills', label: 'My Skills', icon: '✦' },
    { id: 'work', label: 'Work Records', icon: '✓' },
    { id: 'business', label: 'Business', icon: '▣' },
  ]

  return (
    <div className="app-shell">
      <main className="main-content">

        <header className="topbar">
          <span className="eyebrow">SKILLBIZ AI</span>

          <div className="welcome-row">
            <h1>{greeting}, {userName}.</h1>

            {!editingName && (
              <button
                className="change-name-btn"
                type="button"
                onClick={() => setEditingName(true)}
              >
                Edit name
              </button>
            )}
          </div>

          {editingName && (
            <div className="name-editor">
              <input
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                aria-label="Your name"
                placeholder="Enter your name"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setEditingName(false)}
              >
                Done
              </button>
            </div>
          )}
          <p className="subtitle">
            Here's a quick look at your business performance.
          </p>

          <div className="theme-switcher">
            <span>Theme</span>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              aria-label="Choose theme"
            >
              <option value="dark-red">Dark Red + Silver</option>
              <option value="dark">Dark Mode</option>
              <option value="blue">Blue + White</option>
            </select>
          </div>
        </header>

        <nav className="demo-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={active === item.id ? 'active' : ''}
              onClick={() => setActive(item.id)}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </nav>

        {active === 'dashboard' && (
          <>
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
                <strong>{workRecords.filter((work) => work.status === 'Completed').length}</strong>
                <span>Completed jobs</span>
              </div>
              <div className="card">
                <small>Skill Score</small>
                <strong>{Math.min(skills.length * 10, 100)}/100</strong>
                <span>{skills.length} skill{skills.length === 1 ? '' : 's'} listed</span>
              </div>

              <div className="card">
                <small>Customer Rating</small>
                <strong>—</strong>
                <span>Reviews coming soon</span>
              </div>
            </section>

            <section className="dashboard-grid">
              <article className="panel">
                <span className="section-label">✦ AI INSIGHT</span>
                <h2>Your business is growing.</h2>
                <p>
                  Completed jobs increased by 20% this month.
                  Weekends are your strongest earning period.
                </p>

                <div className="recommendation">
                  <strong>💡 AI Recommendation</strong>
                  <p>
                    Add one extra appointment slot on Saturday
                    to serve more customers.
                  </p>
                </div>
              </article>

              <article className="panel">
                <span className="section-label">✓ VERIFIED PROFILE</span>
                <h2>Alex Okafor</h2>
                <p>Professional Barber · Lagos</p>

                <div className="score">
                  <strong>87%</strong>
                  <div className="progress"><div></div></div>
                </div>

                <div className="tags">
                  <span>Haircut</span>
                  <span>Beard Grooming</span>
                  <span>Styling</span>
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

                  <input
                    type="text"
                    placeholder="Customer name"
                    value={newWork.customer}
                    onChange={(e) =>
                      setNewWork({ ...newWork, customer: e.target.value })
                    }
                  />

                  <label>Amount</label>
                  <label>Amount earned</label>
                  <input
                    type="number"
                    placeholder="e.g. 15000"
                    value={newWork.amount}
                    onChange={(e) =>
                      setNewWork({ ...newWork, amount: e.target.value })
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
                    onClick={() => {
                      if (!newWork.service || !newWork.customer || !newWork.amount) {
          setWorkFormMessage('Please fill in the service, customer, and amount.')
          return
        }

        setWorkFormMessage('')

                      setWorkRecords([
                        ...workRecords,
                        {
                          ...newWork,
                          date: 'Just now',
                        },
                      ])

                      setNewWork({
                        service: '',
                        customer: '',
                        amount: '',
                        status: 'Completed',
                      })

                      setShowWorkForm(false)
                    }}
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
                        Edit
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
                        Delete
                      </button>
                    </div>
                  </div>
                  ))
                )}
              </div>
            </section>
          </section>
        )}

        {active === 'business' && (
          <section className="business-page">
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
                  {skills.length === 0
                    ? 'Add your first skill to start building your business profile.'
                    : `${skills.length} skill${skills.length === 1 ? '' : 's'} currently listed.`}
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
                    ? 'Add your first work record to start tracking earnings and completed jobs.'
                    : `You currently have ${workRecords.length} work record${workRecords.length === 1 ? '' : 's'} and ${skills.length} skill${skills.length === 1 ? '' : 's'} listed.`}
                </p>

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
                    onClick={() => {
                      if (!newWork.service || !newWork.customer || !newWork.amount) return

                      if (editingWork !== null) {
                        setWorkRecords(
                          workRecords.map((record, index) =>
                            index === editingWork
                              ? {...newWork, date: record.date}
                              : record
                          )
                        )
                      } else {
                        setWorkRecords([
                          ...workRecords,
                          {...newWork, date: 'Just now'}
                        ])
                      }

                      setNewWork({
                        service: '',
                        customer: '',
                        amount: '',
                        status: 'Completed'
                      })

                      setEditingWork(null)
                      setShowWorkForm(false)
                    }}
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
                    <strong>{record.service}</strong>
                    <small>{record.customer} · {record.date}</small>
                    <span>₦{Number(record.amount).toLocaleString()}</span>

                    <button
                      onClick={() => {
                        setNewWork({
                          service: record.service,
                          customer: record.customer,
                          amount: record.amount,
                          status: record.status || 'Completed'
                        })
                        setEditingWork(index)
                        setShowWorkForm(true)
                      }}
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => {
                        if (window.confirm('Are you sure you want to delete this record?')) {
                          setWorkRecords(
                            workRecords.filter((_, i) => i !== index)
                          )
                        }
                      }}
                    >
                      Delete
                    </button>
                  </div>
                  ))
                )}
              </div>
            </section>
          </section>
        )}

      </main>
    </div>
  )
}

export default App
