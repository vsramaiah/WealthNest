import { esc, dateText, today } from '../formatters.js?v=1';
import { ascendingLedger, icon } from '../icons.js?v=119';

export function renderSettings({
  data,
  categories,
  settingsPage,
  editingReminderId,
  backupDirectory,
  backupStatusKey,
  backupDue,
  supportsBackupFolder,
  money,
}) {
  const header = (ic, title) => `<div class="settings-card-head"><span>${icon(ic)}</span><h2>${title}</h2></div>`;
  const rowIcon = ic => `<span class="settings-row-icon">${icon(ic)}</span>`;
  const lastBackup = localStorage.getItem(backupStatusKey);
  const lastBackupDate = lastBackup ? new Date(lastBackup) : null;
  const pad2 = n => String(n).padStart(2, '0');
  const lastBackupText = lastBackupDate && !Number.isNaN(lastBackupDate.getTime())
    ? `${pad2(lastBackupDate.getDate())}/${pad2(lastBackupDate.getMonth() + 1)}/${lastBackupDate.getFullYear()}, ${pad2(lastBackupDate.getHours())}:${pad2(lastBackupDate.getMinutes())}:${pad2(lastBackupDate.getSeconds())}`
    : 'Never';

  if (settingsPage === 'reminders') {
    const editing = data.reminders.find(r => r.id === editingReminderId);
    const activeCount = data.reminders.filter(r => !r.completed).length;
    const frequencyOptions = [
      ['once', 'One time'],
      ['weekly', 'Weekly'],
      ['monthly', 'Monthly'],
      ['quarterly', 'Quarterly'],
      ['half-yearly', 'Half-yearly'],
      ['yearly', 'Yearly'],
    ];

    const listHtml = data.reminders.length
      ? data.reminders
        .slice()
        .sort((a, b) => Number(Boolean(a.completed)) - Number(Boolean(b.completed)) || (a.dueDate || '').localeCompare(b.dueDate || ''))
        .map(r => {
          const next = r.completed ? null : r.dueDate;
          const overdue = !r.completed && r.dueDate < today();
          const frequency = r.frequency === 'once' ? 'One time' : r.frequency || 'One time';
          const amount = r.amount !== '' && r.amount != null ? money(r.amount) : '';
          return `<article class="reminder-row ${r.completed ? 'is-complete' : ''}">
            <div class="reminder-entry-summary">
              <span class="reminder-entry-icon">${icon('event_available')}</span>
              <div class="reminder-copy">
                <strong>${esc(r.name)}</strong>
                <span>${dateText(r.dueDate)} | ${esc(r.category || 'Reminder only')} | ${esc(frequency)}</span>
              </div>
              <div class="reminder-entry-value">
                ${amount ? `<strong>${amount}</strong>` : ''}
                <span class="reminder-status ${r.completed ? 'is-complete' : overdue ? 'is-overdue' : ''}">${r.completed ? 'Completed' : overdue ? 'Overdue' : 'Upcoming'}</span>
              </div>
            </div>
            <div class="reminder-actions">
              ${!r.completed && next ? `<button class="reminder-action reminder-action-done" data-reminder-done="${esc(r.id)}">${icon('check_circle')}<span>Mark done</span></button>${r.frequency !== 'once' ? `<button class="reminder-action reminder-action-skip" data-reminder-skip="${esc(r.id)}">${icon('skip_next')}<span>Skip</span></button>` : ''}` : ''}
              <button class="reminder-action reminder-action-edit" data-reminder-edit="${esc(r.id)}">${icon('edit')}<span>Edit</span></button>
              <button class="reminder-action reminder-action-delete" data-reminder-delete="${esc(r.id)}">${icon('delete')}<span>Delete</span></button>
            </div>
          </article>`;
        }).join('')
      : '<p class="reminders-empty">No reminders yet. Add one above.</p>';

    return `<div class="reminders-page">
      <section class="settings-card reminders-editor">
        <div class="settings-card-body reminders-form-body">
          <p class="reminders-help">Reminders help you keep track of dates. They never create transactions automatically.</p>
          <form class="reminder-form" id="reminder-form">
            <label class="reminder-name-field">Reminder name<input name="name" maxlength="100" placeholder="e.g. Monthly SIP contribution" required value="${esc(editing?.name || '')}"></label>
            <label>Next due date<input name="dueDate" type="date" required value="${esc(editing?.dueDate || '')}"></label>
            <label>Repeats<select name="frequency">${frequencyOptions.map(([v, l]) => `<option value="${v}" ${(editing?.frequency || 'monthly') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
            <label>Category (optional)<select name="category"><option value="">No category</option>${categories.map(([name]) => `<option value="${esc(name)}" ${editing?.category === name ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>
            <label>Amount (₹)<input name="amount" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Optional for reminders" value="${esc(editing?.amount ?? '')}"></label>
            <div class="reminder-form-actions">
              <button class="primary" type="submit">${icon('event_available')}<span>${editingReminderId ? 'Save changes' : 'Add Reminder'}</span></button>
              ${editingReminderId ? '<button class="settings-action" type="button" data-reminder-cancel>Cancel</button>' : ''}
            </div>
          </form>
        </div>
      </section>
      <section class="settings-card scheduled-reminders">
        <div class="reminders-list-header">
          <h2>Scheduled Reminders</h2>
          <span class="reminders-count">${activeCount} active</span>
        </div>
        <div class="reminders-list-body">${listHtml}</div>
      </section>
    </div>`;
  }

  if (settingsPage === 'backup') {
    return `<section class="settings-card backup-page">
      ${header('cloud_sync', 'Backup & Restore')}
      <div class="settings-card-body backup-page-body">
        <div class="backup-last-status"><strong>Last backup:</strong><span>${esc(lastBackupText)}</span></div>
        <div class="backup-folder-card">
          <strong>Backup folder: ${backupDirectory ? esc(backupDirectory.name) : 'Not selected'}</strong>
          <div class="backup-folder-actions">
            ${supportsBackupFolder()
              ? `<button class="settings-action" data-action="choose-backup-folder">${backupDirectory ? 'Change folder' : 'Choose folder'}</button>${backupDirectory ? '<button class="settings-action backup-forget-folder" data-action="forget-backup-folder">Forget</button>' : ''}`
              : "<small>Backups use this browser's download location.</small>"}
          </div>
        </div>
        <div class="backup-actions-grid">
          <article class="backup-action-card">
            <span class="backup-action-icon backup-download-icon">${icon('database')}</span>
            <h3>Backup</h3>
            <p>Download a complete snapshot of your WealthNest data.</p>
            <button class="backup-action-button backup-download-button" data-action="backup">${icon('download')}<span>Download</span></button>
          </article>
          <article class="backup-action-card">
            <span class="backup-action-icon backup-restore-icon">${icon('restore')}</span>
            <h3>Restore</h3>
            <p>Load a saved snapshot to restore your WealthNest records.</p>
            <button class="backup-action-button backup-restore-button" data-action="restore">${icon('upload')}<span>Import</span></button>
          </article>
        </div>
        <input id="restore-file" type="file" accept="application/json" hidden>
      </div>
    </section>`;
  }

  if (settingsPage === 'csv') {
    const exportTypes = [
      ['Buy', 'Buy'],
      ['Sell', 'Sell'],
      ['SIP', 'SIP'],
      ['Lumpsum', 'Lumpsum'],
      ['Dividends', 'Dividends'],
      ['Deposit', 'Deposit'],
      ['Contribution', 'Contribution (EPFO Deposit)'],
      ['Interest', 'Interest'],
      ['Premium', 'Premium'],
      ['Maturity', 'Maturity'],
      ['Withdrawal', 'Withdrawal'],
      ['Rent', 'Rent'],
    ];

    return `<section class="settings-card export-page">
      ${header('table_view', 'Export Options')}
      <div class="settings-card-body export-card-body">
        <div class="settings-export-period">
          <span>${icon('event_available')}<strong>Period</strong></span>
          <select id="export-period">
            <option value="all">All transactions</option>
            <option value="this-month">This month</option>
            <option value="last-month">Last month</option>
            <option value="3m">Last 3 months</option>
            <option value="custom">Custom range</option>
          </select>
        </div>
        <div class="settings-export-dates" id="export-custom-range" hidden>
          <label>From<input id="export-start" type="date"></label>
          <label>To<input id="export-end" type="date"></label>
        </div>
        <div class="export-filters-grid">
          <label><span>${icon('category')}Category</span><select id="export-category"><option value="">All categories</option>${categories.map(([name]) => `<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select></label>
          <label><span>${icon('category_ppf')}Account</span><select id="export-account"><option value="">All accounts</option>${data.accounts.map(a => `<option value="${esc(a.id)}">${esc(a.name)}</option>`).join('')}</select></label>
        </div>
        <h3 class="export-types-title">Include transactions</h3>
        <details class="export-types-dropdown">
          <summary><span>Choose transaction types</span><span class="export-types-selected" id="export-types-selected">All types</span>${icon('chevron_right')}</summary>
          <div class="export-type-choices">${exportTypes.map(([type, label]) => `<label class="export-type-choice"><input class="export-type-check" type="checkbox" value="${esc(type)}"><span>${esc(label)}</span></label>`).join('')}</div>
        </details>
        <div class="export-submit-row">
          <span class="export-selection-summary">${icon('table_view')}<span id="export-selection-label">CSV | 0 types selected</span></span>
          <button class="settings-action settings-export-button" data-action="csv">${icon('download')}<span>Export CSV</span></button>
        </div>
      </div>
    </section>`;
  }

  return `<button class="settings-navigation-card" data-settings-page="reminders"><span class="settings-navigation-icon">${icon('tune')}</span><span class="settings-navigation-copy"><strong>Reminders</strong><small>Show upcoming dates in the app</small></span>${icon('chevron_right')}</button>
    <button class="settings-navigation-card" data-settings-page="backup"><span class="settings-navigation-icon">${icon('cloud_sync')}</span><span class="settings-navigation-copy"><strong>Device Backup</strong><small>Backup &amp; restore local JSON data</small></span>${backupDue ? '<span class="settings-backup-dot" aria-label="Backup recommended" title="Backup recommended"></span>' : ''}${icon('chevron_right')}</button>
    <button class="settings-navigation-card" data-settings-page="csv"><span class="settings-navigation-icon">${icon('table_view')}</span><span class="settings-navigation-copy"><strong>Export CSV</strong><small>Filter transactions and choose a date range</small></span>${icon('chevron_right')}</button>
    <section class="settings-card">${header('lock', 'Security')}<div class="settings-card-body"><div class="settings-row"><div class="settings-row-copy"><strong>App Lock</strong><span>Enable a 4-digit PIN for an additional layer of on-device access protection. Does not encrypt stored data or backups.</span></div><input class="settings-toggle" type="checkbox" data-setting="lock" aria-label="App Lock" ${data.settings.lock ? 'checked' : ''}></div></div></section>
    <section class="settings-card">${header('info', 'About')}<div class="settings-card-body"><div class="settings-about-brand"><span class="settings-brand-mark">${ascendingLedger}</span><div><strong>WealthNest</strong><p>A private offline personal investment tracker for manual holdings, accounts, and due dates.</p></div></div><div class="settings-row settings-about-row">${rowIcon('install_app')}<div class="settings-row-copy"><strong>Install WealthNest</strong><span>Add this app to this device for quick access.</span></div><button class="settings-install" data-action="install-app">Install App</button></div><div class="settings-row settings-about-row settings-version-row">${rowIcon('smartphone')}<div class="settings-row-copy"><strong>App Version</strong><span>Current installed build for this device.</span></div><span class="settings-version">v2.1.0</span></div></div></section>
    <section class="settings-card">${header('admin_panel_settings', 'Data & Privacy')}<div class="settings-card-body"><div class="settings-row settings-about-row">${rowIcon('delete_forever')}<div class="settings-row-copy"><strong>Clear Local Data</strong><span>Remove WealthNest data stored on this device. This cannot be undone.</span></div><button class="settings-clear" data-action="clear-local-data">Clear</button></div></div></section>
    <section class="settings-local-banner"><span>${icon('verified_user')}</span><strong>Data stored locally</strong></section>
    <div class="settings-footer-pill">Built with ${icon('favorite')} by <strong>VISIRA</strong></div>`;
}
