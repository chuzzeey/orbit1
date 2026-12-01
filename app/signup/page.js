"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("Anthony");
  const [error, setError] = useState("");

  function createDemoProfile(event) {
    event.preventDefault();
    const displayName = name.trim();
    if (!displayName) {
      setError("Enter a display name to personalize your demo.");
      return;
    }

    try {
      window.sessionStorage.setItem("orbit-demo-user", displayName);
      router.push("/dashboard");
    } catch {
      setError("Your browser blocked this temporary demo session. Enable session storage and try again.");
    }
  }

  return (
    <div className="auth-page">
      <header className="auth-header">
        <a className="brand auth-brand" href="/" aria-label="Orbit home">
          <span className="brand-mini-mark" aria-hidden="true" />
          <span>orbit</span>
        </a>
        <span className="demo-label"><i /> DEMO ENVIRONMENT</span>
      </header>

      <main className="auth-layout signup-layout">
        <section className="auth-story">
          <p className="eyebrow"><span className="eyebrow-dot" /> A fresh start, made simple</p>
          <h1>Make room<br /><span>for what’s next.</span></h1>
          <p className="auth-story-copy">Create a local demo profile to explore the Orbit dashboard and sample banking tools.</p>
          <div className="signup-benefits">
            <p><span>01</span> Explore an everyday account overview</p>
            <p><span>02</span> Browse fictional activity and spending</p>
            <p><span>03</span> Try simulated actions with sample money</p>
          </div>
          <p className="auth-story-note">No email, phone number, identity details, or real account information needed.</p>
        </section>

        <section className="auth-card" aria-labelledby="signup-title">
          <p className="auth-kicker">Create your demo</p>
          <h2 id="signup-title">Welcome to Orbit</h2>
          <p className="auth-intro">Choose the name you’d like to see on your sample dashboard.</p>

          <form className="auth-form" onSubmit={createDemoProfile}>
            <label htmlFor="display-name">Display name</label>
            <input
              autoComplete="off"
              id="display-name"
              maxLength={32}
              name="display-name"
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit">Create demo profile</button>
          </form>

          <p className="auth-security-note">This creates a temporary session in this browser tab—not a bank account.</p>
          <p className="auth-switch">Already have demo access? <a href="/login">Sign in</a></p>
        </section>
      </main>
      <footer className="auth-footer"><a href="/">← Back to Orbit home</a><span>Not a bank · No real accounts or money movement</span></footer>
    </div>
  );
}
