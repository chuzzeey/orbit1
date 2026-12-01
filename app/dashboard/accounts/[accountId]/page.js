"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CreditCardReader } from "lucide-react";
import { AppIcon, MoneyAmount, TransactionRow } from "../../dashboard-components";
import { useDashboard } from "../../dashboard-context";
import { accounts, savingsBalanceCents } from "../../dashboard-data";

export default function AccountDetailPage() {
  const { accountId } = useParams();
  const { balanceCents, transactions } = useDashboard();
  const account = accounts.find((item) => item.id === accountId);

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
          <small>Account ending in •••• {account.suffix}</small>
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
            <div><dt>Account type</dt><dd>{account.type}</dd></div>
            <div><dt>Currency</dt><dd>{account.currency}</dd></div>
            <div><dt>Account ending</dt><dd>•••• {account.suffix}</dd></div>
            <div><dt>Available balance</dt><dd><MoneyAmount amountCents={currentBalanceCents} /></dd></div>
          </dl>
          <p>Only the last four digits are shown. Full account identifiers and routing details are not available in this concept.</p>
        </section>
      </div>
    </div>
  );
}
