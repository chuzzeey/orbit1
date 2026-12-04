"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatedCardStack, AppIcon } from "../dashboard-components";
import { useDashboard } from "../dashboard-context";
import { formatSentenceCase, maskAccountSuffix } from "../dashboard-data";
import { getSupabaseClient } from "../../../lib/supabase-client";
import AccountVerificationModal from "../account-verification-modal";
import ScrollReveal from "../../scroll-reveal";

export default function CardsPage() {
  const { cardLocked, setCardLocked, user, accountData } = useDashboard();
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [targetLocked, setTargetLocked] = useState(false);
  const [pinDigits, setPinDigits] = useState(["", "", "", ""]);
  const [pinError, setPinError] = useState("");
  const [pinBusy, setPinBusy] = useState(false);
  const pinInputRefs = useRef([]);
  const cardToggleRef = useRef(null);
  const cardDetailsTriggerRef = useRef(null);
  const pin = pinDigits.join("");

  useEffect(() => {
    if (!pinPromptOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    pinInputRefs.current[0]?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [pinPromptOpen]);

  function updatePinDigit(index, value) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setPinDigits((current) => current.map((currentDigit, currentIndex) => (
      currentIndex === index ? digit : currentDigit
    )));
    setPinError("");
    if (digit && index < pinInputRefs.current.length - 1) {
      pinInputRefs.current[index + 1]?.focus();
    }
  }

  function pastePin(event) {
    event.preventDefault();
    const pastedDigits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4);
    if (!pastedDigits) return;
    const nextDigits = ["", "", "", ""];
    [...pastedDigits].forEach((digit, digitIndex) => {
      nextDigits[digitIndex] = digit;
    });
    setPinDigits(nextDigits);
    setPinError("");
    pinInputRefs.current[Math.min(pastedDigits.length, 3)]?.focus();
  }

  function openPinPrompt() {
    setTargetLocked(!cardLocked);
    setPinDigits(["", "", "", ""]);
    setPinError("");
    setPinPromptOpen(true);
  }

  function closePinPrompt() {
    if (pinBusy) return;
    setPinPromptOpen(false);
    setPinDigits(["", "", "", ""]);
    setPinError("");
    window.requestAnimationFrame(() => cardToggleRef.current?.focus());
  }

  async function submitPin(event) {
    event.preventDefault();
    if (pinBusy) return;
    setPinBusy(true);
    setPinError("");

    try {
      const { data, error: sessionError } = await getSupabaseClient().auth.getSession();
      if (sessionError) throw new Error("Could not verify your sign-in. Please sign in again.");
      const accessToken = data.session?.access_token;
      if (!accessToken) throw new Error("Your session has expired. Please sign in again.");

      const response = await fetch("/api/card-control-pin", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pin }),
      });
      let result;
      try {
        result = await response.json();
      } catch {
        throw new Error("PIN verification returned an unreadable response.");
      }

      if (!response.ok) {
        setPinError(typeof result?.error === "string" ? result.error : "PIN verification failed.");
        if (result?.error === "Wrong PIN.") {
          setPinDigits(["", "", "", ""]);
          window.setTimeout(() => pinInputRefs.current[0]?.focus(), 0);
        }
        return;
      }
      if (result?.verified !== true) throw new Error("PIN verification could not be completed.");

      setCardLocked(targetLocked);
      setPinPromptOpen(false);
      setPinDigits(["", "", "", ""]);
    } catch (error) {
      setPinError(error instanceof Error ? error.message : "PIN verification is unavailable.");
    } finally {
      setPinBusy(false);
    }
  }

  return (
    <div className="banking-page cards-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">Cards</p>
          <h1>Your card</h1>
          <p>Card design and controls available in this concept.</p>
        </div>
      </header>

      <div className="cards-page-grid">
        <section className="overview-card-gallery cards-page-preview" aria-label="Animated Orbit card styles" data-reveal="scale">
          <div className="overview-card-gallery-heading">
            <div><p className="banking-eyebrow">Card explorer</p><b>Discover your card style</b></div>
            <span>4 styles</span>
          </div>
          <AnimatedCardStack className="cards-page-card-stack" locked={cardLocked} user={user} />
          <p className="cards-page-caption">Fictional card designs · no card has been issued</p>
          <button
            aria-haspopup="dialog"
            className="banking-submit-button card-details-trigger"
            onClick={() => setVerificationModalOpen(true)}
            ref={cardDetailsTriggerRef}
            type="button"
          >
            Show card details
          </button>
        </section>

        <section className="banking-panel card-controls-panel" data-reveal="right">
          <p className="banking-eyebrow">Card controls</p>
          <h2>Manage card display</h2>
          <p>Enter your profile PIN to lock or unlock this card illustration. No real payment card is controlled.</p>
          <div className="card-control-row">
            <span className="card-control-icon"><AppIcon name={cardLocked ? "lock" : "unlock"} size={18} /></span>
            <span><b>Card lock</b><small>{cardLocked ? "Display is locked" : "Display is unlocked"}</small></span>
            <button
              aria-expanded={pinPromptOpen}
              aria-haspopup="dialog"
              aria-pressed={cardLocked}
              className={cardLocked ? "card-toggle active" : "card-toggle"}
              onClick={openPinPrompt}
              ref={cardToggleRef}
              type="button"
            >
              <span />
              <span className="visually-hidden">{cardLocked ? "Unlock card display" : "Lock card display"}</span>
            </button>
          </div>
        </section>
      </div>
      {pinPromptOpen && (
        <div
          className="card-pin-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) closePinPrompt();
          }}
        >
          <section
            aria-describedby={`card-pin-description${pinError ? " card-pin-error" : ""}`}
            aria-labelledby="card-pin-title"
            aria-modal="true"
            className="card-pin-dialog"
            onKeyDown={(event) => {
              if (event.key === "Escape") closePinPrompt();
              if (event.key === "Tab") {
                const focusable = event.currentTarget.querySelectorAll("button:not(:disabled), input:not(:disabled)");
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                  event.preventDefault();
                  last?.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                  event.preventDefault();
                  first?.focus();
                }
              }
            }}
            role="dialog"
          >
            <button aria-label="Close PIN prompt" className="card-pin-close" disabled={pinBusy} onClick={closePinPrompt} type="button">×</button>
            <span className="card-pin-icon"><AppIcon name={targetLocked ? "lock" : "unlock"} size={19} /></span>
            <p className="banking-eyebrow">Card security</p>
            <h2 id="card-pin-title">{targetLocked ? "Lock card display" : "Unlock card display"}</h2>
            <p className="card-pin-description" id="card-pin-description">Enter the four-digit profile PIN to {targetLocked ? "lock" : "unlock"} the card display.</p>
            <form onSubmit={submitPin}>
              <label id="card-control-pin-label" htmlFor="card-control-pin-0">Card PIN</label>
              <div aria-labelledby="card-control-pin-label" className="card-pin-inputs" role="group">
                {pinDigits.map((digit, index) => (
                  <input
                    aria-label={`PIN digit ${index + 1} of 4`}
                    autoComplete="off"
                    disabled={pinBusy}
                    id={`card-control-pin-${index}`}
                    inputMode="numeric"
                    key={index}
                    maxLength={1}
                    onChange={(event) => updatePinDigit(index, event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Backspace" && !digit && index > 0) {
                        pinInputRefs.current[index - 1]?.focus();
                      } else if (event.key === "ArrowLeft" && index > 0) {
                        event.preventDefault();
                        pinInputRefs.current[index - 1]?.focus();
                      } else if (event.key === "ArrowRight" && index < 3) {
                        event.preventDefault();
                        pinInputRefs.current[index + 1]?.focus();
                      }
                    }}
                    onPaste={pastePin}
                    pattern="[0-9]"
                    ref={(element) => {
                      pinInputRefs.current[index] = element;
                    }}
                    required
                    type="password"
                    value={digit}
                  />
                ))}
              </div>
              {pinError && <p className="card-pin-error" id="card-pin-error" role="alert">{pinError}</p>}
              <button className="banking-submit-button" disabled={pinBusy || pin.length !== 4} type="submit">
                {pinBusy ? "Verifying…" : targetLocked ? "Confirm lock" : "Confirm unlock"}
              </button>
            </form>
            <button className="card-pin-cancel" disabled={pinBusy} onClick={closePinPrompt} type="button">Cancel</button>
          </section>
        </div>
      )}
      {verificationModalOpen && (
        <AccountVerificationModal
          onClose={() => setVerificationModalOpen(false)}
          triggerRef={cardDetailsTriggerRef}
        />
      )}
      <section className="banking-panel card-details-panel" data-reveal="up">
        <div className="banking-panel-heading">
          <div><p className="banking-eyebrow">Account cards</p><h2>Linked cards</h2></div>
        </div>
        {accountData.cards.length ? (
          <dl>
            {accountData.cards.map((card, index) => {
              const linkedAccount = accountData.accounts.find((account) => account.recordId === card.account_id);
              return (
                <div data-reveal="left" data-reveal-delay={String(index + 1)} key={card.id}>
                  <dt>{formatSentenceCase(card.card_name)}</dt>
                  <dd>{formatSentenceCase(card.network)} · •••• {card.card_suffix} · {linkedAccount?.name || "Account"} · {formatSentenceCase(card.status)}</dd>
                </div>
              );
            })}
          </dl>
        ) : <p>No cards are currently linked to your accounts.</p>}
      </section>
      <ScrollReveal />
    </div>
  );
}
