"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Clock3, Download, RotateCcw, X } from "lucide-react";
import { useRef, useState } from "react";
import { MoneyAmount } from "../../dashboard-components";
import { useDashboard } from "../../dashboard-context";
import { getTransactionDisplayDetail, getTransactionDisplayMerchant, maskAccountSuffix, toMinorUnits } from "../../dashboard-data";

const receiptStatus = {
  completed: { label: "Completed", Icon: Check },
  pending: { label: "Pending", Icon: Clock3 },
  failed: { label: "Failed", Icon: X },
  reversed: { label: "Reversed", Icon: RotateCcw },
};

const receiptTitles = {
  Card: "Card transaction receipt",
  Bills: "Bill payment receipt",
  Travel: "Travel payment receipt",
  Transfer: "Send money receipt",
  Income: "Incoming funds receipt",
  Adjustment: "Account activity receipt",
};

function formatReceiptDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

function getReceiptRows(transaction, account, user, amountCents) {
  const rows = [{ label: "Transaction reference", value: transaction.referenceId }];
  const accountNumber = account ? maskAccountSuffix(account.suffix) : null;
  const accountName = account?.name || null;
  const amountValue = <MoneyAmount amountCents={amountCents} />;
  const merchant = getTransactionDisplayMerchant(transaction);

  if (transaction.category === "Transfer" && transaction.amount < 0) {
    rows.push(
      { label: "Sender name", value: user },
      { label: "Sender account", value: accountName },
      { label: "Sender account number", value: accountNumber },
      { label: "Recipient name", value: merchant.replace(/^Transfer to\s+/i, "") },
      { label: "Amount sent", value: amountValue },
      { label: "Total amount debited", value: amountValue },
    );
  } else if (transaction.category === "Bills") {
    rows.push(
      { label: "Customer name", value: user },
      { label: "Biller name", value: transaction.merchant },
      { label: "Bill category", value: transaction.category },
      { label: "Payment amount", value: amountValue },
      ...(transaction.amount < 0 ? [{ label: "Total amount debited", value: amountValue }] : []),
    );
  } else if (transaction.category === "Income" || (transaction.category === "Transfer" && transaction.amount > 0)) {
    rows.push(
      { label: "Recipient account holder", value: user },
      { label: "Recipient account", value: accountName },
      { label: "Recipient account number", value: accountNumber },
      { label: "Sender name", value: transaction.merchant },
      { label: "Amount received", value: amountValue },
    );
  } else if (transaction.category === "Travel") {
    rows.push(
      { label: "Account holder", value: user },
      { label: "Payment account", value: accountName },
      { label: "Travel provider", value: transaction.merchant.replace(/^Trip booking\s*·\s*/i, "") },
      { label: "Amount paid", value: amountValue },
      ...(transaction.amount < 0 ? [{ label: "Total amount debited", value: amountValue }] : []),
    );
  } else if (transaction.category === "Card") {
    rows.push(
      { label: "Cardholder", value: user },
      { label: "Account", value: accountName },
      { label: "Merchant", value: transaction.merchant },
      { label: transaction.amount < 0 ? "Amount paid" : "Amount received", value: amountValue },
      ...(transaction.amount < 0 ? [{ label: "Total amount debited", value: amountValue }] : []),
    );
  } else {
    rows.push(
      { label: "Account holder", value: user },
      { label: "Account", value: accountName },
      { label: "Account number", value: accountNumber },
      { label: "Activity", value: merchant },
      { label: transaction.amount < 0 ? "Amount paid" : "Amount received", value: amountValue },
      ...(transaction.amount < 0 ? [{ label: "Total amount debited", value: amountValue }] : []),
    );
  }

  rows.push(
    { label: "Transaction date", value: formatReceiptDate(transaction.date) },
    { label: "Transaction time", value: transaction.time },
    { label: "Transaction status", value: receiptStatus[transaction.status].label },
  );

  const narration = getTransactionDisplayDetail(transaction).trim();
  if (narration) rows.push({ label: "Description / narration", value: narration });
  return rows.filter((row) => row.value !== null && row.value !== "");
}

export default function TransactionDetailPage() {
  const { transactionId } = useParams();
  const { transactions, accountData, user } = useDashboard();
  const [actionMessage, setActionMessage] = useState("");
  const [downloadBusy, setDownloadBusy] = useState(false);
  const receiptRef = useRef(null);
  const transaction = transactions.find((item) => String(item.id) === String(transactionId));

  if (!transaction) {
    return (
      <div className="banking-page transaction-not-found">
        <h1>Activity not found</h1>
        <p>This record may no longer be available in the current account activity.</p>
        <Link href="/dashboard/transactions">Back to transactions</Link>
      </div>
    );
  }

  const isIncoming = transaction.amount > 0;
  const amountCents = toMinorUnits(Math.abs(transaction.amount));
  const status = receiptStatus[transaction.status];
  const StatusIcon = status.Icon;
  const account = accountData.accounts.find((item) => item.recordId === transaction.accountId);
  const rows = getReceiptRows(transaction, account, user, amountCents);
  const title = receiptTitles[transaction.category] || "Transaction receipt";

  async function downloadReceipt() {
    if (!receiptRef.current || downloadBusy) return;
    setDownloadBusy(true);
    setActionMessage("");
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(receiptRef.current, {
        backgroundColor: "#ffffff",
        scale: 2,
        useCORS: true,
      });
      const link = document.createElement("a");
      const safeTime = transaction.time.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      link.download = `orbit-receipt-${transaction.date}-${safeTime}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      setActionMessage(error instanceof Error ? `Receipt image download failed: ${error.message}` : "Receipt image download failed.");
    } finally {
      setDownloadBusy(false);
    }
  }

  return (
    <main className="banking-page transaction-detail-page">
      <div className="transaction-receipt-stage">
        <article aria-labelledby="transaction-receipt-title" className="transaction-receipt" ref={receiptRef}>
          <div className="transaction-receipt-demo-banner">ORBIT DEMO RECORD · NOT A REAL PAYMENT CONFIRMATION</div>
          <header className="transaction-receipt-brand">
            <div className="transaction-receipt-wordmark">
              <span aria-hidden="true" className="brand-mini-mark" />
              <strong>orbit</strong>
            </div>
            <span>ACCOUNT ACTIVITY RECEIPT</span>
          </header>

          <div className="transaction-receipt-divider" />
          <div className="transaction-receipt-heading">
            <div>
              <p>{transaction.category.toUpperCase()}</p>
              <h1 id="transaction-receipt-title">{title}</h1>
            </div>
            <div className={`transaction-receipt-status is-${transaction.status}`}>
              <StatusIcon aria-hidden="true" size={19} strokeWidth={2.2} />
              <span>{status.label}</span>
            </div>
          </div>

          <div className={`transaction-receipt-amount ${isIncoming ? "is-incoming" : "is-outgoing"}`}>
            <span>{isIncoming ? "AMOUNT RECEIVED" : "AMOUNT"}</span>
            <strong>{isIncoming ? "+" : "−"}<MoneyAmount amountCents={amountCents} /></strong>
          </div>

          <dl className="transaction-receipt-rows">
            {rows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>

          <footer className="transaction-receipt-footer">
            <div className="transaction-receipt-divider" />
            <p>Orbit demo record. This simulated activity is for demonstration only. It is not proof of a real payment, transfer, settlement, or bank statement.</p>
            <span>{transaction.referenceId}</span>
          </footer>
        </article>

        <nav aria-label="Receipt actions" className="transaction-receipt-actions">
          <button disabled={downloadBusy} onClick={downloadReceipt} type="button">
            <Download aria-hidden="true" size={16} />{downloadBusy ? "Preparing image…" : "Download PNG"}
          </button>
          <Link href="/dashboard/transactions">
            <ArrowLeft aria-hidden="true" size={16} />Back to transactions
          </Link>
        </nav>
        <p aria-live="polite" className="transaction-receipt-action-message">{actionMessage}</p>
      </div>
    </main>
  );
}
