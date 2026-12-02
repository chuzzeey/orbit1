"use client";

import { AnimatedCardStack, AppIcon } from "../dashboard-components";
import { useDashboard } from "../dashboard-context";
import { maskAccountSuffix } from "../dashboard-data";
import ScrollReveal from "../../scroll-reveal";

export default function CardsPage() {
  const { cardLocked, setCardLocked, user } = useDashboard();

  return (
    <div className="banking-page cards-page">
      <header className="banking-page-heading">
        <div>
          <p className="banking-eyebrow">CARDS</p>
          <h1>Your card</h1>
          <p>Card design and controls available in this concept.</p>
        </div>
      </header>

      <div className="cards-page-grid">
        <section className="overview-card-gallery cards-page-preview" aria-label="Animated Orbit card styles" data-reveal="scale">
          <div className="overview-card-gallery-heading">
            <div><p className="banking-eyebrow">CARD EXPLORER</p><b>Discover your card style</b></div>
            <span>4 STYLES</span>
          </div>
          <AnimatedCardStack className="cards-page-card-stack" locked={cardLocked} user={user} />
          <p className="cards-page-caption">Fictional card designs · no card has been issued</p>
        </section>

        <section className="banking-panel card-controls-panel" data-reveal="right">
          <p className="banking-eyebrow">CARD CONTROLS</p>
          <h2>Manage card display</h2>
          <p>Try the lock interaction. This changes only the card illustration in this browser.</p>
          <div className="card-control-row">
            <span className="card-control-icon"><AppIcon name={cardLocked ? "lock" : "unlock"} size={18} /></span>
            <span><b>Card lock</b><small>{cardLocked ? "Display is locked" : "Display is unlocked"}</small></span>
            <button aria-pressed={cardLocked} className={cardLocked ? "card-toggle active" : "card-toggle"} onClick={() => setCardLocked((locked) => !locked)} type="button">
              <span />
              <span className="visually-hidden">{cardLocked ? "Unlock card display" : "Lock card display"}</span>
            </button>
          </div>
          <div className="card-preview-disclosure"><AppIcon name="help" size={16} /><p>No card number, expiry date, security code, network, or payment controls are connected to the illustration.</p></div>
        </section>
      </div>

      <section className="banking-panel card-details-panel" data-reveal="up">
        <div className="banking-panel-heading">
          <div><p className="banking-eyebrow">CARD DETAILS</p><h2>Linked account</h2></div>
        </div>
        <dl>
          <div data-reveal="left" data-reveal-delay="1"><dt>Card type</dt><dd>Debit concept</dd></div>
          <div data-reveal="left" data-reveal-delay="2"><dt>Cardholder</dt><dd>{user}</dd></div>
          <div data-reveal="left" data-reveal-delay="3"><dt>Account</dt><dd>Everyday checking · {maskAccountSuffix("2048")}</dd></div>
          <div data-reveal="left" data-reveal-delay="4"><dt>Card status</dt><dd>{cardLocked ? "Display locked" : "Illustration only"}</dd></div>
        </dl>
      </section>
      <ScrollReveal />
    </div>
  );
}
