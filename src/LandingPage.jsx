import { Sparkles } from 'lucide-react'
import './LandingPage.css'

export default function LandingPage({ onGetStarted }) {
  return (
    <main className="landing-page">
      <nav className="lp-nav" aria-label="Main navigation">
        <a href="#home" className="lp-brand">
          <span className="lp-logo" aria-hidden="true">S</span>
          <span>SkillBiz <b>AI</b></span>
        </a>
        <button className="lp-login" onClick={onGetStarted}>
          Sign in →
        </button>
      </nav>

      <section className="lp-hero" id="home">
        <span className="lp-eyebrow">
          BUILT FOR AFRICA'S INFORMAL ECONOMY
        </span>
        <h1>
          The digital OS for <span>46 million businesses</span> the world ignores.
        </h1>
        <p className="lp-lead">
          Track your business, prove your skills, and get AI-powered
          insights — all in one simple platform built for real work.
        </p>
        <div className="lp-actions">
          <button className="lp-primary" onClick={onGetStarted}>
            Start for free <span>→</span>
          </button>
          <a className="lp-secondary" href="#how-it-works">
            See how it works ↓
          </a>
        </div>
        <div className="lp-trust-line">
          <span>✓ No bank account required</span>
          <span>✓ Simple to use</span>
          <span>✓ Your data matters</span>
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
            <span className="lp-product-icon blue">▥</span>
            <h3>Street Business OS</h3>
            <p>
              Run your everyday business without needing to be an accountant.
            </p>
            <ul>
              <li>Sales and expense tracking</li>
              <li>Inventory and low-stock reminders</li>
              <li>Credit sales and payment records</li>
              <li>Understandable profit summaries</li>
            </ul>
          </article>

          <article className="lp-card lp-product-card">
            <span className="lp-product-icon green">✓</span>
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
            <span className="lp-product-icon purple"><Sparkles size={23} aria-hidden="true" /></span>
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
            <span className="lp-trust-icon">◇</span>
            <h3>Privacy first</h3>
            <p>Collect only what is needed. Keep control over what is shared.</p>
          </article>
          <article className="lp-card">
            <span className="lp-trust-icon">✓</span>
            <h3>Clear verification</h3>
            <p>Self-reported details and verified information are labelled clearly.</p>
          </article>
          <article className="lp-card">
            <span className="lp-trust-icon">↻</span>
            <h3>Designed for real connectivity</h3>
            <p>We aim to support offline workflows and syncing when connected.</p>
          </article>
          <article className="lp-card">
            <span className="lp-trust-icon">▯</span>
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
