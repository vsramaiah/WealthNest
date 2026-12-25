import { esc } from '../formatters.js?v=1';
import { icon } from '../icons.js?v=115';

export function renderAdd({ addCategoryOrder, categoryData, categoryVisuals, groups = ['Market', 'Fixed Income', 'Real Assets', 'Insurance'], colors = ['#00B86B', '#0284C7', '#4F46E5', '#FF9500'] }) {
  const addCategories = addCategoryOrder
    .map(name => categoryData.find(([category]) => category === name))
    .filter(Boolean);

  const sections = groups.map((group, index) => {
    const items = addCategories.filter(([, itemGroup]) => itemGroup === group);
    if (!items.length) return '';
    const cards = items.map(([category]) => {
      const visual = categoryVisuals[category];
      return `<button class="entry-category" data-category="${esc(category)}"><span class="entry-badge" style="background:${visual.bg};color:${visual.fg}">${icon(visual.icon)}</span><span class="entry-category-label">${esc(category)}</span></button>`;
    }).join('');
    return `<div class="add-group-section"><h3 class="add-group-heading"><span class="home-dot" style="background:${colors[index] || 'var(--color-brand)'}"></span>${esc(group)}</h3><div class="entry-category-grid">${cards}</div></div>`;
  }).join('');

  return `<section class="add-choice-panel"><h2 class="add-panel-heading">Choose category</h2><p class="add-panel-subtitle">Record a transaction against an account or direct category.</p>${sections}</section>`;
}
