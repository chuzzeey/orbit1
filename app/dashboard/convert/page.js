"use client";

import { useRef, useState } from "react";
import { ArrowDownUp, ArrowRight, CircleDollarSign } from "lucide-react";
import AccountVerificationModal from "../account-verification-modal";

const currencies = ["USD", "EUR", "GBP", "CAD"];
const usdValueByCurrency = { USD: 1, EUR: 1.09, GBP: 1.27, CAD: 0.73 };

function formatCurrency(amount, currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function ConvertPage() {
  const [amount, setAmount] = useState("100.00");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("EUR");
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const convertTriggerRef = useRef(null);
  const numericAmount = Number(amount);
  const validAmount = amount.trim() !== "" && Number.isFinite(numericAmount) && numericAmount >= 0;
  const rate = usdValueByCurrency[fromCurrency] / usdValueByCurrency[toCurrency];
  const convertedAmount = validAmount ? numericAmount * rate : null;

  function swapCurrencies() {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  }

  return (
    <div className="banking-page convert-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">CURRENCY TOOLS</p>
          <h1>Convert currency</h1>
          <p>Estimate an exchange between currencies.</p>
        </div>
      </header>

      <div className="convert-layout">
        <section aria-label="Currency converter" className="banking-panel convert-form-panel">
          <div className="convert-panel-heading">
            <span className="convert-panel-icon"><CircleDollarSign aria-hidden="true" size={21} /></span>
            <div>
              <p className="banking-eyebrow">CONVERSION ESTIMATE</p>
              <h2>Choose your currencies</h2>
            </div>
          </div>

          <label className="convert-field" htmlFor="convert-amount">
            <span>Amount</span>
            <div className="convert-input-shell">
              <input
                autoComplete="off"
                id="convert-amount"
                inputMode="decimal"
                min="0"
                onChange={(event) => setAmount(event.target.value)}
                step="0.01"
                type="number"
                value={amount}
              />
              <select aria-label="From currency" onChange={(event) => setFromCurrency(event.target.value)} value={fromCurrency}>
                {currencies.map((currency) => <option disabled={currency === toCurrency} key={currency} value={currency}>{currency}</option>)}
              </select>
            </div>
          </label>

          <button aria-label="Swap currencies" className="convert-swap-button" onClick={swapCurrencies} type="button">
            <ArrowDownUp aria-hidden="true" size={17} />
          </button>

          <label className="convert-field" htmlFor="convert-result-currency">
            <span>You receive</span>
            <div className="convert-input-shell convert-output-shell">
              <output aria-label="Estimated converted amount" aria-live="polite">
                {convertedAmount === null ? "—" : formatCurrency(convertedAmount, toCurrency)}
              </output>
              <select
                aria-label="To currency"
                id="convert-result-currency"
                onChange={(event) => setToCurrency(event.target.value)}
                value={toCurrency}
              >
                {currencies.map((currency) => <option disabled={currency === fromCurrency} key={currency} value={currency}>{currency}</option>)}
              </select>
            </div>
          </label>

          <p className="convert-rate-line">
            1 {fromCurrency} = {rate.toFixed(4)} {toCurrency}
          </p>
          <button
            aria-haspopup="dialog"
            className="banking-submit-button"
            disabled={!validAmount || numericAmount <= 0}
            onClick={() => setVerificationModalOpen(true)}
            ref={convertTriggerRef}
            type="button"
          >
            Convert now <ArrowRight aria-hidden="true" size={16} />
          </button>
        </section>

        <aside className="convert-summary-panel">
          <span className="convert-summary-orbit" aria-hidden="true" />
          <p className="banking-eyebrow">ESTIMATED RATE</p>
          <strong>{rate.toFixed(4)} <span>{toCurrency}</span></strong>
          <p>For every 1 {fromCurrency}</p>
          <div className="convert-demo-note">
            <span>Estimate only</span>
            <p>No currency conversion is processed here; account balances remain unchanged.</p>
          </div>
        </aside>
      </div>
      {verificationModalOpen && (
        <AccountVerificationModal
          onClose={() => setVerificationModalOpen(false)}
          triggerRef={convertTriggerRef}
        />
      )}
    </div>
  );
}
