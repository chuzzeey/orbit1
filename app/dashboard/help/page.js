import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowUpRight,
  CreditCard,
  Landmark,
  LifeBuoy,
  LockKeyhole,
  ReceiptText,
  UserRound,
} from "lucide-react";

const helpTopics = [
  {
    href: "/dashboard/profile",
    icon: UserRound,
    title: "Profile & privacy",
    description: "Manage your display name and review privacy controls.",
  },
  {
    href: "/dashboard/accounts",
    icon: Landmark,
    title: "Accounts & balances",
    description: "See your checking and savings account overview.",
  },
  {
    href: "/dashboard/cards",
    icon: CreditCard,
    title: "Cards & controls",
    description: "Explore card designs and the card display lock.",
  },
  {
    href: "/dashboard/transfer",
    icon: ArrowLeftRight,
    title: "Payments",
    description: "Review the demo flow for transfers and bill payments.",
  },
  {
    href: "/dashboard/receive",
    icon: LockKeyhole,
    title: "Receiving money",
    description: "Learn why this concept cannot accept real deposits.",
  },
  {
    href: "/dashboard/transactions",
    icon: ReceiptText,
    title: "Activity & records",
    description: "Find and review illustrative account activity.",
  },
];

export default function HelpPage() {
  return (
    <div className="banking-page help-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">ORBIT SUPPORT</p>
          <h1>Help &amp; support</h1>
          <p>Find your way around the Orbit banking experience.</p>
        </div>
      </header>

      <section className="help-welcome-panel">
        <div className="help-welcome-copy">
          <span className="help-welcome-icon"><LifeBuoy aria-hidden="true" size={22} strokeWidth={1.8} /></span>
          <p className="banking-eyebrow">HERE TO HELP</p>
          <h2>Support for your Orbit experience</h2>
          <p>Choose a topic below to explore the right part of your account. Your current browser session stays active as you move around.</p>
        </div>
        <aside className="help-demo-note">
          <span><LockKeyhole aria-hidden="true" size={17} /></span>
          <div>
            <b>A private demo</b>
            <p>This is a fictional banking concept. No real accounts, payments, or support desk are connected.</p>
          </div>
        </aside>
      </section>

      <section className="help-topics-section" aria-labelledby="help-topics-heading">
        <div className="help-section-heading">
          <div>
            <p className="banking-eyebrow">BROWSE BY TOPIC</p>
            <h2 id="help-topics-heading">What do you need help with?</h2>
          </div>
          <span>6 TOPICS</span>
        </div>
        <div className="help-topic-grid">
          {helpTopics.map(({ href, icon: Icon, title, description }) => (
            <Link className="help-topic-card" href={href} key={href}>
              <span className="help-topic-icon"><Icon aria-hidden="true" size={19} strokeWidth={1.8} /></span>
              <span className="help-topic-copy">
                <b>{title}</b>
                <small>{description}</small>
              </span>
              <ArrowUpRight aria-hidden="true" className="help-topic-arrow" size={17} />
            </Link>
          ))}
        </div>
      </section>

      <aside className="help-real-support">
        <span className="help-real-support-icon"><LockKeyhole aria-hidden="true" size={19} /></span>
        <div>
          <p className="banking-eyebrow">FOR YOUR SECURITY</p>
          <h2>Need help with a real account?</h2>
          <p>Orbit is not a financial institution and cannot access real accounts. Contact your bank using the official number on your card or statement, and never share your password or verification codes here.</p>
        </div>
      </aside>
    </div>
  );
}
