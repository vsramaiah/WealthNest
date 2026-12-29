import { ascendingLedger, icon } from '../icons.js?v=119';

export function welcome() {
  return `<section class="welcome-screen">
    <div class="welcome-shell">
      <div class="welcome-hero">
        <div class="welcome-brand-row">
          <span class="welcome-brand-badge">${ascendingLedger}</span>
          <span class="welcome-brand-name">Wealth<span>Nest</span></span>
        </div>
        <h1>Track. Invest. Grow.</h1>
        <p class="welcome-subtitle">A private investment tracker that lives on your device.</p>
      </div>

      <div class="welcome-action-card">
        <button type="button" class="welcome-action-btn is-primary" data-action="get-started">
          <span class="welcome-action-icon">${icon('circle_plus')}</span>
          <span class="welcome-action-copy">
            <strong>Start fresh</strong>
            <small>Set up a new private tracker</small>
          </span>
          <span class="welcome-action-arrow">${icon('arrow_forward')}</span>
        </button>
        <button type="button" class="welcome-action-btn is-secondary" data-action="restore">
          <span class="welcome-action-icon">${icon('restore')}</span>
          <span class="welcome-action-copy">
            <strong>Restore a backup</strong>
            <small>Load a WealthNest backup file</small>
          </span>
          <span class="welcome-action-arrow">${icon('arrow_forward')}</span>
        </button>
        <input id="restore-file" type="file" accept="application/json" hidden>
      </div>

      <div class="welcome-features" role="list">
        <div class="welcome-feature-row" role="listitem">
          <span class="welcome-feature-icon is-green">${icon('lock')}</span>
          <div>
            <strong>Private by design</strong>
            <small>No account, no tracking. Your data stays on this device.</small>
          </div>
        </div>
        <div class="welcome-feature-row" role="listitem">
          <span class="welcome-feature-icon is-blue">${icon('pie_chart')}</span>
          <div>
            <strong>Portfolio insights</strong>
            <small>See your asset allocation and monthly net worth.</small>
          </div>
        </div>
        <div class="welcome-feature-row" role="listitem">
          <span class="welcome-feature-icon is-indigo">${icon('event_available')}</span>
          <div>
            <strong>Everything in one place</strong>
            <small>Stocks, mutual funds, FD, RD, PPF, EPFO, LIC and more.</small>
          </div>
        </div>
      </div>

      <aside class="welcome-backup-note">
        ${icon('info')}
        <p>Clearing your browser data erases WealthNest. Export a backup regularly to keep your records safe.</p>
      </aside>
      <p class="welcome-footer">v2.1.0 · Built by <strong>VISIRA</strong></p>
    </div>
  </section>`;
}
