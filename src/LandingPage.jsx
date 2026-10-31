import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileUser,
  LockKeyhole,
  Package,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react'
import './LandingPage.css'

export default function LandingPage({ onGetStarted, onSignIn }) {
  return (
    <main className="landing-page">
      <nav className="lp-nav" aria-label="Main navigation">
        <a href="#home" className="lp-brand">
          <span className="lp-logo" aria-hidden="true">S</span>
          <span>SkillBiz <b>AI</b></span>
        </a>
        <button className="lp-login" onClick={onSignIn}>
          Sign in →
        </button>
      </nav>

      {/* SKILLBIZ HERO REDESIGN */}
      <section className="lp-hero" id="home">
        <div className="lp-hero-copy">
          <span className="lp-eyebrow lp-hero-badge">
            <Sparkles size={14} aria-hidden="true" />
            BUILT FOR AFRICA'S INFORMAL ECONOMY
          </span>

          <h1>
            Your skills.
            <br />
            Your business.
            <br />
            <span>Your next level.</span>
          </h1>

          <p className="lp-lead">
            Run your business with confidence, prove the value of your
            work, and make smarter decisions with AI — all in one place.
          </p>

          <div className="lp-actions">
            <button className="lp-primary" onClick={onGetStarted}>
              Get started free <ArrowRight size={18} aria-hidden="true" />
            </button>
            <a className="lp-secondary" href="#how-it-works">
              Explore SkillBiz <ArrowUpRight size={17} aria-hidden="true" />
            </a>
          </div>

          <div className="lp-trust-line">
            <span><CheckCircle2 size={15} /> Simple business tools</span>
            <span><CheckCircle2 size={15} /> AI-powered insights</span>
            <span><CheckCircle2 size={15} /> Built for mobile</span>
          </div>
        </div>

        <div className="lp-hero-visual" aria-label="Illustration of the SkillBiz business dashboard">
          <div className="lp-orbit lp-orbit-one" />
          <div className="lp-orbit lp-orbit-two" />

          <div className="lp-floating-note lp-note-top">
            <span className="lp-note-icon"><Sparkles size={17} /></span>
            <span>
              <strong>Smarter decisions</strong>
              <small>Your business, made clearer</small>
            </span>
          </div>

          <div className="lp-dashboard-preview">
            <div className="lp-preview-topbar">
              <div className="lp-preview-brand">
                <span className="lp-preview-logo">S</span>
                <span>SkillBiz <b>AI</b></span>
              </div>
              <span className="lp-preview-status">
                <span /> Business overview
              </span>
            </div>

            <div className="lp-preview-welcome">
              <div>
                <small>YOUR BUSINESS AT A GLANCE</small>
                <h3>Know your numbers.</h3>
              </div>
              <span className="lp-preview-sparkle"><Sparkles size={19} /></span>
            </div>

            <div className="lp-preview-metrics">
              <article>
                <span className="lp-metric-icon"><Wallet size={16} /></span>
                <small>Sales & records</small>
                <strong>Stay organised</strong>
                <span className="lp-metric-caption">Every transaction counts</span>
              </article>
              <article>
                <span className="lp-metric-icon lp-metric-green"><TrendingUp size={16} /></span>
                <small>Business insights</small>
                <strong>See the bigger picture</strong>
                <span className="lp-metric-caption">Make informed decisions</span>
              </article>
            </div>

            <div className="lp-preview-work">
              <div className="lp-preview-work-heading">
                <span><ClipboardCheck size={16} /> Your work matters</span>
                <span className="lp-preview-live">Organised</span>
              </div>
              <div className="lp-preview-work-row">
                <span className="lp-work-symbol"><BriefcaseBusiness size={16} /></span>
                <span><strong>Work records</strong><small>Keep track of completed jobs</small></span>
                <CheckCircle2 size={18} className="lp-work-check" />
              </div>
              <div className="lp-preview-work-row">
                <span className="lp-work-symbol lp-work-symbol-purple"><BadgeCheck size={16} /></span>
                <span><strong>Your professional profile</strong><small>Showcase your skills and experience</small></span>
                <ArrowUpRight size={17} className="lp-work-arrow" />
              </div>
            </div>

            <div className="lp-preview-ai">
              <span className="lp-ai-icon"><Sparkles size={17} /></span>
              <span><strong>Meet your AI Business Doctor</strong><small>Turn business information into useful insights.</small></span>
              <ArrowRight size={17} />
            </div>
          </div>

          <div className="lp-floating-note lp-note-bottom">
            <span className="lp-note-icon lp-note-green"><ShieldCheck size={18} /></span>
            <span>
              <strong>Your work has value.</strong>
              <small>Make it visible with SkillBiz</small>
            </span>
          </div>
        </div>
      </section>

      <section className="lp-stats" aria-label="Market context">
        <article>
          <strong>46M+</strong>
          <span>Micro-enterprises in Nigeria</span>
        </article>
        <article>
          <strong>~80%</strong>
          <span>Operating informally</span>
        </article>
        <article>
          <strong>92%</strong>
          <span>Of employed women in SSA working informally</span>
        </article>
      </section>

      <section className="lp-section" id="problem">
        <span className="lp-eyebrow">THE PROBLEM</span>
        <h2>Five failures. One overlooked market.</h2>
        <p className="lp-section-lead">
          The digital infrastructure of modern economies was built
          for someone else. Millions of hardworking people deserve better.
        </p>
        <div className="lp-grid lp-problems">
          <article className="lp-card">
            <span className="lp-number">01</span>
            <h3>No clear business records</h3>
            <p>Without records, real profit and margins stay hidden.</p>
          </article>
          <article className="lp-card">
            <span className="lp-number">02</span>
            <h3>Credit sales get forgotten</h3>
            <p>IOUs live in notebooks, loose papers, and memory.</p>
          </article>
          <article className="lp-card">
            <span className="lp-number">03</span>
            <h3>Digital finance feels out of reach</h3>
            <p>Many tools assume formal accounts and infrastructure.</p>
          </article>
          <article className="lp-card">
            <span className="lp-number">04</span>
            <h3>Skills without proof</h3>
            <p>Years of excellent work can leave no portable evidence.</p>
          </article>
          <article className="lp-card">
            <span className="lp-number">05</span>
            <h3>Decisions without insight</h3>
            <p>Business owners deserve useful information, not more jargon.</p>
          </article>
        </div>
      </section>

      <section className="lp-section lp-products" id="how-it-works" tabIndex={-1}>
        <span className="lp-eyebrow">ONE PLATFORM. THREE PRODUCTS.</span>
        <h2>Everything you need to run and grow.</h2>
        <p className="lp-section-lead">
          Each product is useful on its own. Together, they help
          make your work visible and your business stronger.
        </p>

        <div className="lp-grid lp-product-grid">
          <article className="lp-card lp-product-card">
            <span className="lp-product-icon blue"><BriefcaseBusiness size={23} /></span>
            <h3>Street Business OS</h3>
            <p>
              Run your everyday business without needing to be an accountant.
            </p>
            <ul>
              <li><Check size={15} /> Sales and expense tracking</li>
              <li><Check size={15} /> Inventory and low-stock reminders</li>
              <li><Check size={15} /> Credit sales and payment records</li>
              <li><Check size={15} /> Understandable profit summaries</li>
            </ul>
          </article>

          <article className="lp-card lp-product-card">
            <span className="lp-product-icon green"><BadgeCheck size={23} /></span>
            <h3>SkillProof</h3>
            <p>
              Build a professional identity that can travel from
              one job and client to the next.
            </p>
            <ul>
              <li>Work history and portfolio evidence</li>
              <li>Customer reviews with clear context</li>
              <li>Transparent verification labels</li>
              <li>A shareable professional profile</li>
            </ul>
          </article>

          <article className="lp-card lp-product-card">
            <span className="lp-product-icon purple"><Sparkles size={23} /></span>
            <h3>AI Business Doctor</h3>
            <p>
              Understand your business information in plain,
              everyday language.
            </p>
            <ul>
              <li>Business trends explained simply</li>
              <li>Inventory and unusual-pattern insights</li>
              <li>Monthly business summaries</li>
              <li>Practical prompts to support decisions</li>
            </ul>
          </article>
        </div>
      </section>

      <section className="lp-story">
        <div className="lp-story-heading">
          <span className="lp-eyebrow">A DAY IN THE LIFE</span>
          <h2>Meet Adaeze.</h2>
          <p>
            A phone accessories seller in Computer Village, Lagos.
            Here's how SkillBiz AI could help her build a stronger
            business record.
          </p>
        </div>
        <div className="lp-story-steps">
          <article>
            <span>01</span>
            <div>
              <h3>Set up her business</h3>
              <p>She records her business details, products, and prices.</p>
            </div>
          </article>
          <article>
            <span>02</span>
            <div>
              <h3>Record daily sales</h3>
              <p>She tracks sales, expenses, and customer credit.</p>
            </div>
          </article>
          <article>
            <span>03</span>
            <div>
              <h3>Understand what sells</h3>
              <p>Business insights help her review fast and slow movers.</p>
            </div>
          </article>
          <article>
            <span>04</span>
            <div>
              <h3>Build a track record</h3>
              <p>Over time, she builds a useful history of her business.</p>
            </div>
          </article>
        </div>
        <p className="lp-disclaimer">
          Adaeze is an illustrative example, not a verified customer testimonial.
        </p>
      </section>

      <section className="lp-section" id="trust">
        <span className="lp-eyebrow">BUILT ON TRUST</span>
        <h2>Trust is not a feature. It is the product.</h2>
        <p className="lp-section-lead">
          Your work and business data deserve respect, transparency,
          and control.
        </p>
        <div className="lp-grid lp-trust-grid">
          <article className="lp-card">
            <span className="lp-trust-icon"><LockKeyhole size={24} /></span>
            <h3>Privacy first</h3>
            <p>Collect only what is needed. Keep control over what is shared.</p>
          </article>
          <article className="lp-card">
            <span className="lp-trust-icon"><ShieldCheck size={24} /></span>
            <h3>Clear verification</h3>
            <p>Self-reported details and verified information are labelled clearly.</p>
          </article>
          <article className="lp-card">
            <span className="lp-trust-icon"><Zap size={24} /></span>
            <h3>Designed for real connectivity</h3>
            <p>We aim to support offline workflows and syncing when connected.</p>
          </article>
          <article className="lp-card">
            <span className="lp-trust-icon"><CalendarDays size={24} /></span>
            <h3>Mobile first</h3>
            <p>Designed around simple screens and everyday mobile devices.</p>
          </article>
        </div>
      </section>

      <section className="lp-final-cta">
        <span className="lp-eyebrow">YOUR WORK DESERVES TO COUNT</span>
        <h2>Start building your business record today.</h2>
        <p>Start for free. No formal address required.</p>
        <button className="lp-primary" onClick={onGetStarted}>
          Create your free account →
        </button>
      </section>

      <footer className="lp-footer">
        <a href="#home" className="lp-brand">
          <span className="lp-logo" aria-hidden="true">S</span>
          <span>SkillBiz <b>AI</b></span>
        </a>
        <p>SkillBiz AI · The Digital OS for Africa's Informal Economy · 2026</p>
        <p>Privacy and transparency by design.</p>
      </footer>
    </main>
  )
}
