"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [serviceId, setServiceId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function signIn(event) {
    event.preventDefault();
    setError("");

    if (serviceId.trim().toUpperCase() !== "BB-0436" || password !== "4356") {
      setError("Those credentials do not match command records. Verify your issued credentials.");
      return;
    }

    try {
      window.sessionStorage.setItem("orbit-demo-user", "Anthony");
      router.push("/dashboard");
    } catch {
      setError("The access session could not be established. Enable browser session storage and retry.");
    }
  }

  return (
    <div className="auth-page">
      <header className="auth-header">
        <a className="brand auth-brand" href="/" aria-label="Orbit home">
          <span className="brand-mini-mark" aria-hidden="true" />
          <span>orbit</span>
        </a>
        <span className="demo-label"><i /> SECURE OPERATIONS ENVIRONMENT</span>
      </header>

      <main className="auth-layout">
        <section className="auth-story">
          <p className="auth-kicker">Welcome aboard, Commander.</p>
          <h1>Your money,<br /><span>in good orbit.</span></h1>
          <p className="auth-story-copy">Manage your military finances from one place. Sign in to review accounts, spending, and savings in the Orbit demo dashboard.</p>
        </section>

        <section className="auth-card" aria-labelledby="login-title">
          <p className="auth-kicker">Verified military personnel</p>
          <h2 id="login-title">Access Orbit</h2>
          <p className="auth-intro">Enter your issued credentials to establish command access.</p>

          <form autoComplete="off" className="auth-form" onSubmit={signIn}>
            <label htmlFor="service-id">Service ID</label>
            <input
              autoComplete="new-password"
              id="service-id"
              name="service-id"
              onChange={(event) => setServiceId(event.target.value)}
              placeholder="Enter Service ID"
              required
              value={serviceId}
            />

            <label htmlFor="password">Access code</label>
            <div className="password-field">
              <input
                autoComplete="new-password"
                id="password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter access code"
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)}>
                {showPassword ? "Conceal" : "Reveal"}
              </button>
            </div>

            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit">Establish access</button>
          </form>

          <p className="auth-switch">Awaiting clearance? <a href="/signup">Request access</a></p>
        </section>
      </main>
      <footer className="auth-footer"><a href="/">← Back to Orbit home</a></footer>
    </div>
  );
}
