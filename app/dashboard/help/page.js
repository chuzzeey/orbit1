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
    description: "Review transfer options and bill payment steps.",
  },
  {
    href: "/dashboard/receive",
    icon: LockKeyhole,
    title: "Receiving money",
    description: "Review the available ways to receive funds.",
  },
  {
    href: "/dashboard/transactions",
    icon: ReceiptText,
    title: "Activity & records",
    description: "Review recent transactions and account activity.",
  },
];

export default function HelpPage() {
  return (
    <div className="banking-page help-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">ORBIT SUPPORT</p>
          <h1>Help &amp; support</h1>
          <p>Find guidance for managing your accounts and activity.</p>
        </div>
      </header>

      <section className="help-welcome-panel">
        <div className="help-welcome-copy">
          <span className="help-welcome-icon"><LifeBuoy aria-hidden="true" size={22} strokeWidth={1.8} /></span>
          <p className="banking-eyebrow">HERE TO HELP</p>
          <h2>Support for your Orbit experience</h2>
          <p>Browse guidance for your profile, accounts, payments, and recent activity.</p>
        </div>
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

    </div>
  );
}
