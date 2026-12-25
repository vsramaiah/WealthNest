import { esc } from '../formatters.js?v=1';
import { icon } from '../icons.js?v=115';

const $ = selector => document.querySelector(selector);

let undoToastTimer = null;
let undoToastItems = [];
let activeAppDialogResolver = null;

function renderUndoToast() {
  clearTimeout(undoToastTimer);
  undoToastItems = undoToastItems.filter(item => item.expires > Date.now());
  const toast = $('.wn-undo-toast');
  if (!undoToastItems.length) {
    toast?.remove();
    undoToastTimer = null;
    return;
  }
  const latest = undoToastItems.at(-1);
  const node = toast || document.createElement('div');
  node.className = 'wn-undo-toast';
  node.setAttribute('role', 'status');
  node.setAttribute('aria-live', 'polite');
  node.innerHTML = `<span>${esc(undoToastItems.length > 1 ? `${undoToastItems.length} items deleted` : latest.message)}</span><button type="button" data-action="undo-delete" aria-label="Undo ${esc(latest.message.toLowerCase())}">Undo</button>`;
  if (!toast) document.body.append(node);
  const firstExpiry = Math.min(...undoToastItems.map(item => item.expires));
  undoToastTimer = setTimeout(renderUndoToast, Math.max(0, firstExpiry - Date.now()));
}

export function showUndoToast(message, undo) {
  undoToastItems.push({ message, undo, expires: Date.now() + 5000 });
  renderUndoToast();
}

export function clearUndoToasts() {
  clearTimeout(undoToastTimer);
  undoToastTimer = null;
  undoToastItems = [];
  $('.wn-undo-toast')?.remove();
}

export function undoDelete() {
  undoToastItems = undoToastItems.filter(item => item.expires > Date.now());
  const item = undoToastItems.pop();
  if (!item) {
    renderUndoToast();
    return;
  }
  renderUndoToast();
  item.undo();
}

export function closeAppDialog(result = false) {
  $('#app-dialog-overlay')?.remove();
  const resolve = activeAppDialogResolver;
  activeAppDialogResolver = null;
  resolve?.(result);
}

export function showAppDialog(message, { title = 'WealthNest', confirmLabel = 'OK', cancelLabel = '', destructive = false } = {}) {
  closeAppDialog(false);
  return new Promise(resolve => {
    activeAppDialogResolver = resolve;
    const cancelButton = cancelLabel
      ? `<button type="button" class="app-dialog-cancel" data-action="app-dialog-cancel">${esc(cancelLabel)}</button>`
      : '';
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div class="app-dialog-overlay" id="app-dialog-overlay"><section class="app-dialog" role="alertdialog" aria-modal="true" aria-labelledby="app-dialog-title" aria-describedby="app-dialog-message"><h2 id="app-dialog-title">${esc(title)}</h2><p id="app-dialog-message">${esc(String(message)).replace(/\n/g, '<br>')}</p><div class="app-dialog-actions">${cancelButton}<button type="button" class="app-dialog-confirm${destructive ? ' is-destructive' : ''}" data-action="app-dialog-confirm">${esc(confirmLabel)}</button></div></section></div>`,
    );
    $('#app-dialog-overlay [data-action="app-dialog-confirm"]')?.focus();
  });
}

export function showAppMessage(message, title = 'WealthNest') {
  return showAppDialog(message, { title });
}

export function showAppConfirm(message, title = 'Please confirm') {
  return showAppDialog(message, { title, confirmLabel: 'Continue', cancelLabel: 'Cancel' });
}

export function closeNameDialog() {
  $('#name-dialog-overlay')?.remove();
}

export function showNameDialog(currentName = '') {
  if ($('#name-dialog-overlay')) return;
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="name-dialog-overlay" id="name-dialog-overlay"><section class="name-dialog" role="dialog" aria-modal="true" aria-labelledby="name-dialog-title"><button class="name-dialog-close" type="button" data-action="cancel-name-dialog" aria-label="Close">×</button><h2 id="name-dialog-title">Display name</h2><p>Choose the name WealthNest uses to greet you.</p><form id="name-dialog-form"><label for="name-dialog-input">Name</label><input id="name-dialog-input" name="name" type="text" maxlength="80" autocomplete="nickname" value="${esc(currentName)}" required><div class="name-dialog-actions"><button class="name-dialog-cancel" type="button" data-action="cancel-name-dialog">Cancel</button><button class="name-dialog-save" type="submit">Save</button></div></form></section></div>`,
  );
  $('#name-dialog-input')?.focus();
}

export function showLockSetupDialog() {
  if ($('#lock-setup-overlay')) return;
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="lock-setup-overlay" id="lock-setup-overlay"><section class="lock-setup-dialog" role="dialog" aria-modal="true" aria-labelledby="lock-setup-title"><button class="lock-setup-close" type="button" data-action="cancel-lock-setup" aria-label="Close">×</button><span class="lock-setup-badge">${icon('lock')}</span><h2 id="lock-setup-title">Set your App Lock PIN</h2><p>Choose a 4-digit PIN to protect access to WealthNest.</p><form id="lock-setup-form"><label for="lock-setup-pin">4-digit PIN<input id="lock-setup-pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="••••" autocomplete="new-password" required></label><label for="lock-setup-confirm">Confirm PIN<input id="lock-setup-confirm" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="••••" autocomplete="new-password" required></label><p class="lock-setup-error" id="lock-setup-error" role="alert"></p><div class="lock-setup-actions"><button type="button" class="settings-lock-now" data-action="cancel-lock-setup">Cancel</button><button class="settings-save-pin">Save PIN &amp; Enable</button></div></form></section></div>`,
  );
  $('#lock-setup-pin')?.focus();
}
