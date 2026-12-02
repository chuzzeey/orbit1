import Navigation from "./navigation";
import ScrollReveal from "./scroll-reveal";

export default function Home() {
  return (
    <>
      <ScrollReveal />
      <a className="skip-link" href="#main">Skip to content</a>
      <Navigation />

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-inner">
            <div className="hero-copy">
              <p className="eyebrow"><span className="eyebrow-dot" /> A brighter way to bank</p>
              <h1 id="hero-title">A little more room to <span>breathe.</span></h1>
              <p className="hero-description">
                Everyday money tools, thoughtfully brought together. So you can spend with confidence
                and make space for what’s next.
              </p>
              <div className="hero-actions">
                <a className="button button-dark" href="/login">
                  See what’s possible
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>
                </a>
                <a className="text-link" href="#everyday">Take a look around</a>
              </div>
              <div className="hero-note">
                <span className="note-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" /></svg>
                </span>
                <span>Clear choices. No money jargon.</span>
              </div>
            </div>

            <div className="hero-art" aria-label="Illustration of the Orbit app and a payment card">
              <div className="sun-orbit orbit-one" />
              <div className="sun-orbit orbit-two" />
              <div className="sun-disc" />
              <div className="spark spark-one">✳</div>
              <div className="spark spark-two">✦</div>
              <div className="spark spark-three">✳</div>

              <div className="phone">
                <div className="phone-camera" />
                <div className="phone-screen">
                  <div className="phone-status" aria-hidden="true">
                    <span>9:41</span>
                    <span className="status-icons">
                      <svg viewBox="0 0 16 12"><path d="M1 11h2V8H1zm4 0h2V6H5zm4 0h2V3H9zm4 0h2V1h-2z" /></svg>
                      <svg viewBox="0 0 16 12"><path d="M1.5 4.5a9.2 9.2 0 0 1 13 0M4 7a5.7 5.7 0 0 1 8 0m-5.4 2.6a2 2 0 0 1 2.8 0M8 11h.01" /></svg>
                      <svg viewBox="0 0 20 12"><rect x="1" y="1" width="16" height="10" rx="2" /><path d="M19 4v4" /><rect className="battery-level" x="3" y="3" width="11" height="6" rx="1" /></svg>
                    </span>
                  </div>
                  <div className="phone-topline">
                    <span className="mini-brand"><span className="mini-mark" /> orbit</span>
                    <span className="avatar">J</span>
                  </div>
                  <div className="phone-greeting-row">
                    <div>
                      <p className="phone-greeting">Good morning, Jamie</p>
                      <p className="phone-date">Tuesday, December 1</p>
                    </div>
                  </div>
                  <div className="balance-card">
                    <div className="balance-heading">
                      <p className="balance-label">EVERYDAY BALANCE</p>
                      <span className="balance-menu" aria-hidden="true">•••</span>
                    </div>
                    <p className="balance">$2,840<span>.65</span></p>
                    <div className="balance-caption"><span className="balance-trend">↗ 4.8%</span> <span>this month</span></div>
                    <div className="balance-chart" aria-hidden="true">
                      <svg viewBox="0 0 240 72" preserveAspectRatio="none">
                        <path className="chart-fill" d="M0 56C19 51 24 61 43 48s28 1 43-12 25 10 42-1 27-9 37-1 18 2 31-13 22-4 44-15v66H0Z" />
                        <path className="chart-line" d="M0 56C19 51 24 61 43 48s28 1 43-12 25 10 42-1 27-9 37-1 18 2 31-13 22-4 44-15" />
                      </svg>
                    </div>
                  </div>
                  <div className="activity-heading"><b>Recent activity</b><span>See all</span></div>
                  <div className="phone-activity">
                    <span className="activity-icon groceries">↗</span>
                    <span><b>Market Street</b><small>Today, 9:42 AM</small></span>
                    <strong>−$28.40</strong>
                  </div>
                  <div className="phone-activity">
                    <span className="activity-icon income">↓</span>
                    <span><b>Payday deposit</b><small>Yesterday, 8:16 AM</small></span>
                    <strong className="positive">+$1,240</strong>
                  </div>
                  <div className="phone-tabbar" aria-hidden="true">
                    <span className="tab-active"><i>⌂</i>Home</span>
                    <span><i>▤</i>Activity</span>
                    <span><i>⇄</i>Move</span>
                    <span><i>◯</i>Profile</span>
                  </div>
                </div>
              </div>

              <div className="payment-card">
                <div className="card-top">
                  <span className="card-brand">
                    <span className="mini-mark" aria-hidden="true" />
                    orbit
                  </span>
                  <span className="card-contactless" aria-hidden="true">)))</span>
                </div>
                <div className="card-chip" aria-hidden="true"><i /><i /><i /><i /><i /></div>
                <p className="card-number">•••• &nbsp; •••• &nbsp; •••• &nbsp; 2048</p>
                <div className="card-bottom"><span>JAMIE RIVERA</span><span>ORBIT&nbsp; DEBIT</span></div>
              </div>

              <div className="deposit-toast">
                <span className="deposit-icon" aria-hidden="true">↙</span>
                <span><b>Money just landed</b><small>Your deposit is here</small></span>
                <span className="toast-check" aria-hidden="true">✓</span>
              </div>
              <p className="art-caption">A clearer view of your money</p>
            </div>
          </div>
          <div className="hero-bottom">
            <span>Make today a little lighter</span>
            <span className="scroll-line" aria-hidden="true" />
            <span>Scroll to explore</span>
          </div>
        </section>

        <section className="intro section-pad" id="about">
          <div className="intro-label" data-reveal="left"><span>01</span> A fresh perspective</div>
          <div className="intro-content" data-reveal="right">
            <p className="eyebrow">Money is personal. Your tools should be, too.</p>
            <h2>Less financial fog.<br /><span>More forward motion.</span></h2>
            <p>
              Orbit brings the everyday pieces into one calm, considered place—so the small stuff
              feels simple, and the big stuff feels a little closer.
            </p>
          </div>
          <div className="intro-sun" aria-hidden="true" data-reveal="scale"><span>☼</span></div>
        </section>

        <section className="product-section section-pad" id="everyday">
          <div className="section-heading">
            <div data-reveal="left">
              <p className="eyebrow">Made for real life</p>
              <h2>Your money, in a<br /><span>more useful light.</span></h2>
            </div>
            <p data-reveal="right">One place to keep track, plan ahead, and make your next move on your terms.</p>
          </div>

          <div className="feature-grid">
            <article className="feature-card feature-card-lilac">
              <div className="feature-art spending-art" aria-hidden="true" data-reveal="scale">
                <div className="money-panel spending-panel">
                  <div className="panel-heading">
                    <div><span className="panel-label">Monthly spending</span><strong>$1,284.50</strong></div>
                    <span className="panel-pill">↓ 8.2%</span>
                  </div>
                  <div className="spend-chart">
                    <svg viewBox="0 0 300 82" preserveAspectRatio="none">
                      <path className="spend-area" d="M0 64C24 57 30 67 52 50s29-8 51-15 28 8 51-4 31-4 49 1 32-16 51-19 28-2 46-13v82H0Z" />
                      <path className="spend-line" d="M0 64C24 57 30 67 52 50s29-8 51-15 28 8 51-4 31-4 49 1 32-16 51-19 28-2 46-13" />
                    </svg>
                  </div>
                  <div className="spend-days"><span>1 Jun</span><span>8 Jun</span><span>15 Jun</span><span>Today</span></div>
                  <div className="spend-category">
                    <span className="category-icon">
                      <svg viewBox="0 0 16 16"><path d="M3 5.5h10l-.7 8H3.7l-.7-8Z" /><path d="M5.5 6V4a2.5 2.5 0 0 1 5 0v2" /></svg>
                    </span>
                    <span>Everyday purchases<small>24 transactions</small></span>
                    <b>$642</b>
                  </div>
                </div>
                <div className="spend-float">
                  <span className="spend-float-icon">✓</span>
                  <span>Budget on track</span>
                </div>
              </div>
              <div className="feature-text" data-reveal="up">
                <span className="feature-number">01 / Everyday</span>
                <h3>A little more in control.</h3>
                <p>See what’s coming in and going out, without digging through the details.</p>
                <a className="arrow-link" href="#how-it-works" aria-label="Learn about everyday money tools">Explore everyday tools</a>
              </div>
            </article>

            <article className="feature-card feature-card-peach" id="save">
              <div className="feature-art savings-art" aria-hidden="true" data-reveal="scale" data-reveal-delay="1">
                <div className="money-panel savings-panel">
                  <div className="panel-heading">
                    <div className="goal-label"><span className="panel-label">YOUR SAVINGS GOAL</span></div>
                    <span className="goal-menu">•••</span>
                  </div>
                  <div className="goal-name">A little getaway</div>
                  <div className="goal-amount"><strong>$2,450</strong><span>of $3,000</span></div>
                  <div className="goal-progress"><span /></div>
                  <div className="goal-progress-label"><span>82% there</span><span>+$250 this month</span></div>
                  <div className="goal-chart">
                    <span /><span /><span /><span /><span /><span /><span />
                    <small>Steady progress, one step at a time</small>
                  </div>
                </div>
              </div>
              <div className="feature-text" data-reveal="up" data-reveal-delay="1">
                <span className="feature-number">02 / Savings</span>
                <h3>Little steps add up.</h3>
                <p>Give your goals a place to grow with simple ways to put something aside.</p>
                <a className="arrow-link" href="#how-it-works" aria-label="Learn about savings tools">Explore savings tools</a>
              </div>
            </article>

            <article className="feature-card feature-card-green" id="borrow">
              <div className="feature-art planning-art" aria-hidden="true" data-reveal="scale" data-reveal-delay="2">
                <div className="money-panel plan-panel">
                  <div className="panel-heading">
                    <div><span className="panel-label">MONTHLY PLAN</span><strong className="plan-total">$4,560</strong></div>
                    <span className="panel-pill plan-pill">On track</span>
                  </div>
                  <div className="plan-summary"><span>Take-home income</span><b>This month</b></div>
                  <div className="plan-row">
                    <span className="plan-category-icon housing">⌂</span>
                    <span className="plan-category"><b>Home &amp; bills</b><small>$1,420 of $1,800</small></span>
                    <span className="plan-amount">$1,420</span>
                    <span className="plan-progress"><i className="plan-fill fill-home" /></span>
                  </div>
                  <div className="plan-row">
                    <span className="plan-category-icon living">◇</span>
                    <span className="plan-category"><b>Everyday</b><small>$620 of $900</small></span>
                    <span className="plan-amount">$620</span>
                    <span className="plan-progress"><i className="plan-fill fill-living" /></span>
                  </div>
                  <div className="plan-row">
                    <span className="plan-category-icon future">$</span>
                    <span className="plan-category"><b>Future you</b><small>$500 of $600</small></span>
                    <span className="plan-amount">$500</span>
                    <span className="plan-progress"><i className="plan-fill fill-future" /></span>
                  </div>
                </div>
              </div>
              <div className="feature-text" data-reveal="up" data-reveal-delay="2">
                <span className="feature-number">03 / Planning</span>
                <h3>Make a plan that fits.</h3>
                <p>Explore your options with clear information, built around your own priorities.</p>
                <a className="arrow-link" href="#how-it-works" aria-label="Learn about planning tools">Explore planning tools</a>
              </div>
            </article>
          </div>
        </section>

        <section className="quote-section section-pad" id="how-it-works">
          <div className="quote-spark" aria-hidden="true">✳</div>
          <p className="eyebrow" data-reveal="up">A better kind of money day</p>
          <h2 data-reveal="up" data-reveal-delay="1">Small moments.<br /><span>More peace of mind.</span></h2>
          <p className="quote-copy" data-reveal="up" data-reveal-delay="2">
            Know where you stand. Find your next step. Feel good about the choices you make along
            the way.
          </p>
          <a className="button button-light" href="/login" data-reveal="up" data-reveal-delay="3">
            Get to know Orbit
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" /></svg>
          </a>
          <div className="quote-rings" aria-hidden="true"><i /><i /><i /></div>
        </section>

        <section className="faq-section section-pad" id="faq">
          <div className="faq-intro" data-reveal="left">
            <p className="eyebrow">Good questions</p>
            <h2>Let’s clear<br /><span>things up.</span></h2>
            <p>A few helpful notes about this concept and the ideas behind it.</p>
          </div>
          <div className="faq-list">
            <details data-reveal="right">
              <summary>What is Orbit?</summary>
              <p>Orbit is a fictional financial-services concept created to showcase an original landing-page design. It is not a real bank or financial product.</p>
            </details>
            <details data-reveal="right" data-reveal-delay="1">
              <summary>Can I open an account here?</summary>
              <p>No. This interface does not collect personal information, open accounts, or provide banking services.</p>
            </details>
            <details data-reveal="right" data-reveal-delay="2">
              <summary>Is my money insured or protected?</summary>
              <p>There are no accounts or deposits in this concept. It makes no claim about deposit insurance or financial protections.</p>
            </details>
            <details data-reveal="right" data-reveal-delay="3">
              <summary>What types of accounts are available?</summary>
              <p>The page illustrates everyday banking, savings, and planning tools. These are design examples only; Orbit does not offer real accounts, credit cards, or loans.</p>
            </details>
            <details data-reveal="right" data-reveal-delay="4">
              <summary>Are there account fees or minimum balances?</summary>
              <p>No fees or minimums apply because there are no real products. Any balances or amounts shown are illustrative, not an offer or rate.</p>
            </details>
            <details data-reveal="right" data-reveal-delay="5">
              <summary>How can I contact customer support?</summary>
              <p>Orbit is a concept interface and has no customer-support team. The help and enquiries menu links to these FAQs only.</p>
            </details>
            <details data-reveal="right" data-reveal-delay="6">
              <summary>How does Orbit protect my information?</summary>
              <p>This interface does not collect or store personal or banking information. Please do not enter sensitive information on this page.</p>
            </details>
            <details data-reveal="right" data-reveal-delay="7">
              <summary>Are the balances and transactions real?</summary>
              <p>No. Names, balances, transactions, and savings goals shown in the illustrations are fictional information.</p>
            </details>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand-column" data-reveal="up">
            <div className="footer-brand-lockup">
              <a className="brand brand-footer" href="#" aria-label="Orbit home">
                <span className="brand-mini-mark" aria-hidden="true" />
                <span>orbit</span>
              </a>
              <span className="brand-slogan">Banking that keeps life moving.</span>
            </div>
            <p className="footer-brand-copy">A clearer way to manage everyday money, built around life as it happens.</p>
            <a className="footer-back" href="#">Back to top <span>↑</span></a>
          </div>

          <div className="footer-link-groups" data-reveal="up" data-reveal-delay="1">
            <div className="footer-link-group">
              <h2>Banking</h2>
              <a href="#everyday">Personal banking</a>
              <a href="#save">Savings</a>
              <a href="#borrow">Financial planning</a>
              <a href="/signup">Open an account</a>
            </div>
            <div className="footer-link-group">
              <h2>Help &amp; support</h2>
              <a href="#faq">Frequently asked questions</a>
              <a href="#faq">Contact &amp; enquiries</a>
              <a href="#faq">Privacy &amp; security</a>
              <a href="#faq">Accessibility</a>
            </div>
            <div className="footer-link-group">
              <h2>About Orbit</h2>
              <a href="#about">Our approach</a>
              <a href="#how-it-works">How it works</a>
              <a href="#faq">About this concept</a>
            </div>
          </div>

          <aside className="footer-location" data-reveal="scale" data-reveal-delay="2">
            <div className="footer-location-heading">
              <span className="footer-pin" aria-hidden="true">⌖</span>
              <div><span className="footer-label">LOCATIONS</span><h2>Branches &amp; ATMs</h2></div>
            </div>
            <p>US branch addresses, hours, and map details will be added here.</p>
            <div className="footer-map" aria-hidden="true">
              <span className="map-route map-route-one" />
              <span className="map-route map-route-two" />
              <span className="map-route map-route-three" />
              <span className="map-marker"><i /></span>
            </div>
            <span className="map-caption">Illustrative map · no real branch locations</span>
          </aside>
        </div>

        <div className="footer-disclaimer" data-reveal="up">
          Orbit is a fictional banking concept, not a financial institution. No accounts, support services, or branch locations are available.
        </div>
        <div className="footer-bottom" data-reveal="up" data-reveal-delay="1">
          <span>© 2026 Orbit concept</span>
          <div className="footer-legal">
            <a href="#faq">Privacy</a>
            <a href="#faq">Terms</a>
            <a href="#faq">Accessibility</a>
          </div>
          <span>Interface concept</span>
          <span className="footer-sun" aria-hidden="true">☼</span>
        </div>
      </footer>
    </>
  );
}
