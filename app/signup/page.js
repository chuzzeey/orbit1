import Link from "next/link";

export default function SignupPage() {
  return (
    <div className="auth-page open-account-page">
      <header className="auth-header">
        <Link className="brand auth-brand" href="/" aria-label="Orbit home">
          <span className="brand-mini-mark" aria-hidden="true" />
          <span>orbit</span>
        </Link>
        <span className="demo-label"><i /> SERVICE ACCESS PORTAL</span>
      </header>

      <main className="auth-layout open-account-layout">
        <section className="auth-story open-account-story">
          <p className="eyebrow"><span className="eyebrow-dot" /> Your finances, in formation</p>
          <h1>Your money,<br /><span>in good orbit.</span></h1>
          <p className="auth-story-copy">
            Secure access is available to personnel with an administrator-provisioned Service ID.
          </p>
        </section>

        <section className="auth-card open-account-card" aria-labelledby="signup-title">
          <p className="auth-kicker">Provisioned access</p>
          <h2 id="signup-title">Request access</h2>
          <p className="auth-intro">
            Contact your administrator to provision your Service ID. Once approved, sign in with your Service ID and access code.
          </p>
          <Link className="auth-submit open-account-submit" href="/login">
            Return to sign in
          </Link>
        </section>
      </main>

      <footer className="auth-footer">
        <Link href="/">← Back to Orbit home</Link>
        <a href="mailto:identity@orbitbank.com">identity@orbitbank.com</a>
      </footer>
    </div>
  );
}
