import { esc, detailDate, today, identifierHash } from '../formatters.js?v=1';
import { icon } from '../icons.js?v=119';
import { sumEntries } from '../calculations.js?v=17';

export function renderTransactions({
  data,
  categories,
  filter,
  search,
  activitySort,
  activityFlow,
  activityDateRange,
  activityStartDate,
  activityEndDate,
  activityCategory,
  activityMonthOffset,
  showActivityFilters,
  entryBadge,
  entryDisplayName,
  displayTransactionType,
  mutualFundGrossAmount,
  money,
}) {
  const debit = e => ['Sell', 'Withdrawal'].includes(e.type);
  const all = [...data.entries];
  const dateKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const now = new Date();
  const todayKey = today();
  let rangeStart = '';
  let rangeEnd = '';

  const monthBase = new Date(now.getFullYear(), now.getMonth(), 1);
  const selectedMonth = new Date(monthBase.getFullYear(), monthBase.getMonth() + activityMonthOffset, 1);
  const selectedMonthStart = dateKey(selectedMonth);
  const selectedMonthEnd = dateKey(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 0));

  if (activityDateRange === 'this-month') {
    rangeStart = dateKey(new Date(now.getFullYear(), now.getMonth(), 1));
    rangeEnd = todayKey;
  } else if (activityDateRange === 'last-month') {
    rangeStart = dateKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
    rangeEnd = dateKey(new Date(now.getFullYear(), now.getMonth(), 0));
  } else if (activityDateRange === 'last-3-months') {
    rangeStart = dateKey(new Date(now.getFullYear(), now.getMonth() - 2, 1));
    rangeEnd = todayKey;
  } else if (activityDateRange === 'this-year') {
    rangeStart = dateKey(new Date(now.getFullYear(), 0, 1));
    rangeEnd = todayKey;
  } else if (activityDateRange === 'custom') {
    rangeStart = activityStartDate;
    rangeEnd = activityEndDate;
  }

  const formatRange = d => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '');

  const matches = all.filter(e => {
    const typeMatch = filter === 'All' || (
      filter === 'Dividends'
        ? ['Dividends', 'Dividend'].includes(e.type)
        : filter === 'Contribution'
          ? e.category === 'EPFO' && e.type === 'Deposit'
          : e.type === filter
    );
    const flowMatch = activityFlow === 'All' || (activityFlow === 'Debits' ? debit(e) : !debit(e));
    const dateMatch = (!rangeStart || e.date >= rangeStart) && (!rangeEnd || e.date <= rangeEnd);
    const monthMatch = e.date >= selectedMonthStart && e.date <= selectedMonthEnd;
    const categoryMatch = activityCategory === 'All' || e.category === activityCategory;
    const searchText = `${e.title} ${e.category} ${e.type} ${JSON.stringify(e.details || {})} ${(e.basket?.lineItems || []).map(i => i.ticker).join(' ')}`.toLowerCase();
    return typeMatch && flowMatch && dateMatch && monthMatch && categoryMatch && searchText.includes(search.toLowerCase());
  });

  matches.sort((a, b) => (
    activitySort === 'Oldest'
      ? a.date.localeCompare(b.date)
      : activitySort === 'Highest amount'
        ? Number(b.amount || 0) - Number(a.amount || 0) || b.date.localeCompare(a.date)
        : b.date.localeCompare(a.date)
  ));

  const activityEntryAmount = e => (
    e.category === 'Stocks' && ['Buy', 'Sell'].includes(e.type)
      ? Number(e.basket?.gross) || 0
      : e.category === 'Mutual Fund'
        ? mutualFundGrossAmount(e)
        : Number(e.amount) || 0
  );

  const matchingTotal = matches.reduce((sum, e) => sum + activityEntryAmount(e), 0);
  const dates = matches.map(e => e.date).filter(Boolean).sort();
  const investedTypes = new Set(['Buy', 'SIP', 'Lumpsum', 'Deposit', 'Premium']);
  const investedTotal = matches.filter(e => investedTypes.has(e.type)).reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const withdrawalTotal = matches.filter(e => e.type === 'Sell' || e.type === 'Withdrawal').reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const incomeTotal = matches.filter(e => e.type === 'Dividends' || e.type === 'Dividend' || e.type === 'Interest' || e.type === 'Rent').reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const typeChips = ['All', 'Buy', 'Sell', 'SIP', 'Lumpsum', 'Dividends', 'Deposit', 'Contribution', 'Interest', 'Withdrawal', 'Premium', 'Maturity', 'Rent'];
  const sortOptions = ['Newest', 'Oldest', 'Highest amount'];
  const flowOptions = ['All', 'Credits', 'Debits'];
  const rangeOptions = [
    ['all', 'All time'],
    ['this-month', 'This month'],
    ['last-month', 'Last month'],
    ['last-3-months', 'Last 3 months'],
    ['this-year', 'This year'],
    ['custom', 'Custom range'],
  ];
  const categoryOptions = [['All', 'All categories'], ...categories.map(([name]) => [name, name])];
  const typeOptions = ['All', 'Buy', 'Sell', 'SIP', 'Lumpsum', 'Dividends', 'Deposit', 'Contribution', 'Interest', 'Withdrawal', 'Premium', 'Maturity', 'Rent'];

  const selectOptions = (items, value) => items.map(item => {
    const [v, label] = Array.isArray(item) ? item : [item, item];
    return `<option value="${esc(v)}" ${value === v ? 'selected' : ''}>${esc(label)}</option>`;
  }).join('');

  const entryRow = e => {
    const date = new Date(`${e.date}T00:00:00`);
    const day = date.toLocaleDateString('en-IN', { day: '2-digit' });
    const month = date.toLocaleDateString('en-IN', { month: 'short' });
    const fullDate = formatRange(e.date);
    const rowTitle = entryDisplayName(e);
    const rowAmount = activityEntryAmount(e);
    return `<article class="activity-row"><div class="activity-row-open" data-entry-detail="${esc(e.id)}" tabindex="0" role="link" aria-label="View transaction details for ${esc(rowTitle)}"><time class="activity-date" datetime="${esc(e.date)}" aria-label="${fullDate}"><span>${day}</span><span>${month}</span></time>${entryBadge(e.category)}<div class="activity-main"><strong>${esc(rowTitle)}</strong><span class="activity-subtitle">${esc(e.category)} | <span class="transaction-type-label" data-type="${esc(e.type)}">${esc(displayTransactionType(e))}</span></span></div><strong class="activity-amount transaction-type-label" data-type="${esc(e.type)}">${money(rowAmount)}</strong></div></article>`;
  };

  const activeFilters = activityDateRange !== 'all' || activityCategory !== 'All' || filter !== 'All' || activitySort !== 'Newest' || activityFlow !== 'All';
  const monthLabel = selectedMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const monthNavigation = `<section class="activity-month-navigation"><div class="activity-month-nav-row"><button class="activity-month-arrow" data-activity-month-step="-1" aria-label="Previous month">${icon('chevron_left')}</button><button type="button" class="activity-month-label" data-activity-month-picker data-year="${selectedMonth.getFullYear()}" data-month="${selectedMonth.getMonth()}" aria-label="Choose month, ${monthLabel}">${monthLabel}</button><button class="activity-month-arrow" data-activity-month-step="1" aria-label="Next month">${icon('chevron_right')}</button></div><div class="activity-month-subheader"><span>${matches.length} entries</span><strong>${money(matchingTotal)}</strong></div></section>`;

  return `<section class="card activity-summary">
    <div class="activity-summary-top">
      <div><p>Total transactions</p><h2>${matches.length}</h2></div>
      <div class="right"><p>Net cash flow</p><strong class="activity-total-amount">${money(investedTotal + incomeTotal - withdrawalTotal)}</strong></div>
    </div>
    <p class="activity-range">${dates.length ? `From ${formatRange(dates[0])} to ${formatRange(dates.at(-1))}` : 'No transactions this month'}</p>
    <div class="activity-flow-summary">
      <div class="activity-credit"><span>INVESTED</span><strong>${money(investedTotal)}</strong></div>
      <div class="activity-income"><span>INCOME</span><strong>${money(incomeTotal)}</strong></div>
      <div class="activity-debit"><span>WITHDRAWALS</span><strong>${money(withdrawalTotal)}</strong></div>
    </div>
  </section>
  <div class="activity-search-row">
    <label class="activity-search-field">${icon('search')}<input class="search" id="search" type="search" placeholder="Search fund, ticker, bank, folio..." value="${esc(search)}" aria-label="Search transactions">${search ? `<button type="button" class="activity-search-clear" data-clear-activity-search aria-label="Clear search">${icon('close')}</button>` : ''}</label>
    ${activeFilters ? `<button type="button" class="activity-clear-inline" data-clear-activity-filters aria-label="Clear active filters" title="Clear filters">${icon('close')}</button>` : ''}
    <button class="activity-filter-button ${showActivityFilters || activeFilters ? 'is-active' : ''}" data-toggle-activity-filters aria-expanded="${showActivityFilters}" aria-controls="activity-filter-panel">${icon('filter_list')}</button>
  </div>
  <div class="chips activity-type-chips" aria-label="Transaction type filter">${typeChips.map(x => `<button class="chip ${filter === x ? 'active' : ''}" data-filter="${x}" aria-pressed="${filter === x}">${x}</button>`).join('')}</div>
  ${showActivityFilters ? `<section class="card activity-filter-panel" id="activity-filter-panel"><div class="activity-filter-fields"><label class="activity-filter-field">Date Range<select id="activity-date-range">${selectOptions(rangeOptions, activityDateRange)}</select></label><label class="activity-filter-field">Category<select id="activity-category-filter">${selectOptions(categoryOptions, activityCategory)}</select></label><label class="activity-filter-field">Transaction Type<select id="activity-transaction-type">${selectOptions(typeOptions.map(x => [x, x === 'All' ? 'All types' : x]), filter)}</select></label><label class="activity-filter-field">Sort By<select id="activity-sort">${selectOptions(sortOptions, activitySort)}</select></label><label class="activity-filter-field">Flow<select id="activity-flow">${selectOptions(flowOptions, activityFlow)}</select></label><div class="activity-date-filter-range" ${activityDateRange === 'custom' ? '' : 'hidden'}><label class="activity-filter-field">From<input id="activity-start-date" type="date" value="${esc(activityStartDate)}"></label><label class="activity-filter-field">To<input id="activity-end-date" type="date" value="${esc(activityEndDate)}"></label></div></div></section>` : ''}
  ${monthNavigation}
  ${matches.length ? `<div class="card activity-ledger">${matches.map(entryRow).join('')}</div>` : '<p class="empty activity-no-results">No matching transactions.</p>'}`;
}

export function renderTransactionDetail({
  data,
  selectedTransactionId,
  entryBadge,
  displayTransactionType,
  depositAccountKey,
  mutualFundGrossAmount,
  money,
}) {
  const entry = data.entries.find(item => item.id === selectedTransactionId);
  if (!entry) return '<section class="card"><p class="empty">This transaction could not be found.</p></section>';

  const formatValue = (key, value) => {
    if (value === null || value === undefined || value === '') return 'Not set';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'object') return JSON.stringify(value);
    if (/date/i.test(key) && /^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
      const [year, month, day] = String(value).split('-');
      return `${day}-${month}-${year}`;
    }
    if (/(amount|value|price|cost|premium|charge|basis|contribution|assured)/i.test(key) && Number.isFinite(Number(value))) {
      return money(Number(value));
    }
    return String(value);
  };

  const row = (label, value) => `<div class="transaction-detail-row"><span>${esc(label)}</span><strong class="${label === 'Amount' ? 'transaction-type-label' : ''}" data-type="${esc(entry.type)}">${esc(value)}</strong></div>`;
  const humanize = key => key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replaceAll('_', ' ').replace(/^./, c => c.toUpperCase());
  const flatten = (source, prefix = '') => Object.entries(source || {}).flatMap(([key, value]) => {
    if (value === undefined || value === null || value === '') return [];
    const label = prefix ? `${prefix} | ${humanize(key)}` : humanize(key);
    if (Array.isArray(value)) {
      return value.flatMap((item, index) => (item && typeof item === 'object' ? flatten(item, `${label} ${index + 1}`) : [[`${label} ${index + 1}`, formatValue(key, item)]]));
    }
    if (typeof value === 'object') return flatten(value, label);
    return [[label, formatValue(key, value)]];
  });

  const transactionFields = entry.category === 'Stocks'
    ? [['Trade Date', detailDate(entry.date)], ['Broker', entry.details?.broker || 'Not set'], ['Exchange', entry.details?.exchange || 'Not set'], ['Order Type', entry.details?.orderType || 'Not set'], ['Transaction Type', displayTransactionType(entry)], ['Description', entry.title]]
    : [['Transaction Date', detailDate(entry.date)], ['Platform', entry.details?.platform || 'Not set'], ['Transaction Type', displayTransactionType(entry)], ...(entry.type === 'Withdrawal' ? [['Withdrawal Type', entry.details?.withdrawalType || 'Not set']] : []), ['Description', entry.title]];

  const detailLabels = {
    accountNumber: 'Account Number',
    bankName: 'Bank Name',
    interestRate: ['Recurring Deposit', 'PPF', 'EPFO'].includes(entry.category) ? 'Annual Interest Rate (%)' : 'Interest Rate (%)',
    withdrawalInterestRate: 'Withdrawal Interest Rate (%)',
    tenureMonths: 'Tenure',
    autoDebitDay: 'Auto-Debit Day',
    startDate: 'Start Date',
    maturityDate: 'Maturity Date',
    maturityAmount: 'Estimated Maturity Amount',
    depositReference: 'Deposit Reference',
    financialYear: 'Financial Year',
    recordDate: entry.type === 'Withdrawal' ? 'Withdrawal Date' : 'Contribution Date',
    contributionFrequency: 'Contribution Frequency',
    depositFrequency: 'Deposit Frequency',
    assetType: 'Asset Type',
    holdingType: 'Holding Type',
    quantity: entry.category === 'Gold / Silver' ? 'Quantity (grams)' : 'Quantity',
    pricePerGram: 'Price Per Gram',
    policyName: 'Policy Name',
    policyNumber: 'Policy Number',
    availablePolicyValue: 'Available Policy Value',
    sumAssured: 'Sum Assured',
    premiumFrequency: 'Premium Frequency',
    premiumDate: 'Premium Date',
    nominee: 'Nominee',
    fundName: 'Fund Name',
    folioNumber: 'Folio Number',
    charges: 'Total Charges',
    employerName: 'Employer Name',
    memberId: 'Member ID',
    platform: 'Platform',
    withdrawalType: 'Withdrawal Type',
    currentValue: 'Current Value after withdrawal',
  };

  const detailOrder = {
    'Mutual Fund': ['fundName', 'folioNumber', 'nav', 'units', 'charges'],
    'Fixed Deposit': entry.type === 'Withdrawal'
      ? ['bankName', 'accountNumber', 'depositReference', 'withdrawalInterestRate', 'interestRate', 'interestPayout', 'tenureMonths', 'startDate', 'maturityDate', 'remainingPrincipal', 'maturityAmount']
      : entry.type === 'Interest'
        ? ['bankName', 'accountNumber', 'depositReference']
        : ['bankName', 'accountNumber', 'depositReference', 'interestRate', 'interestPayout', 'tenureMonths', 'startDate', 'maturityDate', 'maturityAmount'],
    'Recurring Deposit': ['bankName', 'accountNumber', 'interestRate', 'startDate', 'maturityDate', 'tenureMonths', 'autoDebitDay', 'currentValue'],
    PPF: ['bankName', 'accountNumber', 'financialYear', 'interestRate', 'tenureMonths', 'startDate', 'maturityDate', 'autoDebitDay', 'depositFrequency', 'currentValue'],
    EPFO: ['accountNumber', 'employerName', 'memberId', 'financialYear', 'interestRate', 'recordDate', 'contributionFrequency', 'currentValue'],
    LIC: entry.type === 'Withdrawal'
      ? ['policyName', 'policyNumber', 'financialYear', 'availablePolicyValue', 'nominee', 'sumAssured', 'currentValue']
      : ['policyName', 'policyNumber', 'nominee', 'sumAssured', 'financialYear', 'premiumFrequency', 'premiumDate'],
  }[entry.category] || [];

  const entryDetails = { ...(entry.details || {}) };
  if (entry.type === 'Withdrawal' && entryDetails.currentValue == null && entry.category === 'Recurring Deposit') {
    entryDetails.currentValue = sumEntries(data.entries.filter(item => item.category === 'Recurring Deposit' && depositAccountKey(item) === depositAccountKey(entry) && item.date <= entry.date)).value;
  }
  if (entry.type === 'Withdrawal' && entryDetails.currentValue == null && entry.value != null) {
    entryDetails.currentValue = entry.value;
  }

  const details = flatten(Object.fromEntries(
    Object.entries(entryDetails)
      .filter(([key]) => !['platform', 'broker', 'exchange', 'orderType', 'withdrawalType'].includes(key))
      .sort(([a], [b]) => {
        const ai = detailOrder.indexOf(a);
        const bi = detailOrder.indexOf(b);
        return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      })
      .map(([key, value]) => [detailLabels[key] || humanize(key), ['accountNumber', 'folioNumber'].includes(key) && String(value ?? '').trim() ? identifierHash(value) : value]),
  ));

  const figures = flatten(entry.fundFigures);
  const displayAmount = entry.category === 'Mutual Fund' ? mutualFundGrossAmount(entry) : entry.amount;
  const amountFieldLabel = entry.category === 'Mutual Fund'
    ? (entry.type === 'Sell' ? 'Redeemed Amount' : 'Amount')
    : entry.type === 'Withdrawal'
      ? 'Withdrawal Amount'
      : entry.type === 'Interest'
        ? 'Interest Amount'
        : entry.type === 'Premium'
          ? 'Premium Amount'
          : entry.type === 'Maturity'
            ? 'Maturity Amount'
            : entry.type === 'Deposit'
              ? (entry.category === 'EPFO' ? 'Contribution Amount' : 'Deposit Amount')
              : 'Amount';

  const categoryFields = [
    [amountFieldLabel, money(displayAmount)],
    ...(entry.category !== 'Mutual Fund' && entry.value !== null && entry.value !== undefined && Math.round(Number(entry.value) * 100) !== Math.round(Number(entry.amount) * 100) ? [['Current Value', money(entry.value)]] : []),
    ...(entry.category === 'Mutual Fund' ? [['NAV', entry.fundFigures?.nav ?? entry.details?.nav ?? 'Not set'], ['Units', entry.fundFigures?.units ?? entry.details?.units ?? 'Not set']] : []),
    ...figures.filter(([label]) => !['Nav', 'Units'].includes(label)),
  ];

  const basket = entry.basket || {};
  const isStockBasket = entry.category === 'Stocks' && Array.isArray(basket.lineItems) && basket.lineItems.length > 0;
  const basketSummary = flatten(Object.fromEntries(Object.entries(basket).filter(([key]) => key !== 'lineItems')));
  const legacyLines = entry.legacy?.rawData?.lineItems || entry.legacy?.calculated?.lineItems || [];
  const basketLines = basket.lineItems || legacyLines;

  const lines = basketLines.map((line, index) => {
    const stockName = line.stockName || line.name || line.ticker || `Holding ${index + 1}`;
    const quantity = line.quantity ?? line.units;
    const price = line.price ?? line.pricePerShare ?? line.nav;
    const lineDetails = flatten(Object.fromEntries(Object.entries(line).filter(([key]) => !['id', 'ticker', 'stockName', 'name', 'quantity', 'units', 'price', 'pricePerShare', 'nav'].includes(key))), `Holding ${index + 1}`);
    return `<div class="transaction-detail-line"><strong>${esc(stockName)}${line.ticker && line.ticker !== stockName ? ` (${esc(line.ticker)})` : ''}</strong><span>${quantity != null ? `${esc(quantity)} units` : ''}${price != null ? ` | ${money(price)} each` : ''}</span></div>${lineDetails.map(([label, value]) => row(label, value)).join('')}`;
  }).join('');

  const detailCard = (title, items) => (items.length ? `<section class="card transaction-detail-card"><h2>${esc(title)}</h2>${items.map(([label, value]) => row(label, value)).join('')}</section>` : '');

  const tileConfig = {
    'Mutual Fund': { title: 'Mutual Fund Details', order: ['Fund Name', 'Folio Number', amountFieldLabel, 'NAV', 'Units', 'Total Charges'] },
    'Fixed Deposit': entry.type === 'Withdrawal'
      ? { title: 'Fixed Deposit Withdrawal Details', order: ['Bank Name', 'Account Number', 'Deposit Reference', 'Withdrawal Interest Rate (%)', 'Withdrawal Amount', 'Interest Rate (%)', 'Interest Payout', 'Tenure', 'Start Date', 'Maturity Date', 'Remaining Principal', 'Estimated Maturity Amount'], remaining: 'Fixed Deposit Remaining Details' }
      : entry.type === 'Interest'
        ? { title: 'Fixed Deposit Interest Details', order: ['Bank Name', 'Account Number', 'Deposit Reference', 'Interest Amount'] }
        : { title: 'Fixed Deposit Details', order: ['Bank Name', 'Account Number', 'Deposit Reference', 'Interest Rate (%)', 'Interest Payout', 'Tenure', 'Start Date', 'Maturity Date', 'Deposit Amount', 'Estimated Maturity Amount'] },
    'Recurring Deposit': entry.type === 'Withdrawal'
      ? { title: 'Recurring Deposit Withdrawal Details', order: ['Bank Name', 'Account Number', 'Withdrawal Amount'], remaining: 'Recurring Deposit Remaining Details' }
      : entry.type === 'Interest'
        ? { title: 'Recurring Deposit Interest Details', order: ['Bank Name', 'Account Number', 'Interest Amount'] }
        : { title: 'Recurring Deposit Details', order: ['Bank Name', 'Account Number', 'Annual Interest Rate (%)', 'Start Date', 'Maturity Date', 'Tenure', 'Auto-Debit Day', 'Deposit Amount'] },
    PPF: entry.type === 'Withdrawal'
      ? { title: 'PPF Withdrawal Details', order: ['Bank Name', 'Account Number', 'Financial Year', 'Withdrawal Amount'], remaining: 'PPF Remaining Details' }
      : entry.type === 'Interest'
        ? { title: 'PPF Interest Details', order: ['Bank Name', 'Account Number', 'Financial Year', 'Interest Amount'] }
        : { title: 'PPF Details', order: ['Bank Name', 'Account Number', 'Financial Year', 'Annual Interest Rate (%)', 'Tenure', 'Start Date', 'Maturity Date', 'Auto-Debit Day', 'Deposit Frequency', 'Deposit Amount'] },
    EPFO: entry.type === 'Withdrawal'
      ? { title: 'EPFO Withdrawal Details', order: ['Account Number', 'Employer Name', 'Member ID', 'Financial Year', 'Withdrawal Amount'], remaining: 'EPFO Remaining Details' }
      : entry.type === 'Interest'
        ? { title: 'EPFO Details', order: ['Account Number', 'Employer Name', 'Member ID', 'Financial Year', 'Interest Amount'] }
        : { title: 'EPFO Details', order: ['Account Number', 'Employer Name', 'Member ID', 'Financial Year', 'Annual Interest Rate (%)', 'Contribution Date', 'Contribution Frequency', 'Contribution Amount'] },
    LIC: entry.type === 'Withdrawal'
      ? { title: 'LIC Withdrawal Details', order: ['Policy Name', 'Policy Number', 'Financial Year', 'Withdrawal Amount', 'Available Policy Value'], remaining: 'LIC Remaining Details' }
      : entry.type === 'Maturity'
        ? { title: 'LIC Details', order: ['Policy Name', 'Policy Number', 'Nominee', 'Sum Assured', 'Financial Year', 'Maturity Amount'] }
        : { title: 'LIC Details', order: ['Policy Name', 'Policy Number', 'Nominee', 'Sum Assured', 'Financial Year', 'Premium Frequency', 'Premium Date', 'Premium Amount'] },
  }[entry.category];

  const allCategoryItems = [...details, ...categoryFields];
  const itemOrder = new Map((tileConfig?.order || []).map((label, index) => [label, index]));
  for (const label of tileConfig?.order || []) {
    if (!allCategoryItems.some(([existingLabel]) => existingLabel === label)) allCategoryItems.push([label, 'Not set']);
  }
  const orderedItems = [...allCategoryItems].sort(([a], [b]) => (itemOrder.get(a) ?? 999) - (itemOrder.get(b) ?? 999));

  const remainingNames = new Set(['Bank Name', 'Account Number', 'Deposit Reference', 'Employer Name', 'Member ID', 'Policy Name', 'Policy Number', 'Financial Year', 'Current Value after withdrawal', 'Remaining Principal', 'Estimated Maturity Amount', 'Annual Interest Rate (%)', 'Interest Rate (%)', 'Interest Payout', 'Tenure', 'Start Date', 'Maturity Date', 'Auto-Debit Day', 'Nominee', 'Sum Assured']);
  const remainingDetails = tileConfig?.remaining ? orderedItems.filter(([label]) => remainingNames.has(label)) : [];
  const remainingLabels = new Set(remainingDetails.map(([label]) => label));
  const sharedDetailNames = new Set(['Bank Name', 'Account Number', 'Deposit Reference', 'Employer Name', 'Member ID', 'Policy Name', 'Policy Number', 'Financial Year']);
  const primaryItems = orderedItems.filter(([label]) => !remainingLabels.has(label) || (tileConfig?.remaining && sharedDetailNames.has(label) && tileConfig.order.includes(label)));

  const categoryTile = entry.category === 'Stocks' && isStockBasket
    ? `<section class="card transaction-detail-card"><h2>Stocks Details</h2>${lines}<div class="transaction-detail-row"><span>Total Charges</span><strong>${money(basket.charges || 0)}</strong></div>${entry.type === 'Sell' && entry.basisRemoved != null ? row('Original cost of shares sold', money(entry.basisRemoved)) : ''}<div class="transaction-detail-row"><span>Estimated Basket Total</span><strong class="transaction-type-label" data-type="${esc(entry.type)}">${money(basket.amount ?? displayAmount)}</strong></div></section>`
    : detailCard(tileConfig?.title || `${entry.category} Details`, primaryItems);

  const exchange = entry.details?.exchange || entry.legacy?.rawData?.exchange;
  const summaryLabel = `${String(displayTransactionType(entry) || 'Transaction').toUpperCase()} | ${exchange || entry.category}`;

  return `<section class="card transaction-detail-hero"><div class="transaction-detail-heading">${entryBadge(entry.category)}<div><h2>${esc(entry.category)}</h2><p>${esc(summaryLabel)}</p></div></div><strong class="transaction-detail-total transaction-type-label" data-type="${esc(entry.type)}">${money(displayAmount)}</strong><time class="transaction-detail-date">${detailDate(entry.date)}</time></section>
  <section class="card transaction-detail-card"><h2>Transaction Details</h2>${transactionFields.map(([label, value]) => row(label, value)).join('')}</section>
  ${categoryTile}
  ${remainingDetails.length ? detailCard(tileConfig?.remaining || `${entry.category} Remaining Details`, remainingDetails) : ''}
  ${!isStockBasket && (basketSummary.length || lines) ? `<section class="card transaction-detail-card"><h2>Stock basket</h2>${basketSummary.map(([label, value]) => row(label, value)).join('')}${lines}</section>` : ''}
  <div class="transaction-detail-actions"><button class="primary transaction-detail-edit" data-edit-entry="${esc(entry.id)}" aria-label="Edit transaction" title="Edit transaction">${icon('edit')}</button><button class="transaction-detail-duplicate" data-duplicate-entry="${esc(entry.id)}" aria-label="Duplicate transaction" title="Duplicate transaction">${icon('duplicate')}</button><button class="transaction-detail-delete" data-delete-entry="${esc(entry.id)}" aria-label="Delete transaction" title="Delete transaction">${icon('delete')}</button><button class="transaction-detail-share" data-share-entry="${esc(entry.id)}" aria-label="Share transaction as image" title="Share as image">${icon('share')}</button></div>`;
}
