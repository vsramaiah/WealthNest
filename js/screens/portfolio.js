import { esc, dateText } from '../formatters.js?v=1';
import { icon } from '../icons.js?v=115';
import { nextDueDate } from '../reminders.js';

function portfolioAllocationChart({ groupTotals, total, filter, masked, money }) {
  let offset = 0;
  const percentages = groupTotals.map(group => (total > 0 ? Math.max(0, group.value) / total * 100 : 0));
  const segments = groupTotals.map((group, index) => {
    const percent = percentages[index];
    const start = offset;
    offset += percent;
    return `<circle class="portfolio-donut-segment" cx="60" cy="60" r="46" fill="none" stroke="${group.color}" stroke-width="13" stroke-dasharray="${percent.toFixed(4)} ${(100 - percent).toFixed(4)}" stroke-dashoffset="${(-start).toFixed(4)}" transform="rotate(-90 60 60)" pathLength="100" data-allocation-filter="${esc(group.group)}" role="button" tabindex="0" aria-label="Show ${esc(group.group)}, ${percent.toFixed(1)} percent" aria-pressed="${filter === group.group}"><title>Show ${esc(group.group)}</title></circle>`;
  }).join('');
  const selected = groupTotals.find(group => group.group === filter);
  const centerTotal = selected?.value ?? total;

  return `<section class="card portfolio-allocation">
    <div class="portfolio-allocation-heading">
      <h2>Allocation by group</h2>
      <p>Tap a segment to filter</p>
    </div>
    <div class="portfolio-allocation-content">
      <div class="portfolio-donut-wrap">
        <svg class="portfolio-donut" viewBox="0 0 120 120" role="group" aria-label="Portfolio allocation by asset group">
          <circle class="portfolio-donut-track" cx="60" cy="60" r="46" fill="none" stroke-width="13"></circle>
          ${segments}
        </svg>
        <div class="portfolio-donut-center">
          <span>${esc(selected?.group || 'Portfolio')}</span>
          <strong class="money">${masked ? '•••' : money(centerTotal)}</strong>
        </div>
      </div>
      <div class="portfolio-allocation-legend">
        ${groupTotals.map((group, index) => `<button type="button" class="portfolio-allocation-item ${filter === group.group ? 'is-selected' : ''}" data-filter="${esc(group.group)}" aria-pressed="${filter === group.group}"><span class="portfolio-allocation-dot" style="background:${group.color}"></span><span class="portfolio-allocation-name">${esc(group.group)}</span><span class="portfolio-allocation-percent">${masked ? '•••' : `${percentages[index].toFixed(1)}%`}</span></button>`).join('')}
      </div>
    </div>
  </section>`;
}

export function renderPortfolio({
  categories,
  filter,
  masked,
  grouped,
  portfolioSummary,
  badge,
  money,
}) {
  const gs = grouped();
  const portfolioValue = gs.reduce((sum, g) => sum + g.value, 0);
  const positiveTotal = gs.reduce((sum, g) => sum + Math.max(0, g.value), 0);

  return `<div class="portfolio-screen">
    <section class="card portfolio-summary">
      <div class="row portfolio-summary-row">
        <div>
          <p class="muted">Total portfolio value</p>
          <div class="money big">${money(portfolioValue)}</div>
        </div>
        <span class="portfolio-group-count">${gs.filter(g => g.entries.length).length} groups</span>
      </div>
      <div class="chips portfolio-filters" aria-label="Filter asset groups">
        ${['All', 'Market', 'Fixed Income', 'Real Assets', 'Insurance'].map(x => `<button class="chip ${filter === x ? 'active' : ''}" data-filter="${x}" aria-pressed="${filter === x}">${x}</button>`).join('')}
      </div>
    </section>
    ${portfolioAllocationChart({ groupTotals: gs, total: positiveTotal, filter, masked, money })}
    ${gs.filter(g => filter === 'All' || filter === g.group).map(g => `<section class="card portfolio-group">
      <div class="portfolio-group-head">
        <span class="home-dot" style="background:${g.color}"></span>
        <h2>${g.group}</h2>
        <span class="portfolio-percent">${masked ? '•••' : positiveTotal > 0 ? (Math.max(0, g.value) / positiveTotal * 100).toFixed(1) + '%' : '0.0%'}</span>
        <strong class="money">${money(g.value)}</strong>
      </div>
      <div class="portfolio-rows">
        ${categories.filter(c => c[1] === g.group).map(c => {
          const entries = g.entries.filter(e => e.category === c[0]);
          if (!entries.length) return '';
          const summary = portfolioSummary(entries);
          return `<div class="line">${badge(c[0])}<div class="line-main"><strong>${c[0]}</strong></div><span class="money">${money(c[0] === 'LIC' ? summary.invested : summary.value)}</span><button class="plain" data-detail-category="${esc(c[0])}" aria-label="View ${esc(c[0])} details">${icon('chevron_right')}</button></div>`;
        }).join('') || '<p class="empty">No entries yet</p>'}
      </div>
    </section>`).join('')}
  </div>`;
}

export function renderCalendar({
  data,
  calendarOffset,
  badge,
  displayTransactionType,
  money,
}) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() + calendarOffset, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  const last = new Date(year, month + 1, 0).getDate();
  const key = day => `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const start = key(1);
  const end = key(last);

  const reminders = data.settings.reminders
    ? [
      ...data.accounts.filter(a => a.status !== 'CLOSED').map(a => ({ ...a, next: nextDueDate(a.dueDate, a.frequency || 'once', start, a.endDate || '', a.scheduleDay), category: a.category })),
      ...data.reminders.filter(r => !r.completed).map(r => ({ ...r, name: r.name || r.title, category: r.category || 'Stocks', next: r.dueDate })),
    ].filter(a => a.next && a.next <= end)
    : [];

  const entries = data.entries.filter(e => e.date >= start && e.date <= end);

  return `<section class="card">
    <div class="row">
      <button class="plain" data-calendar="-1" aria-label="Previous month">${icon('chevron_left')}</button>
      <h2>${first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h2>
      <button class="plain" data-calendar="1" aria-label="Next month">${icon('chevron_right')}</button>
    </div>
    <div class="calendar-grid">
      ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<span class="muted">${d}</span>`).join('')}
      ${'<span></span>'.repeat(first.getDay())}
      ${Array.from({ length: last }, (_, i) => {
        const d = key(i + 1);
        const count = entries.filter(e => e.date === d).length + reminders.filter(a => a.next === d).length;
        return `<span class="calendar-day ${count ? 'has-events' : ''}">${i + 1}${count ? `<small>${count}</small>` : ''}</span>`;
      }).join('')}
    </div>
  </section>
  <section class="card">
    <h2>Due dates</h2>
    ${reminders.map(a => `<div class="line">${badge(a.category)}<div class="line-main"><strong>${esc(a.name)}</strong><span class="muted">${dateText(a.next)}</span></div><span class="money">${money(a.amount)}</span></div>`).join('') || '<p class="empty">No reminders this month.</p>'}
  </section>
  <section class="card">
    <h2>Transactions</h2>
    ${entries.map(e => `<div class="line">${badge(e.category)}<div class="line-main"><strong>${esc(e.title)}</strong><span class="muted">${dateText(e.date)} | ${esc(displayTransactionType(e))}</span></div><span class="money transaction-type-label" data-type="${esc(e.type)}">${money(e.amount)}</span></div>`).join('') || '<p class="empty">No transactions this month.</p>'}
  </section>`;
}
