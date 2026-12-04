"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Copy, CreditCardReader, Eye, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AppIcon, MoneyAmount, TransactionRow } from "../../dashboard-components";
import { useDashboard } from "../../dashboard-context";
import { accountHolderName, accounts, demoRoutingNumber, maskAccountSuffix, savingsBalanceCents } from "../../dashboard-data";

function CopyableDetailRow({ label, value, field, copiedField, onCopy }) {
  const isCopied = copiedField === field;

  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span>{value}</span>
        <button
          aria-label={isCopied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
          className={`account-detail-copy${isCopied ? " is-copied" : ""}`}
          onClick={() => onCopy(field, value)}
          title={isCopied ? "Copied" : `Copy ${label.toLowerCase()}`}
          type="button"
        >
          <span className="account-detail-copy-icon" key={isCopied ? "copied" : "copy"}>
            {isCopied ? <Check aria-hidden="true" size={14} /> : <Copy aria-hidden="true" size={14} />}
          </span>
          <span aria-live="polite" className="account-detail-copy-label">{isCopied ? "Copied" : ""}</span>
        </button>
      </dd>
    </div>
  );
}

export default function AccountDetailPage() {
  const { accountId } = useParams();
  const { balanceCents, transactions } = useDashboard();
  const [copiedField, setCopiedField] = useState("");
  const [copyError, setCopyError] = useState("");
  const [accountNumberModalOpen, setAccountNumberModalOpen] = useState(false);
  const [lostPhoneAccessOpen, setLostPhoneAccessOpen] = useState(false);
  const [otpDigits, setOtpDigits] = useState(Array(6).fill(""));
  const [otpError, setOtpError] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("idle");
  const copyTimer = useRef(null);
  const verificationTimer = useRef(null);
  const accountNumberTriggerRef = useRef(null);
  const accountNumberModalCloseRef = useRef(null);
  const otpInputRefs = useRef([]);
  const account = accounts.find((item) => item.id === accountId);

  useEffect(() => () => {
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    if (verificationTimer.current) window.clearTimeout(verificationTimer.current);
  }, []);

  useEffect(() => {
    if (accountNumberModalOpen) accountNumberModalCloseRef.current?.focus();
  }, [accountNumberModalOpen]);

  useEffect(() => {
    if (!accountNumberModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.documentElement.classList.add("account-modal-open");
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.classList.remove("account-modal-open");
      document.body.style.overflow = previousOverflow;
    };
  }, [accountNumberModalOpen]);

  if (!account) {
    return (
      <div className="banking-page account-not-found">
        <h1>Account not found</h1>
        <p>Choose an account from your overview.</p>
        <Link href="/dashboard/accounts">Back to accounts</Link>
      </div>
    );
  }

  const isChecking = account.id === "checking";
  const accountTransactions = isChecking
    ? transactions
    : transactions.filter((transaction) => transaction.category === "Transfer" && transaction.detail.toLowerCase().includes("from savings"));
  const currentBalanceCents = isChecking ? balanceCents : savingsBalanceCents;

  async function copyAccountDetail(field, value) {
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    setCopiedField("");
    setCopyError("");

    if (!navigator.clipboard?.writeText) {
      setCopyError("Clipboard copy is unavailable in this browser.");
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      copyTimer.current = window.setTimeout(() => setCopiedField(""), 1600);
    } catch {
      setCopyError("Couldn't copy this detail. Check clipboard permissions and try again.");
    }
  }

  function openAccountNumberModal() {
    setAccountNumberModalOpen(true);
  }

  function closeAccountNumberModal() {
    if (verificationTimer.current) window.clearTimeout(verificationTimer.current);
    setAccountNumberModalOpen(false);
    setOtpDigits(Array(6).fill(""));
    setOtpError("");
    setVerificationStatus("idle");
    setLostPhoneAccessOpen(false);
    accountNumberTriggerRef.current?.focus();
  }

  function updateOtpDigit(index, value) {
    if (verificationStatus !== "idle") return;
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtpDigits((current) => {
      const next = [...current];
      next[index] = digit;
      return next;
    });
    setOtpError("");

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
    setOtpError("");
    otpInputRefs.current[Math.min(digits.length, 6) - 1]?.focus();
  }

  function verifyOtp(event) {
    event.preventDefault();
    if (verificationStatus === "error") {
      setOtpDigits(Array(6).fill(""));
      setOtpError("");
      setVerificationStatus("idle");
      window.setTimeout(() => otpInputRefs.current[0]?.focus(), 0);
      return;
    }

    setOtpError("");
    setVerificationStatus("verifying");
    verificationTimer.current = window.setTimeout(() => {
      setVerificationStatus("error");
      verificationTimer.current = window.setTimeout(() => {
        closeAccountNumberModal();
      }, 3000);
    }, 1500);
  }

  return (
    <div className="banking-page account-detail-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow"><Link href="/dashboard/accounts">ACCOUNTS</Link> / {account.type.toUpperCase()}</p>
          <h1>{account.name}</h1>
          <p>{account.type} account · {account.currency}</p>
        </div>
        {isChecking && <Link className="banking-primary-link" href="/dashboard/transfer"><AppIcon name="transfer" />Move money</Link>}
      </header>

      <section className={`account-detail-balance ${isChecking ? "checking-detail" : "savings-detail"}`}>
        <div>
          <span>AVAILABLE BALANCE</span>
          <strong><MoneyAmount amountCents={currentBalanceCents} /></strong>
          <small>Account number {maskAccountSuffix(account.suffix)}</small>
        </div>
        <span className="account-detail-type">{isChecking ? <AppIcon name="card" size={19} /> : <CreditCardReader aria-hidden="true" size={19} strokeWidth={1.7} />}{account.type}</span>
      </section>

      <div className="account-detail-columns">
        <section className="banking-panel account-detail-activity">
          <div className="banking-panel-heading">
            <div><p className="banking-eyebrow">ACCOUNT ACTIVITY</p><h2>{isChecking ? "Recent transactions" : "Related activity"}</h2></div>
            <Link href="/dashboard/transactions">Full history <AppIcon name="chevron" size={14} /></Link>
          </div>
          {accountTransactions.length ? (
            <div className="banking-transaction-list">
              {accountTransactions.slice(0, 6).map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />)}
            </div>
          ) : (
            <div className="account-detail-empty">
              <span><AppIcon name="activity" size={18} /></span>
              <p>No related activity is recorded for this account.</p>
            </div>
          )}
        </section>

        <section className="banking-panel account-detail-information">
          <div className="banking-panel-heading"><div><p className="banking-eyebrow">ACCOUNT INFORMATION</p><h2>Details</h2></div></div>
          <dl>
            <CopyableDetailRow copiedField={copiedField} field="account-holder" label="Account holder" onCopy={copyAccountDetail} value={accountHolderName} />
            <CopyableDetailRow copiedField={copiedField} field="bank-name" label="Bank name" onCopy={copyAccountDetail} value="Orbit Armed Forces Bank" />
            <div>
              <dt>Account number</dt>
              <dd>
                <button
                  aria-haspopup="dialog"
                  aria-label="Verify to view account number"
                  className="account-number-reveal-trigger"
                  onClick={openAccountNumberModal}
                  ref={accountNumberTriggerRef}
                  type="button"
                >
                  <span>{maskAccountSuffix(account.suffix)}</span>
                  <Eye aria-hidden="true" size={14} />
                </button>
              </dd>
            </div>
            <CopyableDetailRow copiedField={copiedField} field="pay-source" label="Military pay source" onCopy={copyAccountDetail} value="Defense Finance and Accounting Service (DFAS)" />
            <CopyableDetailRow copiedField={copiedField} field="account-type" label="Account type" onCopy={copyAccountDetail} value={account.type} />
            <div>
              <dt>Rank</dt>
              <dd className="account-rank-value">
                <span>Sergeant <small>E-5</small></span>
                <svg aria-label="Marine Corps Sergeant insignia with three chevrons and crossed rifles" className="account-rank-insignia" role="img" viewBox="0 0 42 34">
                  <path d="M5 4 21 10 37 4M5 10 21 16 37 10M5 16 21 22 37 16M12 30 30 25M12 25 30 30" />
                </svg>
              </dd>
            </div>
            <CopyableDetailRow copiedField={copiedField} field="routing-number" label="Routing number" onCopy={copyAccountDetail} value={demoRoutingNumber} />
            <div><dt>Currency</dt><dd>United States dollar (USD)</dd></div>
            <div><dt>Available balance</dt><dd><MoneyAmount amountCents={currentBalanceCents} /></dd></div>
            <div><dt>Account status</dt><dd>Active</dd></div>
          </dl>
          {copyError && <p className="account-detail-copy-error" role="alert">{copyError}</p>}
        </section>
      </div>
      {accountNumberModalOpen && typeof document !== "undefined" && createPortal(
        <div
          className="account-otp-backdrop"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeAccountNumberModal();
          }}
        >
          <section
            aria-describedby="account-otp-description"
            aria-labelledby="account-otp-title"
            aria-modal="true"
            className="account-otp-modal"
            onKeyDown={(event) => {
              if (event.key === "Escape") closeAccountNumberModal();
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
            <button aria-label="Close verification dialog" className="account-otp-close" onClick={closeAccountNumberModal} ref={accountNumberModalCloseRef} type="button">
              <X aria-hidden="true" size={17} />
            </button>
            <span className="account-otp-icon"><ShieldCheck aria-hidden="true" size={21} /></span>
            <p className="banking-eyebrow">MILITARY ACCOUNT SECURITY</p>
            <h2 id="account-otp-title">Restricted Account Information</h2>
            <p className="account-otp-description" id="account-otp-description">
              This account information is protected by military financial security protocols. Identity verification is required before the full account number can be accessed.
            </p>
            <p className="account-otp-verification-label">VERIFICATION REQUIRED</p>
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
              <span>REGISTERED PHONE NUMBER</span>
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
      )}
    </div>
  );
}
