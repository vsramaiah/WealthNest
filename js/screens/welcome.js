import { ascendingLedger, icon } from '../icons.js?v=115';

export function welcome() {
  return `<section class="welcome-screen">
    <div class="welcome-top">
      <div class="welcome-logo-wrap">
        <div class="welcome-logo-glow" aria-hidden="true"></div>
        <div class="welcome-logo-card">${ascendingLedger}</div>
      </div>
      <h1>Wealth<span>Nest</span></h1>
      <p class="welcome-subtitle">Track your investments, accounts, and due dates — privately on your device.</p>
    </div>

    <div class="welcome-features" role="list">
      <div class="welcome-feature-card" role="listitem">
        <span class="welcome-feature-icon">${icon('pie_chart')}</span>
        <div>
          <strong>All investments in one place</strong>
          <small>Stocks, Mutual Funds, FD, RD, PPF, EPFO, LIC &amp; more</small>
        </div>
      </div>
      <div class="welcome-feature-card" role="listitem">
        <span class="welcome-feature-icon">${icon('verified_user')}</span>
        <div>
          <strong>100% private &amp; offline</strong>
          <small>Stored only on your device with JSON backup &amp; PIN lock</small>
        </div>
      </div>
      <div class="welcome-feature-card" role="listitem">
        <span class="welcome-feature-icon">${icon('event_available')}</span>
        <div>
          <strong>Never miss a due date</strong>
          <small>Track SIPs, premiums, and maturity reminders effortlessly</small>
        </div>
      </div>
    </div>

    <div class="welcome-actions">
      <button class="welcome-cta" data-action="get-started"><span>Get started</span>${icon('chevron_right')}</button>
      <p class="welcome-footer">Track. Invest. Grow.</p>
    </div>
  </section>`;
}
