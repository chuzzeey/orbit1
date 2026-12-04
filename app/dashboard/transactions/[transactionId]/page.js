"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { AppIcon, MoneyAmount, TransactionIcon } from "../../dashboard-components";
import { useDashboard } from "../../dashboard-context";
import { formatTransactionDate, getTransactionDisplayDetail, getTransactionDisplayMerchant, maskAccountSuffix, toMinorUnits } from "../../dashboard-data";

export default function TransactionDetailPage() {
  const { transactionId } = useParams();
  const { transactions, accountData } = useDashboard();
  const transaction = transactions.find((item) => String(item.id) === String(transactionId));

  if (!transaction) {
    return (
      <div className="banking-page transaction-not-found">
        <h1>Activity not found</h1>
        <p>This record may no longer be available in the current browser session.</p>
        <Link href="/dashboard/transactions">Back to transactions</Link>
      </div>
    );
  }

  const isIncoming = transaction.amount > 0;
  const amountCents = toMinorUnits(Math.abs(transaction.amount));
  const description = getTransactionDisplayDetail(transaction);

  return (
    <div className="banking-page transaction-detail-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow"><Link href="/dashboard/transactions">TRANSACTIONS</Link> / DETAILS</p>
          <h1>Transaction details</h1>
          <p>Everyday checking · {maskAccountSuffix(accountData.checkingSuffix)}</p>
        </div>
        <Link className="banking-secondary-link" href="/dashboard/transactions"><AppIcon name="chevron" size={15} />All activity</Link>
      </header>

      <section className="banking-panel transaction-detail-panel">
        <div className="transaction-detail-summary">
          <span className={`transaction-detail-icon ${isIncoming ? "incoming" : ""}`}>
            <TransactionIcon size={21} transaction={transaction} />
          </span>
          <p className="banking-eyebrow">{transaction.category.toUpperCase()}</p>
          <h2>{getTransactionDisplayMerchant(transaction)}</h2>
          <p>{description}</p>
          <strong className={isIncoming ? "amount-in" : "amount-out"}>
            {isIncoming ? "+" : "−"}<MoneyAmount amountCents={amountCents} />
          </strong>
          <span className="transaction-detail-status">Activity record · not a payment confirmation</span>
        </div>
        <dl className="transaction-detail-list">
          <div><dt>Direction</dt><dd>{isIncoming ? "Incoming" : "Outgoing"}</dd></div>
          <div><dt>Date</dt><dd>{new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(new Date(`${transaction.date}T12:00:00`))}</dd></div>
          <div><dt>Time</dt><dd>{transaction.time}</dd></div>
          <div><dt>Category</dt><dd>{transaction.category}</dd></div>
          <div><dt>Account</dt><dd>Everyday checking · {maskAccountSuffix(accountData.checkingSuffix)}</dd></div>
          <div><dt>Reference</dt><dd>Not provided for this record</dd></div>
        </dl>
      </section>
    </div>
  );
}
