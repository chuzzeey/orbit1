"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const previewOptions = [
  {
    id: "everyday",
    title: "Daily operations",
    description: "Track daily transactions and keep spending in formation.",
    label: "Daily deployment",
  },
  {
    id: "savings",
    title: "Build your reserves",
    description: "Track your reserves and keep savings objectives on target.",
    label: "Reserve objectives",
  },
  {
    id: "complete",
    title: "Full operational picture",
    description: "See checking, reserves, and financial movement from one command center.",
    label: "Full command view",
  },
];

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [preview, setPreview] = useState("complete");
  const [error, setError] = useState("");
  const selectedPreview = previewOptions.find((option) => option.id === preview);

  function createDemoProfile(event) {
    event.preventDefault();
    setError("");

    const displayName = name.trim().replace(/\s+/g, " ");
    if (!displayName) {
      setError("Enter your name and surname.");
      return;
    }
    if (displayName.split(" ").length < 2) {
      setError("Enter both your name and surname.");
      return;
    }

    try {
      window.sessionStorage.setItem("orbit-demo-user", displayName);
      window.sessionStorage.setItem("orbit-demo-focus", preview);
      router.push("/dashboard");
    } catch {
      setError("Your browser blocked the temporary session. Enable session storage and try again.");
    }
  }

  return (
    <div className="auth-page open-account-page">
      <header className="auth-header">
        <a className="brand auth-brand" href="/" aria-label="Orbit home">
          <span className="brand-mini-mark" aria-hidden="true" />
          <span>orbit</span>
        </a>
        <span className="demo-label"><i /> FICTIONAL BANKING CONCEPT</span>
      </header>

      <main className="auth-layout open-account-layout">
        <section className="auth-story open-account-story">
          <p className="eyebrow"><span className="eyebrow-dot" /> Your finances, in formation</p>
          <h1>Your money,<br /><span>in good orbit.</span></h1>
          <p className="auth-story-copy">
            Establish your mission parameters, verify your clearance, and assume command of a unified operational view.
          </p>

          <div className="open-account-steps" aria-label="What happens next">
            <p><span>01</span> Select your financial objective</p>
            <p><span>02</span> Set your display name</p>
            <p><span>03</span> Add your email address</p>
          </div>
        </section>

        <section className="auth-card open-account-card" aria-labelledby="signup-title">
          <div className="open-account-progress" aria-label={`Step ${step} of 3`}>
            <span className={step === 1 ? "is-current" : "is-complete"}>
              <i>{step > 1 ? "✓" : "1"}</i> Set mission focus
            </span>
            <span className={step === 2 ? "is-current" : step > 2 ? "is-complete" : ""}>
              <i>{step > 2 ? "✓" : "2"}</i> Service profile
            </span>
            <span className={step === 3 ? "is-current" : ""}>
              <i>3</i> Contact details
            </span>
          </div>

          {step === 1 ? (
            <>
              <p className="auth-kicker">Operations briefing</p>
              <h2 id="signup-title">Set your financial objective.</h2>
              <p className="auth-intro">Choose your primary mission focus. Your full command dashboard remains available to explore.</p>

              <fieldset className="open-account-options">
                <legend className="open-account-legend">Select your mission focus</legend>
                {previewOptions.map((option) => (
                  <label
                    className={`open-account-option${preview === option.id ? " is-selected" : ""}`}
                    key={option.id}
                  >
                    <input
                      checked={preview === option.id}
                      name="preview"
                      onChange={() => setPreview(option.id)}
                      type="radio"
                      value={option.id}
                    />
                    <span className="open-account-radio" aria-hidden="true" />
                    <span className="open-account-option-copy">
                      <strong>{option.title}</strong>
                      <small>{option.description}</small>
                    </span>
                    {preview === option.id && <span className="open-account-option-tag">{option.label}</span>}
                  </label>
                ))}
              </fieldset>

              <p className="open-account-inline-note">
                This briefing is for the demo only. No account is opened and no financial product is issued.
              </p>
              <button className="auth-submit open-account-submit" onClick={() => setStep(2)} type="button">
                Proceed to service profile <span aria-hidden="true">→</span>
              </button>
              <p className="auth-switch">Already have clearance? <a href="/login">Sign in</a></p>
            </>
          ) : step === 2 ? (
            <>
              <p className="auth-kicker">Almost there</p>
              <h2 id="signup-title">Make it feel like yours.</h2>
              <p className="auth-intro">Choose the name you would like to use on your dashboard.</p>

              <div className="open-account-selection">
                <span>YOUR PREVIEW</span>
                <strong>{selectedPreview?.title}</strong>
                <button className="open-account-edit" onClick={() => setStep(1)} type="button">
                  Change
                </button>
              </div>

              <form className="auth-form open-account-form" onSubmit={(event) => {
                event.preventDefault();
                setError("");
                const fullName = name.trim().replace(/\s+/g, " ");
                if (!fullName) {
                  setError("Enter your name and surname.");
                  return;
                }
                if (fullName.split(" ").length < 2) {
                  setError("Enter both your name and surname.");
                  return;
                }
                setStep(3);
              }}>
                <label htmlFor="display-name">Enter your name and surname</label>
                <input
                  autoComplete="off"
                  autoFocus
                  id="display-name"
                  maxLength={32}
                  name="display-name"
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Name on your ID"
                  required
                  value={name}
                />
                {error && <p className="auth-error" role="alert">{error}</p>}
                <button className="auth-submit open-account-submit" type="submit">
                  Continue
                </button>
              </form>

              <button className="open-account-back" onClick={() => setStep(1)} type="button">
                ← Back to preview choices
              </button>
            </>
          ) : (
            <>
              <p className="auth-kicker">Contact details</p>
              <h2 id="signup-title">Complete your service profile.</h2>
              <p className="auth-intro">Add an email address to continue. This demo does not create an account or store your email.</p>

              <form className="auth-form open-account-form" onSubmit={createDemoProfile}>
                <label htmlFor="email-address">Email address</label>
                <input
                  autoComplete="off"
                  autoFocus
                  id="email-address"
                  name="email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your email address"
                  required
                  type="email"
                  value={email}
                />

                {error && <p className="auth-error" role="alert">{error}</p>}
                <button className="auth-submit open-account-submit" type="submit">
                  Create demo profile
                </button>
              </form>

              <button className="open-account-back" onClick={() => setStep(2)} type="button">
                ← Back to profile
              </button>
            </>
          )}
        </section>
      </main>

      <footer className="auth-footer">
        <a href="/">← Back to Orbit home</a>
      </footer>
    </div>
  );
}
