"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, CreditCard, CreditCardReader, Plus, Repeat2, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatedCardStack, AppIcon, MoneyAmount, TransactionRow } from "./dashboard-components";
import { useDashboard } from "./dashboard-context";
import { getMonthlySummary, maskAccountSuffix } from "./dashboard-data";
import ScrollReveal from "../scroll-reveal";

const spendingCategoryStyles = {
  Bills: { label: "Bills", tone: "bills" },
  Card: { label: "Card purchases", tone: "card" },
  Travel: { label: "Travel", tone: "travel" },
};

export default function DashboardPage() {
  const { user, balanceCents, balancesVisible, setBalancesVisible, transactions, accountData } = useDashboard();
  const { savingsBalanceCents, checkingSuffix, savingsSuffix, accounts } = accountData;
  const recentTransactions = transactions.slice(0, 5);
  const summaryMonth = transactions[0]?.date.slice(0, 7) || new Date().toISOString().slice(0, 7);
  const monthlySummary = getMonthlySummary(transactions, summaryMonth);
  const summaryMonthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" })
    .format(new Date(`${summaryMonth}-01T12:00:00`))
    .toUpperCase();
  const totalAssetsCents = balanceCents + savingsBalanceCents;
  const [animatedTotalCents, setAnimatedTotalCents] = useState(0);
  const spendingCategories = Object.entries(monthlySummary.spendingByCategoryCents).map(([category, amountCents]) => ({
    ...spendingCategoryStyles[category],
    label: spendingCategoryStyles[category].label,
    amountCents,
  }));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAnimatedTotalCents(totalAssetsCents);
      return undefined;
    }

    const duration = 1400;
    let frameId;
    let startedAt;
    setAnimatedTotalCents(0);

    function animate(timestamp) {
      if (startedAt === undefined) startedAt = timestamp;
      const progress = Math.min((timestamp - startedAt) / duration, 1);
      const easedProgress = 1 - (1 - progress) ** 3;
      setAnimatedTotalCents(Math.round(totalAssetsCents * easedProgress));
      if (progress < 1) frameId = window.requestAnimationFrame(animate);
    }

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [totalAssetsCents]);

  return (
    <div className="banking-page overview-page">
      <div className="overview-summary-grid">
        <section className="overview-total-assets" aria-label="Total account balances">
          <div className="overview-assets-heading">
            <span className="overview-assets-brand"><span className="brand-mini-mark" />ORBIT OVERVIEW</span>
            <span className="overview-assets-unit">USD <i /> {accounts.length} ACCOUNTS</span>
          </div>
          <p className="overview-assets-label">Total across your accounts</p>
          <div className="overview-assets-amount-row">
            <strong className="overview-assets-total"><MoneyAmount amountCents={animatedTotalCents} /></strong>
            <button
              aria-label={balancesVisible ? "Hide balances" : "Show balances"}
              aria-pressed={!balancesVisible}
              className="overview-assets-visibility"
              onClick={() => setBalancesVisible((visible) => !visible)}
              title={balancesVisible ? "Hide balances" : "Show balances"}
              type="button"
            >
              <AppIcon name={balancesVisible ? "eye" : "eyeOff"} size={18} />
            </button>
          </div>
          <span className="overview-assets-caption">A little more room for what’s next.</span>
          <div className="overview-assets-key">
            <span><i className="checking-key" />Checking <b><MoneyAmount amountCents={balanceCents} /></b></span>
            <span><i className="savings-key" />Savings <b><MoneyAmount amountCents={savingsBalanceCents} /></b></span>
          </div>
          <span className="overview-assets-orbit" aria-hidden="true" />
        </section>

        <section className="banking-panel overview-accounts">
          <div className="banking-panel-heading">
            <div><p className="banking-eyebrow">YOUR ACCOUNTS</p><h2>Money, in its place</h2></div>
            <Link href="/dashboard/accounts">All accounts <AppIcon name="chevron" size={14} /></Link>
          </div>
          <Link className="overview-account-row" href="/dashboard/accounts/checking">
            <span className="overview-row-icon checking-row-icon"><AppIcon name="accounts" size={18} /></span>
            <span className="overview-row-name"><b>Everyday checking</b><small>Checking · {maskAccountSuffix(checkingSuffix)}</small></span>
            <strong><MoneyAmount amountCents={balanceCents} /></strong>
            <AppIcon name="chevron" size={15} />
          </Link>
          <Link className="overview-account-row" href="/dashboard/accounts/savings">
            <span className="overview-row-icon savings-row-icon"><CreditCardReader aria-hidden="true" size={18} strokeWidth={1.7} /></span>
            <span className="overview-row-name"><b>Orbit savings</b><small>Savings · {maskAccountSuffix(savingsSuffix)}</small></span>
            <strong><MoneyAmount amountCents={savingsBalanceCents} /></strong>
            <AppIcon name="chevron" size={15} />
          </Link>
        </section>
      </div>

      <section className="banking-panel overview-actions" data-reveal="up">
        <div className="banking-panel-heading">
          <div><p className="banking-eyebrow">ORBIT SHORTCUTS</p><h2>Everyday moves</h2></div>
        </div>
        <div className="overview-action-grid">
          <Link href="/dashboard/transfer">
            <span className="overview-action-icon"><Send aria-hidden="true" size={30} strokeWidth={1.8} /></span>
            <span className="overview-action-copy"><b>Send money</b><small>Pay a person or bill</small></span>
          </Link>
          <Link href="/dashboard/receive">
            <span className="overview-action-icon receive-action"><ArrowDownLeft aria-hidden="true" size={30} strokeWidth={1.8} /></span>
            <span className="overview-action-copy"><b>Receive money</b><small>Account details &amp; deposits</small></span>
          </Link>
          <Link href="/dashboard/convert">
            <span className="overview-action-icon convert-action"><Repeat2 aria-hidden="true" size={30} strokeWidth={1.8} /></span>
            <span className="overview-action-copy"><b>Convert</b><small>Convert between currencies</small></span>
          </Link>
        </div>
      </section>

      <div className="overview-columns">
        <section className="banking-panel overview-transactions" data-reveal="left">
          <div className="banking-panel-heading">
            <div><p className="banking-eyebrow">ACCOUNT ACTIVITY</p><h2>Recent transactions</h2></div>
            <Link href="/dashboard/transactions">See all <AppIcon name="chevron" size={14} /></Link>
          </div>
          <div className="banking-transaction-list">
            {recentTransactions.map((transaction) => <TransactionRow compact key={transaction.id} transaction={transaction} />)}
          </div>
          <p className="banking-footnote">Activity details are informational and not a statement.</p>
        </section>

        <aside className="overview-side-column">
          <section className="banking-panel overview-spending" data-reveal="right">
            <div className="banking-panel-heading">
              <div><p className="banking-eyebrow">{summaryMonthLabel}</p><h2>Spending snapshot</h2></div>
              <Link href="/dashboard/transactions" aria-label="View spending transactions"><AppIcon name="chevron" size={15} /></Link>
            </div>
            <div className="overview-spending-total"><strong><MoneyAmount amountCents={monthlySummary.spendingCents} /></strong><span>Outgoing</span></div>
            <div className="overview-spending-bars" aria-label="Spending breakdown">
              {spendingCategories.map((category) => <span className={`${category.tone}-bar`} key={category.label} style={{ flex: category.amountCents }} />)}
            </div>
            <div className="overview-spending-categories">
              {spendingCategories.map((category, index) => (
                <div data-reveal="right" data-reveal-delay={String(index + 1)} key={category.label}>
                  <span><i className={`category-dot ${category.tone}`} />{category.label}</span>
                  <b><MoneyAmount amountCents={category.amountCents} /></b>
                </div>
              ))}
            </div>
          </section>

          <section className="overview-card-gallery" aria-label="Explore Orbit card styles" data-reveal="scale">
            <div className="overview-card-gallery-heading">
              <div><p className="banking-eyebrow">CARD EXPLORER</p><b>Discover your card style</b></div>
              <span>4 STYLES</span>
            </div>
            <AnimatedCardStack user={user} />
            <div className="overview-card-actions">
              <Link className="overview-card-action overview-card-action-secondary" href="/dashboard/cards">
                <CreditCard aria-hidden="true" size={13} strokeWidth={1.8} />Manage card
              </Link>
              <Link className="overview-card-action overview-card-action-primary" href="/dashboard/cards">
                <Plus aria-hidden="true" size={13} strokeWidth={2} />Get a new card
              </Link>
            </div>
          </section>
        </aside>
      </div>
      <ScrollReveal />
    </div>
  );
}
