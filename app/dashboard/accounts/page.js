"use client";

import Link from "next/link";
import { CreditCardReader, Eye, EyeOff, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { AppIcon } from "../dashboard-components";
import { useDashboard } from "../dashboard-context";
import { accountHolderName, accounts, formatMinorUnits, maskAccountSuffix, savingsBalanceCents } from "../dashboard-data";
import ScrollReveal from "../../scroll-reveal";

export default function AccountsPage() {
  const { balanceCents } = useDashboard();
  const [visibleBalances, setVisibleBalances] = useState({ checking: true, savings: true });
  const [balanceProgress, setBalanceProgress] = useState(0);
  const accountBalances = { checking: balanceCents, savings: savingsBalanceCents };

  useEffect(() => {
    setBalanceProgress(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setBalanceProgress(1);
      return undefined;
    }

    const duration = 1200;
    let frameId;
    let startedAt;

    function animate(timestamp) {
      if (startedAt === undefined) startedAt = timestamp;
      const progress = Math.min((timestamp - startedAt) / duration, 1);
      setBalanceProgress(1 - (1 - progress) ** 3);
      if (progress < 1) frameId = window.requestAnimationFrame(animate);
    }

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [balanceCents]);

  return (
    <div className="banking-page accounts-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">YOUR ORBIT PROFILE</p>
          <h1>Accounts</h1>
          <p>A clear view of your balances and account details.</p>
        </div>
        <Link className="banking-primary-link" href="/dashboard/transactions"><TrendingUp aria-hidden="true" size={18} strokeWidth={1.8} />View activity</Link>
      </header>

      <section className="account-route-grid" aria-label="Accounts">
        {accounts.map((account) => {
          const balanceVisible = visibleBalances[account.id];
          const balanceCentsForAccount = accountBalances[account.id];
          const BalanceVisibilityIcon = balanceVisible ? Eye : EyeOff;

          return (
            <article
              className={`account-route-card ${account.id === "checking" ? "account-route-checking" : "account-route-savings"}`}
              data-reveal={account.id === "checking" ? "left" : "right"}
              data-reveal-delay={account.id === "savings" ? "1" : undefined}
              key={account.id}
            >
              <div className="account-route-card-header">
                <span className="account-route-icon">{account.id === "checking" ? <AppIcon name="card" size={20} /> : <CreditCardReader aria-hidden="true" size={20} strokeWidth={1.7} />}</span>
                <span className="account-route-brand"><span aria-hidden="true" className="brand-mini-mark" />orbit</span>
                <span className="account-status-pill">{account.type.toUpperCase()}</span>
                <button
                  aria-label={`${balanceVisible ? "Hide" : "Show"} ${account.type.toLowerCase()} balance`}
                  aria-pressed={!balanceVisible}
                  className="account-route-visibility"
                  onClick={() => setVisibleBalances((visible) => ({ ...visible, [account.id]: !visible[account.id] }))}
                  title={`${balanceVisible ? "Hide" : "Show"} ${account.type.toLowerCase()} balance`}
                  type="button"
                >
                  <BalanceVisibilityIcon aria-hidden="true" size={17} strokeWidth={1.8} />
                </button>
              </div>
              <Link className="account-route-card-link" href={`/dashboard/accounts/${account.id}`}>
                <p className="account-route-name">{account.name}</p>
                <span className="account-route-balance-label">AVAILABLE BALANCE</span>
                <strong aria-label={balanceVisible ? formatMinorUnits(balanceCentsForAccount) : `${account.type} balance hidden`}>
                  {balanceVisible ? formatMinorUnits(Math.round(balanceCentsForAccount * balanceProgress)) : "••••••"}
                </strong>
                <span className="account-route-label">{account.currency} · Available to spend</span>
                <div className="account-route-divider" />
                <div className="account-route-meta"><span>Account number</span><b>{maskAccountSuffix(account.suffix)}</b></div>
                <div className="account-route-meta"><span>Account type</span><b>{account.type}</b></div>
                <span className="account-route-open">View account details <AppIcon name="chevron" size={15} /></span>
              </Link>
            </article>
          );
        })}
      </section>

      <section className="banking-panel account-details-panel accounts-overview-details" data-reveal="up">
        <div className="banking-panel-heading">
          <div><p className="banking-eyebrow">ACCOUNT DETAILS</p><h2>At a glance</h2></div>
          <span className="account-details-mark"><AppIcon name="help" size={17} /></span>
        </div>
        <dl>
          <div data-reveal="right" data-reveal-delay="1"><dt>Account holder</dt><dd>{accountHolderName}</dd></div>
          <div data-reveal="right" data-reveal-delay="2"><dt>Currency</dt><dd>U.S. dollars (USD)</dd></div>
          <div data-reveal="right" data-reveal-delay="3"><dt>Identifiers</dt><dd>Masked for privacy</dd></div>
          <div data-reveal="right" data-reveal-delay="4"><dt>View</dt><dd>Account overview</dd></div>
        </dl>
        <p>Only account endings are shown here. Full account identifiers are not available.</p>
      </section>
      <ScrollReveal />
    </div>
  );
}
