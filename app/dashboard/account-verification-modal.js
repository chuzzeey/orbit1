"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ShieldCheck, X } from "lucide-react";

export default function AccountVerificationModal({ onClose, triggerRef }) {
  const [lostPhoneAccessOpen, setLostPhoneAccessOpen] = useState(false);
  const [otpDigits, setOtpDigits] = useState(Array(6).fill(""));
  const [verificationStatus, setVerificationStatus] = useState("idle");
  const verificationTimer = useRef(null);
  const modalCloseRef = useRef(null);
  const otpInputRefs = useRef([]);

  useEffect(() => {
    modalCloseRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.documentElement.classList.add("account-modal-open");
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.classList.remove("account-modal-open");
      document.body.style.overflow = previousOverflow;
      if (verificationTimer.current) window.clearTimeout(verificationTimer.current);
    };
  }, []);

  function closeModal() {
    if (verificationTimer.current) window.clearTimeout(verificationTimer.current);
    onClose();
    window.requestAnimationFrame(() => triggerRef?.current?.focus());
  }

  function updateOtpDigit(index, value) {
    if (verificationStatus !== "idle") return;
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtpDigits((current) => {
      const next = [...current];
      next[index] = digit;
      return next;
    });

    if (digit && index < 5) otpInputRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyDown(index, event) {
    if (verificationStatus !== "idle") return;
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(event) {
    if (verificationStatus !== "idle") return;
    event.preventDefault();
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;

    setOtpDigits(Array.from({ length: 6 }, (_, index) => digits[index] || ""));
    otpInputRefs.current[Math.min(digits.length, 6) - 1]?.focus();
  }

  function verifyOtp(event) {
    event.preventDefault();
    if (verificationStatus === "error") {
      setOtpDigits(Array(6).fill(""));
      setVerificationStatus("idle");
      window.setTimeout(() => otpInputRefs.current[0]?.focus(), 0);
      return;
    }

    setVerificationStatus("verifying");
    verificationTimer.current = window.setTimeout(() => {
      setVerificationStatus("error");
      verificationTimer.current = window.setTimeout(closeModal, 3000);
    }, 1500);
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="account-otp-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <section
        aria-describedby="account-otp-description"
        aria-labelledby="account-otp-title"
        aria-modal="true"
        className="account-otp-modal"
        onKeyDown={(event) => {
          if (event.key === "Escape") closeModal();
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
        <button aria-label="Close verification dialog" className="account-otp-close" onClick={closeModal} ref={modalCloseRef} type="button">
          <X aria-hidden="true" size={17} />
        </button>
        <span className="account-otp-icon"><ShieldCheck aria-hidden="true" size={21} /></span>
        <p className="banking-eyebrow">Military account security</p>
        <h2 id="account-otp-title">Restricted Account Information</h2>
        <p className="account-otp-description" id="account-otp-description">
          This account information is protected by military financial security protocols. Identity verification is required before the full account number can be accessed.
        </p>
        <p className="account-otp-verification-label">Verification required</p>
        <p className="account-otp-verification-copy">Enter the six digit security code for your registered mobile number.</p>
        <div aria-label="Six-digit one-time code" className="account-otp-inputs">
          {Array.from({ length: 6 }, (_, index) => (
            <input
              aria-label={`One-time code digit ${index + 1}`}
              autoComplete={index === 0 ? "one-time-code" : "off"}
              disabled={verificationStatus !== "idle"}
              inputMode="numeric"
              key={index}
              maxLength={1}
              onChange={(event) => updateOtpDigit(index, event.target.value)}
              onKeyDown={(event) => handleOtpKeyDown(index, event)}
              onPaste={handleOtpPaste}
              ref={(input) => {
                otpInputRefs.current[index] = input;
              }}
              type="text"
              value={otpDigits[index]}
            />
          ))}
        </div>
        <div className="account-otp-destination">
          <span>Registered phone number</span>
          <b>+1 (***) ***-0148</b>
          <button
            aria-controls="account-otp-access-help"
            aria-expanded={lostPhoneAccessOpen}
            className="account-otp-help-link"
            onClick={() => setLostPhoneAccessOpen((open) => !open)}
            type="button"
          >
            Lost access to this number?
          </button>
        </div>
        {lostPhoneAccessOpen && (
          <div className="account-otp-access-help" id="account-otp-access-help" role="note">
            <strong>In-person verification required</strong>
            <p>
              To update your registered number or credentials, visit the authorized head office at your assigned camp in person. Staff will verify your identity before making changes. For your security, these updates cannot be completed online or by phone.
            </p>
          </div>
        )}
        {verificationStatus === "error" && (
          <div className="account-otp-error" role="alert" aria-live="assertive">
            <strong>Verification couldn’t be completed</strong>
            <p>We couldn’t complete your verification at this time. Please try again shortly.</p>
          </div>
        )}
        <button
          className="banking-submit-button account-otp-submit"
          disabled={verificationStatus === "verifying" || (verificationStatus === "idle" && otpDigits.some((digit) => digit === ""))}
          onClick={verifyOtp}
          type="button"
        >
          {verificationStatus === "verifying" ? (
            <><span className="account-otp-spinner" aria-hidden="true" />Verifying…</>
          ) : verificationStatus === "error" ? (
            "Try Again"
          ) : (
            "Verify & Reveal Account"
          )}
        </button>
        <div className="account-otp-resend">
          <span>Didn’t receive a code?</span>
          <button disabled type="button">Resend code</button>
        </div>
      </section>
    </div>,
    document.body
  );
}
