import {
  ArrowRight,
  ArrowUpRight,
  Brain,
  ChatCircleText,
  ClockCounterClockwise,
  Database,
  EnvelopeSimple,
  FileText,
  ArrowsLeftRight,
  Lightning,
  ShieldCheck,
  Sparkle,
  UsersThree,
  CheckCircle,
  PlugsConnected,
} from "@phosphor-icons/react";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Waada — Never lose the context behind a deal" },
      {
        name: "description",
        content:
          "Waada preserves customer promises, decisions and account knowledge when sales representatives change.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: ShieldCheck,
    number: "01",
    title: "Promise Ledger",
    text: "Track every customer commitment, its status and the evidence behind it. Never let an important promise disappear.",
    color: "blue",
  },
  {
    icon: ClockCounterClockwise,
    number: "02",
    title: "Don't Reopen",
    text: "Remember settled objections and previous decisions. Give every new account owner the context to move forward.",
    color: "purple",
  },
  {
    icon: FileText,
    number: "03",
    title: "Instant Brief",
    text: "Get a focused account briefing before every customer conversation. Know what happened and what comes next.",
    color: "cyan",
  },
  {
    icon: ChatCircleText,
    number: "04",
    title: "Ask with Sources",
    text: "Ask questions about account history and trace answers back to the original source of information.",
    color: "blue",
  },
  {
    icon: ArrowsLeftRight,
    number: "05",
    title: "Compare",
    text: "Understand what traditional CRM records miss by comparing account memory with existing summaries.",
    color: "purple",
  },
  {
    icon: Brain,
    number: "06",
    title: "Account Memory",
    text: "Keep every account's knowledge organized, separate and ready to recall whenever your team needs it.",
    color: "cyan",
  },
];

const stages = [
  {
    number: "01",
    icon: EnvelopeSimple,
    title: "Sources",
    detail: "Emails, Slack and calls",
  },
  {
    number: "02",
    icon: Database,
    title: "Ingest",
    detail: "Parse and organize",
  },
  {
    number: "03",
    icon: Brain,
    title: "Memory",
    detail: "One bank per account",
  },
  {
    number: "04",
    icon: Lightning,
    title: "Agent",
    detail: "Find promises and risks",
  },
  {
    number: "05",
    icon: Sparkle,
    title: "Surfaces",
    detail: "Briefs, answers and insights",
  },
];

function Landing() {
  return (
    <div className="landing">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="landing-nav">
        <div className="nav-inner">
          <Link to="/" className="brand">
            <span className="brand-icon">
              <span className="brand-symbol">W</span>
            </span>
            <span>waada<span className="brand-dot">.</span></span>
          </Link>

          <nav className="landing-links" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#integrations">Integrations</a>
          </nav>

          <Link to="/app" className="nav-cta">
            Open Dashboard <ArrowUpRight size={16} />
          </Link>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="hero-badge">
                <span className="live-dot" />
                AI-POWERED DEAL CONTINUITY
              </div>

              <h1>
                Never lose a <span className="gradient-text">deal</span> when
                a rep leaves.
              </h1>

              <p className="hero-description">
                Every promise. Every objection. Every important decision.
                Waada preserves your customer relationships and gives the
                next account owner the context they need to move forward.
              </p>

              <div className="hero-actions">
                <Link to="/app" className="button-primary">
                  Open Dashboard <ArrowRight size={18} weight="bold" />
                </Link>
                <a href="#how-it-works" className="button-secondary">
                  Explore Waada <ArrowUpRight size={17} />
                </a>
              </div>

              <div className="hero-trust">
                <span><CheckCircle size={16} /> Account-level memory</span>
                <span><CheckCircle size={16} /> Source-backed answers</span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="visual-orbit orbit-one" />
              <div className="visual-orbit orbit-two" />
              <div className="visual-glow" />

              <div className="visual-label visual-label-top">
                <span className="visual-label-icon"><Brain size={18} /></span>
                <span>
                  <strong>Account memory</strong>
                  <small>Preserving every detail</small>
                </span>
                <span className="status-indicator" />
              </div>

              <div className="handshake-scene">
                <div className="scene-ring ring-a" />
                <div className="scene-ring ring-b" />
                <div className="scene-core">
                  <img
                    src="https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=1000&q=85"
                    alt="Business professionals shaking hands in partnership"
                    className="handshake-image"
                  />
                  <div className="image-overlay" />
                  <div className="scene-caption">
                    <Sparkle size={20} />
                    <span>Trust continues</span>
                  </div>
                </div>
              </div>

              <div className="visual-label visual-label-bottom">
                <span className="success-icon"><CheckCircle size={19} weight="fill" /></span>
                <span>
                  <strong>Context preserved</strong>
                  <small>Ready for the next owner</small>
                </span>
              </div>

              <div className="floating-chip chip-left">
                <ShieldCheck size={17} /> Promises protected
              </div>
              <div className="floating-chip chip-right">
                <Lightning size={17} /> AI insights
              </div>
            </div>
          </div>

          <div className="hero-bottom">
            <span>BUILT FOR CONTINUOUS CUSTOMER RELATIONSHIPS</span>
            <div className="hero-bottom-line" />
            <span>YOUR ACCOUNT. YOUR CONTEXT. ALWAYS.</span>
          </div>
        </section>

        <section className="features-section" id="features">
          <div className="section-container">
            <div className="section-heading">
              <span className="section-eyebrow">
                <Sparkle size={15} /> THE WAADA ADVANTAGE
              </span>
              <h2>
                The context a new owner <span className="gradient-text">needs.</span>
              </h2>
              <p>
                More than customer records. A complete memory of the
                conversations, commitments and decisions that matter.
              </p>
            </div>

            <div className="features-grid">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.number}
                    className={`feature-card feature-${feature.color}`}
                  >
                    <div className="feature-top">
                      <div className="feature-icon"><Icon size={25} weight="duotone" /></div>
                      <span className="feature-number">{feature.number}</span>
                    </div>
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                    <div className="feature-arrow">
                      <ArrowUpRight size={19} />
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="process-section" id="how-it-works">
          <div className="section-container">
            <div className="section-heading">
              <span className="section-eyebrow">
                <Lightning size={15} /> SIMPLE. INTELLIGENT. CONNECTED.
              </span>
              <h2>
                From account history to a <span className="gradient-text">clear next step.</span>
              </h2>
              <p>
                Waada transforms scattered customer information into
                structured, actionable account intelligence.
              </p>
            </div>

            <div className="process-grid">
              {stages.map((stage, index) => {
                const Icon = stage.icon;
                return (
                  <div className="process-step" key={stage.number}>
                    <div className="process-icon">
                      <Icon size={27} weight="duotone" />
                    </div>
                    <span className="process-number">{stage.number}</span>
                    <h3>{stage.title}</h3>
                    <p>{stage.detail}</p>
                    {index !== stages.length - 1 && (
                      <ArrowRight className="process-arrow" size={19} />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="process-note">
              <Sparkle size={19} />
              <span>
                One connected flow. Every important customer detail stays
                within reach.
              </span>
            </div>
          </div>
        </section>

        <section className="integrations-section" id="integrations">
          <div className="section-container">
            <div className="integration-panel">
              <div className="integration-copy">
                <span className="section-eyebrow">
                  <PlugsConnected size={16} /> CONNECTED ECOSYSTEM
                </span>
                <h2>
                  Your customer knowledge, <span className="gradient-text">all together.</span>
                </h2>
                <p>
                  Bring together account information from emails, conversations,
                  call transcripts and CRM records. Waada helps transform
                  scattered history into useful account memory.
                </p>
                <Link to="/integrations" className="button-primary">
                  View Integrations <ArrowRight size={18} />
                </Link>
              </div>

              <div className="integration-visual">
                <div className="integration-orbit orbit-a" />
                <div className="integration-orbit orbit-b" />
                <div className="integration-center">
                  <span className="integration-logo">W</span>
                  <strong>WAADA</strong>
                  <small>ACCOUNT MEMORY</small>
                </div>
                <div className="integration-node node-one"><EnvelopeSimple size={23} /></div>
                <div className="integration-node node-two"><ChatCircleText size={23} /></div>
                <div className="integration-node node-three"><FileText size={23} /></div>
                <div className="integration-node node-four"><Database size={23} /></div>
                <div className="integration-node node-five"><Brain size={23} /></div>
              </div>

              <div className="integration-tags">
                <span>Email exports</span>
                <span>Slack exports</span>
                <span>Call transcripts</span>
                <span>CRM records</span>
                <span>MCP</span>
                <span>Hindsight</span>
                <span>Groq</span>
              </div>
              <p className="integration-disclaimer">
                Import exports today; direct connections are planned where not yet available.
              </p>
            </div>
          </div>
        </section>

        <section className="final-cta">
          <div className="cta-glow" />
          <div className="section-container cta-content">
            <span className="section-eyebrow">
              <UsersThree size={16} /> KEEP EVERY RELATIONSHIP MOVING
            </span>
            <h2>
              People may change.
              <br />
              <span className="gradient-text">Your context shouldn't.</span>
            </h2>
            <p>
              Give every new account owner the knowledge to continue
              where the last conversation ended.
            </p>
            <Link to="/app" className="button-primary">
              Get started with Waada <ArrowRight size={18} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="footer-inner">
          <Link to="/" className="brand">
            <span className="brand-icon"><span className="brand-symbol">W</span></span>
            <span>waada<span className="brand-dot">.</span></span>
          </Link>
          <p>Waada keeps the thread intact.</p>
          <span className="footer-copy">© 2026 WAADA. Built for continuity.</span>
        </div>
      </footer>
    </div>
  );
}