"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { maskAccountSuffix } from "../dashboard/dashboard-data";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("anthony");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function signIn(event) {
    event.preventDefault();
    setError("");

    if (username.trim().toLowerCase() !== "anthony" || password !== "ant") {
      setError("Those credentials don’t match. Use the credentials shown above the form.");
      return;
    }

    try {
      window.sessionStorage.setItem("orbit-demo-user", "Anthony");
      router.push("/dashboard");
    } catch {
      setError("Your browser blocked the temporary session. Enable session storage and try again.");
    }
  }

  return (
    <div className="auth-page">
      <header className="auth-header">
        <a className="brand auth-brand" href="/" aria-label="Orbit home">
          <span className="brand-mini-mark" aria-hidden="true" />
          <span>orbit</span>
        </a>
        <span className="demo-label"><i /> SECURE ENVIRONMENT</span>
      </header>

      <main className="auth-layout">
        <section className="auth-story">
          <p className="eyebrow"><span className="eyebrow-dot" /> Banking that moves with you</p>
          <h1>Your money,<br /><span>in good orbit.</span></h1>
          <p className="auth-story-copy">A private, personal view of your everyday money. Sign in to explore your Orbit dashboard.</p>
          <div className="auth-visual-card">
            <div className="auth-visual-top"><span>EVERYDAY ACCOUNT</span><span className="auth-visual-dots">•••</span></div>
            <strong>$2,840<span>.65</span></strong>
            <div className="auth-visual-footer"><span>AVAILABLE BALANCE</span><span>{maskAccountSuffix("2048")}</span></div>
            <div className="auth-visual-orbit orbit-a" />
            <div className="auth-visual-orbit orbit-b" />
          </div>
          <p className="auth-story-note">Fictional account and activity for interface presentation.</p>
        </section>

        <section className="auth-card" aria-labelledby="login-title">
          <p className="auth-kicker">Welcome back</p>
          <h2 id="login-title">Sign in to Orbit</h2>
          <p className="auth-intro">Use the access credentials to continue.</p>

          <div className="demo-credentials">
            <span>ACCESS CREDENTIALS</span>
            <p><b>Username</b> anthony <span className="credential-divider">·</span> <b>Password</b> ant</p>
          </div>

          <form className="auth-form" onSubmit={signIn}>
            <label htmlFor="username">Username</label>
            <input
              autoComplete="username"
              id="username"
              name="username"
              onChange={(event) => setUsername(event.target.value)}
              required
              value={username}
            />

            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input
                autoComplete="current-password"
                id="password"
                name="password"
                onChange={(event) => setPassword(event.target.value)}
                required
                type={showPassword ? "text" : "password"}
                value={password}
              />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)}>
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {error && <p className="auth-error" role="alert">{error}</p>}
            <button className="auth-submit" type="submit">Continue</button>
          </form>

          <p className="auth-switch">New to Orbit? <a href="/signup">Create a profile</a></p>
          <p className="auth-security-note">Never enter real banking credentials here.</p>
        </section>
      </main>
      <footer className="auth-footer"><a href="/">← Back to Orbit home</a><span>Not a bank · No real accounts or money movement</span></footer>
    </div>
  );
}
