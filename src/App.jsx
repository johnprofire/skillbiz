import { useEffect, useState } from 'react'
import './App.css'

function App() {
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
          <h1>Good evening, Alex.</h1>
          <p className="subtitle">
            Here's a quick look at your business performance.
          </p>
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

                  <input
                    type="number"
                    placeholder="Amount (₦)"
                    value={newWork.amount}
                    onChange={(e) =>
                      setNewWork({ ...newWork, amount: e.target.value })
                    }
                  />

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
                      if (!newWork.service || !newWork.customer || !newWork.amount) return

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
                {workRecords.map((record, index) => (
                  <div className="work-item" key={index}>
                    <div>
                      <strong>{record.service}</strong>
                      <small>{record.customer} · {record.date}</small>
                    </div>
                    <strong>₦{Number(record.amount).toLocaleString()}</strong>
                    <span>{record.status}</span>
                  </div>
                ))}
                <div className="work-item">
                  <div>
                    <strong>Haircut & Styling</strong>
                    <small>David O. · Today</small>
                  </div>
                  <strong>₦8,000</strong>
                  <span>Completed</span>
                </div>

                <div className="work-item">
                  <div>
                    <strong>Home Electrical Repair</strong>
                    <small>Mariam K. · Yesterday</small>
                  </div>
                  <strong>₦15,500</strong>
                  <span>Completed</span>
                </div>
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
                {skills.map((skill, index) => (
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
                ))}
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
                <small>Monthly Revenue</small>
                <strong>₦284,500</strong>
                <span>↑ 18.4% this month</span>
              </div>

              <div className="card">
                <small>Customers</small>
                <strong>38</strong>
                <span>Active customers</span>
              </div>

              <div className="card">
                <small>Services</small>
                <strong>6</strong>
                <span>Available services</span>
              </div>

              <div className="card">
                <small>Rating</small>
                <strong>4.9/5</strong>
                <span>Customer satisfaction</span>
              </div>
            </section>

            <section className="dashboard-grid">
              <article className="panel">
                <span className="section-label">YOUR BUSINESS</span>
                <h2>Alex's Professional Services</h2>
                <p>Professional Barber · Lagos</p>

                <div className="tags">
                  <span>Haircut</span>
                  <span>Beard Grooming</span>
                  <span>Styling</span>
                </div>
              </article>

              <article className="panel">
                <span className="section-label">AI BUSINESS INSIGHT</span>
                <h2>Strong performance</h2>
                <p>
                  Your customer rating and completed jobs are
                  performing above your current monthly average.
                </p>

                <div className="recommendation">
                  <strong>💡 Recommendation</strong>
                  <p>
                    Consider adding a premium service package
                    to increase your average job value.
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
                  <input
                    placeholder="Service or job title"
                    value={newWork.service}
                    onChange={(e) =>
                      setNewWork({...newWork, service: e.target.value})
                    }
                  />

                  <input
                    placeholder="Customer name"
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
                    Save Work Record
                  </button>
                </div>
              )}
              <div className="work-list">
                {workRecords.map((record, index) => (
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
                ))}
              </div>
            </section>
          </section>
        )}

      </main>
    </div>
  )
}

export default App
