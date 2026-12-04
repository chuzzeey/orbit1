"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppIcon, MoneyAmount } from "../dashboard-components";
import { useDashboard } from "../dashboard-context";
import { formatMinorUnits, maskAccountSuffix, parseAmountToMinorUnits } from "../dashboard-data";
import AccountVerificationModal from "../account-verification-modal";
import ScrollReveal from "../../scroll-reveal";

const paymentTypes = [
  { value: "Transfer", label: "Send money", icon: "send" },
  { value: "Bills", label: "Pay a bill", icon: "bill" },
  { value: "Travel", label: "Book travel", icon: "travel" },
];

const recipientLabels = {
  Transfer: "Recipient name",
  Bills: "Biller name",
  Travel: "Travel provider",
};

const recipientPlaceholders = {
  Transfer: "Who are you sending to?",
  Bills: "e.g. City Power Electric",
  Travel: "e.g. Skyward Air",
};

const paymentNouns = {
  Transfer: "transfer",
  Bills: "bill payment",
  Travel: "travel booking",
};

export default function TransferPage() {
  const router = useRouter();
  const { balanceCents, accountData, recordDemoPayment } = useDashboard();
  const submissionLock = useRef(false);
  const reviewTriggerRef = useRef(null);
  const [category, setCategory] = useState("Transfer");
  const [payee, setPayee] = useState("");
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);

  function selectPaymentType(nextCategory) {
    if (category === nextCategory) return;
    setCategory(nextCategory);
    setPayee("");
    setAmount("");
    setMemo("");
    setError("");
  }

  function reviewPayment(event) {
    event.preventDefault();
    setError("");
    const amountCents = parseAmountToMinorUnits(amount);

    if (!payee.trim()) {
      setError("Enter a name to continue.");
      return;
    }
    if (amountCents === null || amountCents <= 0) {
      setError("Enter an amount greater than $0.00, using no more than two decimal places.");
      return;
    }
    if (amountCents > balanceCents) {
      setError("That amount is higher than your available balance.");
      return;
    }
    setVerificationModalOpen(true);
  }

  async function confirmPayment() {
    if (submissionLock.current || processing) return;

    const amountCents = parseAmountToMinorUnits(amount);
    if (!payee.trim() || amountCents === null || amountCents <= 0 || amountCents > balanceCents) {
      setReviewing(false);
      setError("Review the recipient and amount, then try again.");
      return;
    }

    submissionLock.current = true;
    setProcessing(true);
    setError("");
    try {
      await recordDemoPayment({ payee: payee.trim(), amountCents, category, memo: memo.trim() });
      router.push("/dashboard/transactions");
    } catch (caughtError) {
      submissionLock.current = false;
      setProcessing(false);
      setError(caughtError instanceof Error ? caughtError.message : "Could not save this account activity. Try again.");
    }
  }

  return (
    <div className="banking-page transfer-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">Payments</p>
          <h1>Send money</h1>
          <p>Prepare an outgoing transfer, bill payment, or travel payment.</p>
        </div>
      </header>

      <div className="transfer-layout">
        <section className="banking-panel transfer-form-panel" data-reveal="left">
          {!reviewing ? (
            <form onSubmit={reviewPayment}>
              <div className="transfer-form-heading">
                <h2>Payment details</h2>
                <p>Choose an action and enter the information to review.</p>
              </div>
              <div className="payment-type-options" role="group" aria-label="Payment type">
                {paymentTypes.map((option) => (
                  <button
                    aria-pressed={category === option.value}
                    className={category === option.value ? "selected" : ""}
                    key={option.value}
                    onClick={() => selectPaymentType(option.value)}
                    type="button"
                  >
                    <span><AppIcon name={option.icon} size={19} /></span>
                    <b>{option.label}</b>
                    {category === option.value && <i aria-hidden="true">✓</i>}
                  </button>
                ))}
              </div>

              <div className="transfer-source-account">
                <span className="transfer-source-icon"><AppIcon name="card" size={19} /></span>
                <span><small>From</small><b>Everyday checking · {maskAccountSuffix(accountData.checkingSuffix)}</b></span>
                <span className="transfer-source-balance"><MoneyAmount amountCents={balanceCents} /></span>
              </div>

              <div className="transfer-input-grid">
                <label>
                  <span>{recipientLabels[category]}</span>
                  <input autoComplete="off" maxLength={70} onChange={(event) => setPayee(event.target.value)} placeholder={recipientPlaceholders[category]} value={payee} />
                </label>
                <label>
                  <span>Amount · USD</span>
                  <div className="transfer-amount-field"><span>$</span><input aria-label="Amount in US dollars" inputMode="decimal" max="99999.99" min="0.01" onChange={(event) => setAmount(event.target.value)} placeholder="0.00" step="0.01" type="number" value={amount} /></div>
                </label>
                <label className="transfer-memo-field">
                  <span>Note <small>Optional</small></span>
                  <input maxLength={90} onChange={(event) => setMemo(event.target.value)} placeholder="Add a note for yourself" value={memo} />
                </label>
              </div>

              {error && <p className="transfer-error" role="alert">{error}</p>}
              <p className="transfer-demo-disclaimer"><AppIcon name="help" size={16} /> Review the details before continuing.</p>
              <button aria-haspopup="dialog" className="banking-submit-button" ref={reviewTriggerRef} type="submit">Review {paymentNouns[category]} <AppIcon name="chevron" size={16} /></button>
            </form>
          ) : (
            <div className="transfer-review">
              <button className="transfer-back-button" onClick={() => setReviewing(false)} type="button"><AppIcon name="chevron" size={15} />Edit details</button>
              <span className="transfer-review-mark"><AppIcon name={paymentTypes.find((option) => option.value === category)?.icon || "send"} size={22} /></span>
              <p className="banking-eyebrow">Review payment</p>
              <h2>Review this {paymentNouns[category]}?</h2>
              <p className="transfer-review-amount">{formatMinorUnits(parseAmountToMinorUnits(amount) || 0)}</p>
              <dl className="transfer-review-details">
                <div><dt>{recipientLabels[category]}</dt><dd>{payee}</dd></div>
                <div><dt>From</dt><dd>Everyday checking · {maskAccountSuffix(accountData.checkingSuffix)}</dd></div>
                {memo && <div><dt>Note</dt><dd>{memo}</dd></div>}
                <div><dt>Expected result</dt><dd>The account balance and activity will update.</dd></div>
              </dl>
              {error && <p className="transfer-error" role="alert">{error}</p>}
              <button className="banking-submit-button" disabled={processing} onClick={confirmPayment} type="button">
                {processing ? "Processing…" : "Confirm action"}
              </button>
              <p className="transfer-demo-disclaimer"><AppIcon name="help" size={16} /> Confirm to complete this account action.</p>
            </div>
          )}
        </section>

        <aside className="transfer-side-column">
          <section className="transfer-balance-card" data-reveal="scale">
            <div className="transfer-balance-brand"><span className="brand-mini-mark" /><b>orbit<small>Everyday checking</small></b></div>
            <span className="transfer-balance-label">Available balance</span>
            <strong><MoneyAmount amountCents={balanceCents} /></strong>
            <small>Everyday checking · {maskAccountSuffix(accountData.checkingSuffix)}</small>
            <span className="transfer-balance-icon"><AppIcon name="transfer" size={20} /></span>
          </section>
          <section className="banking-panel transfer-how-panel" data-reveal="right" data-reveal-delay="1">
            <h2>Payment overview</h2>
            <ol>
              <li data-reveal="up" data-reveal-delay="1"><span>1</span><p>Enter a payee and amount.</p></li>
              <li data-reveal="up" data-reveal-delay="2"><span>2</span><p>Review the information before continuing.</p></li>
              <li data-reveal="up" data-reveal-delay="3"><span>3</span><p>Review the result in account activity.</p></li>
            </ol>
          </section>
        </aside>
      </div>
      {verificationModalOpen && (
        <AccountVerificationModal
          onClose={() => setVerificationModalOpen(false)}
          triggerRef={reviewTriggerRef}
        />
      )}
      <ScrollReveal />
    </div>
  );
}
