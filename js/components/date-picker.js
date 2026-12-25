import { icon } from '../icons.js?v=115';
import { today } from '../formatters.js?v=1';

let activeDateInput = null;
let datePickerMonth = null;

export function isDatePickerOpen() {
  return Boolean(activeDateInput);
}

export function closeDatePicker() {
  document.querySelector('.wn-date-picker')?.remove();
  activeDateInput = null;
}

export function openDatePicker(input) {
  closeDatePicker();
  activeDateInput = input;

  const selected = input.value ? new Date(`${input.value}T00:00:00`) : new Date();
  datePickerMonth = new Date(selected.getFullYear(), selected.getMonth(), 1);

  const picker = document.createElement('div');
  picker.className = 'wn-date-picker';
  picker.setAttribute('role', 'dialog');
  picker.setAttribute('aria-label', 'Choose date');
  document.body.append(picker);

  const choose = value => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    closeDatePicker();
  };

  const draw = () => {
    const year = datePickerMonth.getFullYear();
    const month = datePickerMonth.getMonth();
    const first = new Date(year, month, 1);
    const days = new Date(year, month + 1, 0).getDate();
    const todayKey = today();
    const selectedKey = input.value;
    const monthTitle = first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }).toUpperCase();
    const minYear = Math.min(1990, year - 5);
    const maxYear = Math.max(new Date().getFullYear() + 30, year + 5);
    const monthOptions = Array.from({ length: 12 }, (_, m) => {
      const label = new Date(2026, m, 1).toLocaleDateString('en-IN', { month: 'short' });
      return `<option value="${m}" ${m === month ? 'selected' : ''}>${label}</option>`;
    }).join('');
    const yearOptions = Array.from({ length: maxYear - minYear + 1 }, (_, i) => {
      const y = minYear + i;
      return `<option value="${y}" ${y === year ? 'selected' : ''}>${y}</option>`;
    }).join('');
    const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => `<span>${day}</span>`).join('');
    const leadingBlanks = '<span class="wn-date-empty"></span>'.repeat(first.getDay());
    const dayButtons = Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return `<button type="button" data-date-value="${key}" class="${key === selectedKey ? 'is-selected' : ''} ${key === todayKey ? 'is-today' : ''}">${day}</button>`;
    }).join('');

    picker.setAttribute('aria-label', `Choose date, ${monthTitle}`);
    picker.innerHTML = `<div class="wn-date-picker-head"><div class="wn-date-selectors"><select data-date-month aria-label="Month">${monthOptions}</select><select data-date-year aria-label="Year">${yearOptions}</select></div><div class="wn-date-picker-nav"><button type="button" data-date-step="-1" aria-label="Previous month">${icon('chevron_left')}</button><button type="button" data-date-today>Today</button><button type="button" data-date-step="1" aria-label="Next month">${icon('chevron_right')}</button></div></div><div class="wn-date-picker-week">${weekDays}</div><div class="wn-date-picker-days">${leadingBlanks}${dayButtons}</div>`;
  };

  draw();

  const rect = input.getBoundingClientRect();
  const width = picker.offsetWidth || 340;
  picker.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - width - 8))}px`;
  picker.style.top = `${Math.min(rect.bottom + 6, innerHeight - 360)}px`;

  picker.addEventListener('change', event => {
    if (event.target.matches('[data-date-month]')) {
      datePickerMonth = new Date(datePickerMonth.getFullYear(), Number(event.target.value), 1);
      draw();
      return;
    }
    if (event.target.matches('[data-date-year]')) {
      datePickerMonth = new Date(Number(event.target.value), datePickerMonth.getMonth(), 1);
      draw();
    }
  });

  picker.addEventListener('click', event => {
    const step = event.target.closest('[data-date-step]');
    if (step) {
      datePickerMonth = new Date(datePickerMonth.getFullYear(), datePickerMonth.getMonth() + Number(step.dataset.dateStep), 1);
      draw();
      return;
    }
    if (event.target.closest('[data-date-today]')) {
      choose(today());
      return;
    }
    const day = event.target.closest('[data-date-value]');
    if (day) choose(day.dataset.dateValue);
  });
}

export function openMonthPicker(anchor, currentYear, currentMonth, onSelect) {
  closeDatePicker();
  activeDateInput = anchor;

  let viewYear = currentYear;
  const now = new Date();
  const picker = document.createElement('div');
  picker.className = 'wn-date-picker wn-month-picker';
  picker.setAttribute('role', 'dialog');
  picker.setAttribute('aria-label', 'Choose month');
  document.body.append(picker);

  const choose = (year, month) => {
    closeDatePicker();
    onSelect(year, month);
  };

  const draw = () => {
    const minYear = Math.min(1990, viewYear - 5);
    const maxYear = Math.max(now.getFullYear() + 30, viewYear + 5);
    const yearOptions = Array.from({ length: maxYear - minYear + 1 }, (_, i) => {
      const y = minYear + i;
      return `<option value="${y}" ${y === viewYear ? 'selected' : ''}>${y}</option>`;
    }).join('');
    const months = Array.from({ length: 12 }, (_, m) => {
      const label = new Date(2026, m, 1).toLocaleDateString('en-IN', { month: 'short' });
      const isSelected = viewYear === currentYear && m === currentMonth;
      const isThisMonth = viewYear === now.getFullYear() && m === now.getMonth();
      return `<button type="button" data-pick-month="${m}" class="${isSelected ? 'is-selected' : ''} ${isThisMonth ? 'is-today' : ''}">${label}</button>`;
    }).join('');

    picker.innerHTML = `<div class="wn-date-picker-head"><div class="wn-date-selectors"><select data-date-year aria-label="Year">${yearOptions}</select></div><div class="wn-date-picker-nav"><button type="button" data-year-step="-1" aria-label="Previous year">${icon('chevron_left')}</button><button type="button" data-date-today>This month</button><button type="button" data-year-step="1" aria-label="Next year">${icon('chevron_right')}</button></div></div><div class="wn-month-grid">${months}</div>`;
  };

  draw();

  const rect = anchor.getBoundingClientRect();
  const width = picker.offsetWidth || 340;
  picker.style.left = `${Math.max(8, Math.min(rect.left + rect.width / 2 - width / 2, innerWidth - width - 8))}px`;
  picker.style.top = `${Math.min(rect.bottom + 8, innerHeight - 280)}px`;

  picker.addEventListener('change', event => {
    if (event.target.matches('[data-date-year]')) {
      viewYear = Number(event.target.value);
      draw();
    }
  });

  picker.addEventListener('click', event => {
    const step = event.target.closest('[data-year-step]');
    if (step) {
      viewYear += Number(step.dataset.yearStep);
      draw();
      return;
    }
    if (event.target.closest('[data-date-today]')) {
      choose(now.getFullYear(), now.getMonth());
      return;
    }
    const monthBtn = event.target.closest('[data-pick-month]');
    if (monthBtn) choose(viewYear, Number(monthBtn.dataset.pickMonth));
  });
}
