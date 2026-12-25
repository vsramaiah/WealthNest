import { esc, dateText, today } from '../formatters.js?v=1';
import { icon } from '../icons.js?v=115';

export function renderHome({
  data,
  masked,
  totals,
  grouped,
  due,
  money,
  badge,
  valuationHistory,
  maturityRadar,
}) {
  const t = totals();
  const gs = grouped();
  const upcoming = due();
  const portfolioValue = gs.reduce((sum, g) => sum + g.value, 0);
  const positiveTotal = gs.reduce((sum, g) => sum + Math.max(0, g.value), 0);

  return `<div class="home-screen">
    <div class="home-greeting">
      <div class="home-greeting-title">
        <h1>Hi, ${esc(data.name)}</h1>
        <button class="home-edit" data-action="name" aria-label="Edit display name">${icon('edit')}</button>
      </div>
      <p>Your private wealth overview.</p>
    </div>

    <section class="card hero home-hero">
      <div class="row">
        <span>PORTFOLIO VALUE</span>
        <button class="home-visibility" data-action="mask" aria-label="${masked ? 'Show' : 'Hide'} portfolio values" aria-pressed="${masked}">${icon(masked ? 'visibility_off' : 'visibility')}</button>
      </div>
      <div class="money home-total">${money(portfolioValue)}</div>
      <p class="home-hero-caption">${data.entries.length} entries | ${gs.filter(g => g.entries.length).length} asset groups</p>
      <div class="stats">
        <div class="stat"><span>Total invested</span><strong class="money">${money(t.invested)}</strong></div>
        <div class="stat"><span>Next due date</span><strong class="home-date">${upcoming[0] ? dateText(upcoming[0].dueDate) : '—'}</strong></div>
      </div>
    </section>

    <section class="card home-card">
      <div class="row home-card-header">
        <div>
          <h2>Asset allocation</h2>
          <p>Distribution across 4 groups</p>
        </div>
        <button class="home-pill" data-screen="portfolio">View all</button>
      </div>
      <div class="home-allocation-bar" aria-label="Asset allocation">${gs.filter(g => g.value > 0).map(g => `<span style="flex-grow:${g.value};background:${g.color}"></span>`).join('')}</div>
      ${gs.map(g => {
        const pct = masked ? '•••' : positiveTotal > 0 ? (Math.max(0, g.value) / positiveTotal * 100).toFixed(1) + '%' : '0.0%';
        const isEmpty = g.entries.length === 0;
        const inner = `<span class="home-dot" style="background:${g.color}"></span><div class="line-main"><strong>${g.group}</strong><span>${isEmpty ? 'Tap to add' : `${g.entries.length} entries`}</span></div><div class="right"><strong class="money">${money(g.value)}</strong><div class="home-percent">${pct}</div></div>`;
        return isEmpty
          ? `<button type="button" class="home-allocation-row is-empty" data-screen="add" aria-label="Add ${g.group} investment">${inner}</button>`
          : `<div class="home-allocation-row">${inner}</div>`;
      }).join('')}
    </section>

    <section class="card home-card home-valuation-card">
      <div class="row home-card-header">
        <div>
          <h2>Monthly net worth</h2>
          <p>Recorded snapshots | Invested vs current value</p>
        </div>
        ${data.valuations.length ? '<button class="home-pill" data-screen="valuation">Update valuation</button>' : ''}
      </div>
      ${valuationHistory()}
    </section>

    ${maturityRadar()}

    <section class="card home-card">
      <div class="row home-card-header">
        <h2>Upcoming due dates</h2>
        <span class="home-pill">${upcoming.length} Due</span>
      </div>
      ${(() => {
        if (!upcoming.length) return `<div class="home-empty"><span class="home-empty-icon">${icon('event_available')}</span><strong>No upcoming due dates</strong><p>Add a SIP or maturity date to an account to track reminders here.</p></div>`;
        const renderDueRow = a => `<div class="line">${badge(a.category)}<div class="line-main"><strong>${esc(a.name)}</strong><span class="muted">${dateText(a.dueDate)}</span></div><div class="home-due-value"><span class="money">${a.amount === '' || a.amount == null ? '' : money(a.amount)}</span><span class="home-due-status ${a.dueDate < today() ? 'is-overdue' : ''}">${a.dueDate < today() ? 'Overdue' : 'Upcoming'}</span></div></div>`;
        const preview = upcoming.slice(0, 4).map(renderDueRow).join('');
        if (upcoming.length <= 4) return preview;
        return `${preview}<details class="home-due-more"><summary><span class="home-due-more-open">See all (${upcoming.length})</span><span class="home-due-more-close">Show less</span></summary>${upcoming.slice(4).map(renderDueRow).join('')}</details>`;
      })()}
    </section>
  </div>`;
}
