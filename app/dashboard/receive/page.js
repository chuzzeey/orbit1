"use client";

import Link from "next/link";
import { AppIcon } from "../dashboard-components";
import { maskAccountSuffix } from "../dashboard-data";
import { useDashboard } from "../dashboard-context";
import ScrollReveal from "../../scroll-reveal";

export default function ReceivePage() {
  const { accountData } = useDashboard();

  return (
    <div className="banking-page receive-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">Service member banking</p>
          <h1>Receive money</h1>
          <p>Personal account information for individual service-member use.</p>
        </div>
        <Link className="banking-primary-link" href="/dashboard/transactions"><AppIcon name="activity" />View activity</Link>
      </header>

  <div className="receive-layout">
  <section className="banking-panel receive-details-panel" data-reveal="left">
    <span className="receive-icon"><AppIcon name="receive" size={23} /></span>
    <p className="banking-eyebrow">Personal account reference</p>
    <h2>Personal account summary</h2>
    <p className="receive-description">
      This individual account is designated for authorized personal military payroll-related use. It is not available for public deposits, third-party payments, or general payment collection.
    </p>

    <div className="receive-reference" data-reveal="up">
      <span>Everyday checking</span>
      <strong>{maskAccountSuffix(accountData.checkingSuffix)}</strong>
      <small>Individual personal account · USD</small>
    </div>

    <div className="receive-pay-source" data-reveal="right" data-reveal-delay="1">
      <span className="receive-pay-source-icon"><AppIcon name="income" size={17} /></span>
      <span>
        <small>Pay-source reference</small>
        <b>DFAS mil pay</b>
      </span>
    </div>

    <div className="receive-unavailable" data-reveal="up" data-reveal-delay="2">
      <AppIcon name="help" size={17} />
      <p>
        Public payments, third-party deposits, and unauthorized incoming transfers are not accepted through this account.
      </p>
    </div>
  </section>

  <aside className="banking-panel receive-info-panel" data-reveal="right">
    <h2>Account information</h2>

    <div data-reveal="up" data-reveal-delay="1">
      <span className="receive-info-icon"><AppIcon name="card" size={17} /></span>
      <p>
        <b>Private individual account</b>
        <small>Designated for individual account use and authorized account activity only.</small>
      </p>
    </div>

    <div data-reveal="up" data-reveal-delay="2">
      <span className="receive-info-icon"><AppIcon name="income" size={17} /></span>
      <p>
        <b>Military payroll reference</b>
        <small>DFAS mil pay is identified as the designated payroll reference. No public payment collection is permitted.</small>
      </p>
    </div>

    <Link href="/dashboard">
      Back to overview <AppIcon name="chevron" size={15} />
    </Link>
  </aside>
</div>
<ScrollReveal />
</div>
);
}