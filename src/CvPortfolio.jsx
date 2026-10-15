import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import './CvPortfolio.css'

export default function CvPortfolio({
  user,
  profile,
  skills = [],
  workRecords = [],
}) {
  const storageKey = `skillbiz_cv_extra_${user.id}`

  const [extra, setExtra] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey)) || {
        education: '',
        certifications: '',
        additionalExperience: '',
        languages: '',
      }
    } catch {
      return {
        education: '',
        certifications: '',
        additionalExperience: '',
        languages: '',
      }
    }
  })

  const [activeTab, setActiveTab] = useState('cv')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadCvInformation() {
      try {
        const { data, error: loadError } = await supabase
          .from('cv_profiles')
          .select(
            'education, certifications, additional_experience, languages'
          )
          .eq('user_id', user.id)
          .maybeSingle()

        if (loadError) {
          throw loadError
        }

        if (cancelled) return

        if (data) {
          const cloudExtra = {
            education: data.education || '',
            certifications: data.certifications || '',
            additionalExperience: data.additional_experience || '',
            languages: data.languages || '',
          }

          setExtra(cloudExtra)
          localStorage.setItem(storageKey, JSON.stringify(cloudExtra))
        }
      } catch (loadError) {
        if (!cancelled) {
          console.error('Could not load CV information:', loadError)
          setError(
            'Could not load CV information from the cloud. Your device copy is still available.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadCvInformation()

    return () => {
      cancelled = true
    }
  }, [user.id, storageKey])

  const completedWork = useMemo(
    () =>
      workRecords.filter(
        (work) =>
          String(work.status || '').toLowerCase() === 'completed'
      ),
    [workRecords]
  )

  const updateExtra = (field, value) => {
    setSaved(false)
    setExtra((current) => ({ ...current, [field]: value }))
  }

  const displayName =
    profile?.fullName?.trim() ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Your Name'

  const title = profile?.title?.trim() || 'Professional'

  const printDocument = () => {
    window.print()
  }

  return (
    <section className="cv-page">
      <header className="cv-heading no-print">
        <span className="cv-eyebrow">CAREER & PROFESSIONAL GROWTH</span>
        <h1>CV & Portfolio</h1>
        <p>
          Turn your SkillBiz profile, skills, and completed work into a
          professional presentation of your experience.
        </p>
      </header>

      <div className="cv-tabs no-print">
        <button
          type="button"
          className={activeTab === 'cv' ? 'selected' : ''}
          onClick={() => setActiveTab('cv')}
        >
          <span>📄</span>
          <span>
            <strong>My CV</strong>
            <small>Professional résumé</small>
          </span>
        </button>

        <button
          type="button"
          className={activeTab === 'portfolio' ? 'selected' : ''}
          onClick={() => setActiveTab('portfolio')}
        >
          <span>💼</span>
          <span>
            <strong>My Portfolio</strong>
            <small>Projects and experience</small>
          </span>
        </button>
      </div>

      <div className="cv-toolbar no-print">
        <div>
          <strong>
            {activeTab === 'cv' ? 'Your professional CV' : 'Your work portfolio'}
          </strong>
          <p>
            Generated using your current SkillBiz information.
          </p>
        </div>

        <button type="button" onClick={printDocument}>
          Download / Save PDF
        </button>
      </div>

      <article className="cv-document">
        <div className="cv-document-top">
          <div className="cv-monogram">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2>{displayName}</h2>
            <h3>{title}</h3>
            <p>
              {[profile?.location, user?.email]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>

        {activeTab === 'cv' ? (
          <>
            <section className="cv-block">
              <h3>Professional Summary</h3>
              <p>
                {profile?.bio?.trim() ||
                  `Professional ${title.toLowerCase()} building a record of skills, experience, and completed projects through SkillBiz.`}
              </p>
              {profile?.experience && (
                <p className="cv-muted">
                  Experience level: {profile.experience}
                </p>
              )}
            </section>

            <section className="cv-block">
              <h3>Skills & Expertise</h3>
              {skills.length ? (
                <div className="cv-skill-list">
                  {skills.map((skill, index) => (
                    <span key={skill.id || `${skill.name}-${index}`}>
                      {skill.name}
                      {skill.level ? ` · ${skill.level}` : ''}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="cv-muted">
                  No skills added yet. Add your skills in the My Skills section.
                </p>
              )}
            </section>

            <section className="cv-block">
              <h3>Completed Work & Experience</h3>
              {completedWork.length ? (
                completedWork.map((work, index) => (
                  <div
                    className="cv-project"
                    key={work.id || `${work.service}-${index}`}
                  >
                    <div className="cv-project-heading">
                      <strong>{work.service || 'Completed project'}</strong>
                      <span>
                        {work.workDate || work.date || ''}
                      </span>
                    </div>
                    {work.customer && (
                      <p>Client: {work.customer}</p>
                    )}
                    <p>
                      Recorded as completed in the worker's SkillBiz work
                      records.
                    </p>
                  </div>
                ))
              ) : (
                <p className="cv-muted">
                  Completed work you record in SkillBiz will appear here.
                </p>
              )}
            </section>

            <section className="cv-block">
              <h3>Education</h3>
              <p className="cv-preserved-text">
                {extra.education || 'Add your education and qualifications.'}
              </p>
            </section>

            <section className="cv-block">
              <h3>Certifications & Training</h3>
              <p className="cv-preserved-text">
                {extra.certifications ||
                  'Add any genuine certificates, training, or professional qualifications.'}
              </p>
            </section>

            <section className="cv-block">
              <h3>Additional Experience</h3>
              <p className="cv-preserved-text">
                {extra.additionalExperience ||
                  'Add relevant employment, volunteering, or other experience.'}
              </p>
            </section>

            <section className="cv-block">
              <h3>Languages</h3>
              <p className="cv-preserved-text">
                {extra.languages || 'Add the languages you speak.'}
              </p>
            </section>
          </>
        ) : (
          <>
            <section className="cv-block">
              <h3>About Me</h3>
              <p>
                {profile?.bio ||
                  'Add a professional summary to your profile to introduce your work.'}
              </p>
            </section>

            <section className="cv-block">
              <h3>Skills & Services</h3>
              {skills.length ? (
                <div className="cv-skill-list">
                  {skills.map((skill, index) => (
                    <span key={skill.id || `${skill.name}-${index}`}>
                      {skill.name}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="cv-muted">No skills have been added yet.</p>
              )}
            </section>

            <section className="cv-block">
              <h3>Selected Projects</h3>
              {completedWork.length ? (
                <div className="cv-portfolio-grid">
                  {completedWork.map((work, index) => (
                    <div
                      className="cv-portfolio-card"
                      key={work.id || `${work.service}-${index}`}
                    >
                      <span className="cv-project-number">
                        PROJECT {String(index + 1).padStart(2, '0')}
                      </span>
                      <h4>{work.service || 'Completed project'}</h4>
                      <p>
                        A project recorded as completed in SkillBiz.
                      </p>
                      {work.workDate && <small>{work.workDate}</small>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="cv-muted">
                  Your completed work will appear here when you add work
                  records in SkillBiz.
                </p>
              )}
            </section>

            <section className="cv-block">
              <h3>Education & Professional Development</h3>
              <p className="cv-preserved-text">
                {extra.education || 'Education not added yet.'}
              </p>
              <p className="cv-preserved-text">
                {extra.certifications || 'Certifications not added yet.'}
              </p>
              <p className="cv-preserved-text">
                {extra.additionalExperience ||
                  'Additional experience not added yet.'}
              </p>
            </section>

            <section className="cv-block">
              <h3>Contact</h3>
              <p>{user?.email || 'Add your contact information.'}</p>
              {profile?.location && <p>{profile.location}</p>}
            </section>
          </>
        )}

        <footer className="cv-document-footer">
          Prepared with SkillBiz AI
        </footer>
      </article>

      <section className="cv-editor no-print">
        <div>
          <span className="cv-eyebrow">PERSONALISE YOUR DOCUMENT</span>
          <h2>Complete your professional information</h2>
          <p>
            Your education, certifications, experience, and languages are saved
            to your SkillBiz account. Enter accurate information before
            exporting your CV.
          </p>
          {loading && <p role="status">Loading your saved CV information...</p>}
          {error && <p role="alert">{error}</p>}
        </div>

        <form
          onSubmit={async (event) => {
            event.preventDefault()
            setSaving(true)
            setSaved(false)
            setError('')

            try {
              const { error: saveError } = await supabase
                .from('cv_profiles')
                .upsert(
                  {
                    user_id: user.id,
                    education: extra.education,
                    certifications: extra.certifications,
                    additional_experience: extra.additionalExperience,
                    languages: extra.languages,
                    updated_at: new Date().toISOString(),
                  },
                  { onConflict: 'user_id' }
                )

              if (saveError) throw saveError

              localStorage.setItem(storageKey, JSON.stringify(extra))
              setSaved(true)
            } catch (saveError) {
              console.error('Could not save CV information:', saveError)
              setError(
                'Cloud save failed. Your changes were not confirmed as saved to Supabase. Please try again.'
              )
            } finally {
              setSaving(false)
            }
          }}
        >
          <label>
            Education
            <textarea
              rows={3}
              value={extra.education}
              onChange={(event) =>
                updateExtra('education', event.target.value)
              }
              placeholder="School, qualification, field of study, and dates"
            />
          </label>

          <label>
            Certifications and training
            <textarea
              rows={3}
              value={extra.certifications}
              onChange={(event) =>
                updateExtra('certifications', event.target.value)
              }
              placeholder="List genuine certificates and training"
            />
          </label>

          <label>
            Additional experience
            <textarea
              rows={4}
              value={extra.additionalExperience}
              onChange={(event) =>
                updateExtra('additionalExperience', event.target.value)
              }
              placeholder="Previous roles, responsibilities, and achievements"
            />
          </label>

          <label>
            Languages
            <input
              value={extra.languages}
              onChange={(event) =>
                updateExtra('languages', event.target.value)
              }
              placeholder="e.g. English, Yoruba, Hausa"
            />
          </label>

          <div className="cv-editor-actions">
            <button type="submit" disabled={saving || loading}>
              {saving ? 'Saving...' : 'Save information'}
            </button>
            {saved && (
              <span role="status">Information saved to your SkillBiz account.</span>
            )}
          </div>
        </form>
      </section>
    </section>
  )
}
