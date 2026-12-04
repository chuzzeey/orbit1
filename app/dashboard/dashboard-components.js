"use client";

import Link from "next/link";
import {
  ArrowLeftRight,
  Asterisk,
  Bus,
  CircleDollarSign,
  CreditCard,
  Dumbbell,
  House,
  Landmark,
  Plane,
  ReceiptText,
  Shirt,
  ShoppingBasket,
  Utensils,
  Zap,
} from "lucide-react";
import { formatMinorUnits, formatTransactionDate, getTransactionDisplayDetail, getTransactionDisplayMerchant, toMinorUnits } from "./dashboard-data";
import { useDashboard } from "./dashboard-context";

const transactionIconsByMerchant = {
  "Base Commissary": ShoppingBasket,
  "DTS Travel": Plane,
  "Base Housing Utilities": Zap,
  "Marine Corps savings transfer": ArrowLeftRight,
  "DFAS MIL PAY": Landmark,
  "On-base housing": House,
  "Base Shuttle Pass": Bus,
  "Exchange Food Court": Utensils,
  "Semper Fit Membership": Dumbbell,
  "Uniform & Gear Shop": Shirt,
};

const transactionIconsByCategory = {
  Card: CreditCard,
  Travel: Plane,
  Bills: ReceiptText,
  Transfer: ArrowLeftRight,
  Income: Landmark,
};

export function TransactionIcon({ transaction, size = 18 }) {
  const Icon = transactionIconsByMerchant[transaction.merchant]
    || transactionIconsByCategory[transaction.category]
    || CircleDollarSign;

  return <Icon aria-hidden="true" size={size} strokeWidth={1.8} />;
}

export function AppIcon({ name, size = 18 }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    overview: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    activity: <><path d="M3 12h3l2.2-6 4.1 12 2.2-6H21" /></>,
    accounts: <><path d="m3 9 9-5 9 5M4 20h16M6 10v7m4-7v7m4-7v7m4-7v7M3 20h18" /></>,
    send: <><path d="M5 19 19 5M7 5h12v12" /></>,
    transfer: <><path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4" /></>,
    receive: <><path d="M12 4v15m-6-6 6 6 6-6" /></>,
    bill: <><path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6" /></>,
    travel: <><path d="m3 14 7-2 4-8c.5-1 2-.7 2 .5v6l4-1.2c1.2-.3 2 .9 1.2 1.8l-5.2 5.2-5 1-3-2-4 1z" /></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 9h18m-14 5h4" /></>,
    profile: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
    income: <><path d="M12 19V5m-6 6 6-6 6 6" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
    eyeOff: <><path d="m3 3 18 18M10.6 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.1 3.7M6.2 6.3C3.5 8 2 12 2 12s3.5 6 10 6c1 0 1.9-.2 2.8-.5" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.8-.6a7.9 7.9 0 0 1-1.7 1l-.3 1.9h-2.8l-.3-1.9a7.9 7.9 0 0 1-1.7-1l-1.8.6-1.4-2.4L7.1 15a7.7 7.7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.8.6a7.9 7.9 0 0 1 1.7-1l.3-1.9h2.8l.3 1.9a7.9 7.9 0 0 1 1.7 1l1.8-.6 1.4 2.4-1.4 1.1a7.7 7.7 0 0 1 0 2Z" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" /></>,
    unlock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 7.5-2m-3.5 9v3" /></>,
    logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-1.1 1.1-2 1.4-2 3m0 3h.01" /></>,
    chevron: <><path d="m9 18 6-6-6-6" /></>,
  };

  return (
    <svg aria-hidden="true" className="app-icon" fill="none" height={size} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width={size}>
      {paths[name] || paths.overview}
    </svg>
  );
}

const cardConcepts = [
  { type: "discover", network: "Discover" },
  { type: "visa", network: "Visa" },
  { type: "mastercard", network: "Mastercard" },
  { type: "orbit", network: "Orbit" },
];

export function AnimatedCardStack({ user, locked = false, className = "" }) {
  const { accountData } = useDashboard();
  const classNames = ["overview-card-stack", className, locked ? "is-locked" : ""].filter(Boolean).join(" ");

  return (
    <div
      className={classNames}
      role="img"
      aria-label={locked ? "Orbit debit card styles, display locked" : "Orbit debit card styles in Discover, Visa, Mastercard, and Orbit"}
    >
      {cardConcepts.map(({ type, network }) => (
        <div aria-hidden="true" className={`overview-demo-card overview-demo-card-${type}`} key={type}>
          <div className="overview-demo-card-top"><span className="brand-mini-mark" /><b>orbit</b><span>Debit</span></div>
          <div className="overview-demo-card-chip-row">
            <span className="overview-demo-card-chip"><i /><i /><i /><i /></span>
            <span className="overview-demo-card-contactless">)))</span>
          </div>
          <span className="overview-demo-card-rank">
            <svg aria-hidden="true" viewBox="0 0 42 34">
              <path d="M5 4 21 10 37 4M5 10 21 16 37 10M5 16 21 22 37 16M12 30 30 25M12 25 30 30" />
            </svg>
            <span>Sergeant · E-5</span>
          </span>
          <div className="overview-demo-card-number">•••• &nbsp; •••• &nbsp; •••• &nbsp; {accountData.checkingSuffix}</div>
          <div className="overview-demo-card-footer">
            <span className="overview-demo-card-holder">{user}<small>Cardholder</small></span>
            <span className="overview-demo-card-expiry">08/29<small>Valid thru</small></span>
            <span className={`overview-network-mark overview-network-mark-${type}`}>
              {type === "mastercard" ? <><i /><i /><b>{network}</b></> : <><b>{network}</b>{type === "discover" && <i />}</>}
            </span>
          </div>
        </div>
      ))}
      {locked && <div aria-hidden="true" className="cards-page-lock-overlay"><AppIcon name="lock" size={18} />Display locked</div>}
    </div>
  );
}

function HiddenAmount() {
  return (
    <span aria-hidden="true" className="hidden-amount">
      {Array.from({ length: 7 }, (_, index) => <Asterisk key={index} size="0.72em" strokeWidth={1.7} />)}
    </span>
  );
}

export function MoneyAmount({ amountCents, className = "" }) {
  const { balancesVisible } = useDashboard();
  return (
    <span aria-label={balancesVisible ? formatMinorUnits(amountCents) : "Amount hidden"} className={className}>
      {balancesVisible ? formatMinorUnits(amountCents) : <HiddenAmount />}
    </span>
  );
}

export function TransactionRow({ transaction, compact = false }) {
  const { balancesVisible } = useDashboard();
  const amountCents = transaction.amountCents ?? toMinorUnits(Math.abs(transaction.amount));
  const direction = transaction.amount > 0 ? "Incoming" : "Outgoing";
  const merchant = getTransactionDisplayMerchant(transaction);

  return (
    <Link
      aria-label={`${merchant}, ${direction}, ${balancesVisible ? formatMinorUnits(amountCents) : "amount hidden"}, ${formatTransactionDate(transaction.date)} at ${transaction.time}`}
      className={`bank-transaction ${transaction.amount > 0 ? "bank-transaction-in" : "bank-transaction-out"}${compact ? " bank-transaction-compact" : ""}`}
      href={`/dashboard/transactions/${transaction.id}`}
    >
      <span className={`bank-transaction-icon transaction-icon-${transaction.category.toLowerCase()}`}>
        <TransactionIcon size={17} transaction={transaction} />
      </span>
      <div className="bank-transaction-info">
        <b>{merchant}</b>
        <span>{getTransactionDisplayDetail(transaction)}</span>
      </div>
      <div className="bank-transaction-date">
        <b>{formatTransactionDate(transaction.date)}</b>
        <i aria-hidden="true" className="bank-transaction-date-separator">·</i>
        <span>{transaction.time}</span>
      </div>
      <strong className={transaction.amount > 0 ? "amount-in" : "amount-out"}>
        {balancesVisible ? `${transaction.amount > 0 ? "+" : "−"}${formatMinorUnits(amountCents)}` : <HiddenAmount />}
      </strong>
    </Link>
  );
}
