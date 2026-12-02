"use client";

import Link from "next/link";
import { AppIcon } from "../dashboard-components";
import { maskAccountSuffix } from "../dashboard-data";

export default function ReceivePage() {
  return (
    <div className="banking-page receive-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">SERVICE MEMBER BANKING</p>
          <h1>Receive money</h1>
          <p>A personal account reference for illustrative military pay.</p>
        </div>
        <Link className="banking-primary-link" href="/dashboard/transactions"><AppIcon name="activity" />View activity</Link>
      </header>

      <div className="receive-layout">
        <section className="banking-panel receive-details-panel">
          <span className="receive-icon"><AppIcon name="receive" size={23} /></span>
          <p className="banking-eyebrow">PERSONAL ACCOUNT REFERENCE</p>
          <h2>For illustration only</h2>
          <p className="receive-description">This concept represents personal checking for one service member—not a public account. Orbit is not connected to a bank, so it cannot receive payments.</p>
          <div className="receive-reference">
            <span>Everyday checking</span>
            <strong>{maskAccountSuffix("2048")}</strong>
            <small>Personal account concept · USD</small>
          </div>
          <div className="receive-pay-source">
            <span className="receive-pay-source-icon"><AppIcon name="income" size={17} /></span>
            <span><small>ILLUSTRATIVE PAY SOURCE</small><b>U.S. Marine Corps · DFAS MIL PAY</b></span>
          </div>
          <div className="receive-unavailable">
            <AppIcon name="help" size={17} />
            <p>No real account or routing details, payment links, or deposit instructions are available.</p>
          </div>
        </section>

        <aside className="banking-panel receive-info-panel">
          <h2>Personal military banking</h2>
          <div><span className="receive-info-icon"><AppIcon name="card" size={17} /></span><p><b>Individual account concept</b><small>This represents a personal account for a service member, not a shared public account.</small></p></div>
          <div><span className="receive-info-icon"><AppIcon name="income" size={17} /></span><p><b>Government pay, illustrated</b><small>DFAS MIL PAY is a fictional example only. No government payroll is connected.</small></p></div>
          <Link href="/dashboard">Back to overview <AppIcon name="chevron" size={15} /></Link>
        </aside>
      </div>
    </div>
  );
}
