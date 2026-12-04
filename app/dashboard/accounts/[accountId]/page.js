"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, Copy, CreditCardReader, Eye } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AppIcon, MoneyAmount, TransactionRow } from "../../dashboard-components";
import { useDashboard } from "../../dashboard-context";
import { maskAccountSuffix } from "../../dashboard-data";
import AccountVerificationModal from "../../account-verification-modal";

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
  const { balanceCents, transactions, accountData, user } = useDashboard();
  const [copiedField, setCopiedField] = useState("");
  const [copyError, setCopyError] = useState("");
  const [accountNumberModalOpen, setAccountNumberModalOpen] = useState(false);
  const copyTimer = useRef(null);
  const accountNumberTriggerRef = useRef(null);
  const account = accountData.accounts.find((item) => item.id === accountId);

  useEffect(() => () => {
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
  }, []);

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
  const accountTransactions = transactions.filter((transaction) => transaction.accountId === account.recordId);
  const currentBalanceCents = isChecking ? balanceCents : accountData.savingsBalanceCents;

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
            <CopyableDetailRow copiedField={copiedField} field="account-holder" label="Account holder" onCopy={copyAccountDetail} value={user} />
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
            <CopyableDetailRow copiedField={copiedField} field="pay-source" label="Pay-source reference" onCopy={copyAccountDetail} value="DFAS MIL PAY · illustrative only" />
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
            <CopyableDetailRow copiedField={copiedField} field="routing-number" label="Routing number" onCopy={copyAccountDetail} value={accountData.demoRoutingNumber} />
            <div><dt>Currency</dt><dd>United States dollar (USD)</dd></div>
            <div><dt>Available balance</dt><dd><MoneyAmount amountCents={currentBalanceCents} /></dd></div>
            <div><dt>Account status</dt><dd>Active</dd></div>
          </dl>
          {copyError && <p className="account-detail-copy-error" role="alert">{copyError}</p>}
        </section>
      </div>
      {accountNumberModalOpen && (
        <AccountVerificationModal
          onClose={() => setAccountNumberModalOpen(false)}
          triggerRef={accountNumberTriggerRef}
        />
      )}
    </div>
  );
}
