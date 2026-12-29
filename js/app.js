import { sumEntries, mutualFundFigures, calculateMutualFundTransaction, tradeAmount, depositProjection, epfContribution, calculateBasket } from './calculations.js?v=17';

import { ascendingLedger, icon } from './icons.js?v=119';

import { nextDueDate } from './reminders.js';

import { convertLegacyBackup } from './legacy-import.js';

import { validateBackup, normalizeCategoryNames } from './backup.js?v=5';



import { supportsBackupFolder, getBackupFolder, saveBackupFolder, forgetBackupFolder, writeBackupToFolder } from './backup-folder.js';
import { esc, formatCurrency, parseMoney, dateText, today, backupTimestamp, identifierHash } from './formatters.js?v=1';
import { isDatePickerOpen, closeDatePicker, openDatePicker, openMonthPicker } from './components/date-picker.js?v=3';
import { showUndoToast, clearUndoToasts, undoDelete, closeAppDialog, showAppMessage, showAppConfirm, closeNameDialog, showNameDialog, showLockSetupDialog } from './components/dialogs.js?v=1';
import { welcome } from './screens/welcome.js?v=8';
import { renderHome } from './screens/home.js?v=4';
import { renderSettings } from './screens/settings.js?v=10';
import { renderTransactions, renderTransactionDetail } from './screens/transactions.js?v=4';
import { renderPortfolio, renderCalendar } from './screens/portfolio.js?v=1';
import { renderAdd } from './screens/add.js?v=2';
import { renderCategoryDetail } from './screens/category-detail.js?v=2';
import { createForms } from './screens/forms.js?v=1';

function syncNavigationViewportWidth(){document.documentElement.style.setProperty('--viewport-scrollbar-width',`${Math.max(0,window.innerWidth-document.documentElement.clientWidth)}px`)}

syncNavigationViewportWidth();

window.addEventListener('resize',syncNavigationViewportWidth,{passive:true});

window.addEventListener('scroll',()=>{if(lastRenderedRoute)lastRenderedRoute.scrollY=window.scrollY},{passive:true});

const KEY = 'wealthnest-manual-v1';

const WELCOME_KEY = 'wealthnest-welcome-seen-v1';

const BACKUP_STATUS_KEY = 'wealthnest-manual-backup-at';
function isBackupDue(){const last=localStorage.getItem(BACKUP_STATUS_KEY),ms=last?Date.parse(last):NaN;return !Number.isFinite(ms)||(Date.now()-ms)/86400000>=7}

const categoryData = [

 ['Stocks','Market','category_stocks','#00B8F4','#FFFFFF'],['Mutual Fund','Market','category_mutual_fund','#4F46E5','#FFFFFF'],['Gold / Silver','Real Assets','category_gold_silver','#2C3440','#FF9500'],['Fixed Deposit','Fixed Income','category_fixed_deposit','#00B2FF','#FFFFFF'],['Recurring Deposit','Fixed Income','category_recurring_deposit','#00C4B4','#FFFFFF'],['PPF','Fixed Income','category_ppf','linear-gradient(135deg,#6EE74E,#34C759)','#FFFFFF'],['EPFO','Fixed Income','category_epfo','#B455F5','#FFFFFF'],['NPS','Fixed Income','category_nps','#00B86B','#FFFFFF'],['Bonds','Fixed Income','category_bonds','#FF9500','#FFFFFF'],['LIC','Insurance','category_lic','#E11D48','#FFFFFF'],['Crypto','Market','category_crypto','#F7931A','#FFFFFF'],['Real Estate','Real Assets','category_real_estate','#38D456','#FFFFFF']

];

const categories = categoryData.map(([name,group,iconName,bg])=>[name,group,iconName,bg]);

const categoryVisuals = Object.fromEntries(categoryData.map(([name,,iconName,bg,fg])=>[name,{icon:iconName,bg,fg}]));

const addCategoryOrder=['Stocks','Mutual Fund','Recurring Deposit','Fixed Deposit','PPF','EPFO','LIC','Gold / Silver','Bonds','Crypto','NPS','Real Estate'];

const groups = ['Market','Fixed Income','Real Assets','Insurance'];

const colors = ['#00B86B','#0284C7','#4F46E5','#FF9500'];

const initial = () => ({version:1,name:'Investor',accounts:[],entries:[],reminders:[],valuations:[],settings:{reminders:true,lock:false,pinHash:''}});

let data; try { const raw = localStorage.getItem(KEY); data = raw ? JSON.parse(raw) : initial(); if (!Array.isArray(data.entries)||!Array.isArray(data.accounts)) throw Error(); data.reminders=Array.isArray(data.reminders)?data.reminders:[]; data.settings = {...initial().settings,...data.settings}; delete data.settings.autoBackup; if(normalizeCategoryNames(data)){try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}} } catch { document.body.textContent='WealthNest data could not be read. Your stored data has not been changed.'; throw Error('Invalid stored data'); }

data.valuations=Array.isArray(data.valuations)?data.valuations.filter(snapshot=>snapshot&&typeof snapshot.id==='string'&&snapshot.id&&typeof snapshot.month==='string'&&/^\d{4}-\d{2}$/.test(snapshot.month)&&typeof snapshot.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(snapshot.date)&&snapshot.date.slice(0,7)===snapshot.month&&typeof snapshot.category==='string'&&categories.some(([name])=>name===snapshot.category)&&typeof snapshot.targetKey==='string'&&typeof snapshot.targetLabel==='string'&&Number.isFinite(Number(snapshot.invested))&&Number(snapshot.invested)>=0&&Number.isFinite(Number(snapshot.value))&&Number(snapshot.value)>=0):[];

let lastSavedData=JSON.stringify(data), backupDirectory=null;

let navigationHistory=[],lastRenderedRoute=null,restoringNavigation=false;

let settingsPage='';

let screen=(!localStorage.getItem(WELCOME_KEY)&&!data.accounts.length&&!data.entries.length)?'welcome':'home', mode='entry', filter='All', search='', masked=false, unlocked=!data.settings.lock, selected='', editingAccountId=null, editingEntryId=null, selectedTransactionId=null, detailCategory='', detailFund=null, detailStockTicker=null, detailBankAccount=null, stockHoldingsSort='az', calendarOffset=0, activitySort='Newest', activityFlow='All', activityDateRange='all', activityStartDate='', activityEndDate='', activityCategory='All', activityMonthOffset=0, showActivityFilters=false, lockAfterSetup=false, updateAvailable=false, editingReminderId=null, duplicateEntryMode=false;

const $ = selector => document.querySelector(selector);

function captureRoute(){return {screen,settingsPage,mode,selected,editingAccountId,editingEntryId,selectedTransactionId,detailCategory,detailFund:detailFund?{...detailFund}:null,detailStockTicker:detailStockTicker?{...detailStockTicker}:null,detailBankAccount:detailBankAccount?{...detailBankAccount}:null,duplicateEntryMode,scrollY:window.scrollY}}

function routeKey(route){const {scrollY,...state}=route;return JSON.stringify(state)}

function restoreRoute(route){screen=route.screen;settingsPage=route.settingsPage;mode=route.mode;selected=route.selected;editingAccountId=route.editingAccountId;editingEntryId=route.editingEntryId;selectedTransactionId=route.selectedTransactionId;detailCategory=route.detailCategory;detailFund=route.detailFund;detailStockTicker=route.detailStockTicker;detailBankAccount=route.detailBankAccount;duplicateEntryMode=route.duplicateEntryMode}

function goBack(){const route=navigationHistory.pop();if(!route){restoringNavigation=true;screen='home';settingsPage='';editingEntryId=null;editingAccountId=null;duplicateEntryMode=false;detailBankAccount=null;detailFund=null;detailStockTicker=null;render();restoringNavigation=false;return}restoringNavigation=true;restoreRoute(route);render();restoringNavigation=false;requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,route.scrollY||0)))}

function openTransactionDetail(id){selectedTransactionId=id;screen='transaction-detail';render();requestAnimationFrame(()=>window.scrollTo(0,0))}










const meta = name => categories.find(c => c[0]===name) || categories[0];

const badge = name => {const c=meta(name),v=categoryVisuals[name]||categoryVisuals.Stocks;return `<span class="badge" style="background:${v.bg};color:${v.fg}">${icon(v.icon)}</span>`};

const entryBadge = name => {const v=categoryVisuals[name]||categoryVisuals.Stocks;return `<span class="badge entry-badge" style="background:${v.bg};color:${v.fg}">${icon(v.icon)}</span>`};

const money = n => masked ? '₹••••••••' : formatCurrency(n);
const moneyFieldKeys=new Set(['amount','value','currentValue','depositAmount','charges','basisRemoved','valueRemoved','maturityAmount','sumAssured','faceValue','employeeContribution','employerContribution','pricePerGram','price','nav']);
const moneyFieldKey=name=>String(name||'').replace(/^detail_/,'');
const isMoneyField=field=>moneyFieldKeys.has(moneyFieldKey(field.name));

const moneyInputFormat=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:2,maximumFractionDigits:6});
function formatMoneyField(field){const raw=field.value;if(raw==='')return;const amount=parseMoney(raw);if(!Number.isFinite(amount))return;field.dataset.moneyRaw=String(raw).replace(/[₹,\s]/g,'');field.value=moneyInputFormat.format(amount)}
function normalizeMoneyField(field){if(field.dataset.moneyRaw!==undefined)field.value=field.dataset.moneyRaw;else field.value=String(field.value??'').replace(/[₹,\s]/g,'');delete field.dataset.moneyRaw}
function formatMoneyInputs(root){root?.querySelectorAll('input[type="number"],input[data-money-input]').forEach(field=>{if(!isMoneyField(field))return;field.type='text';field.inputMode='decimal';field.dataset.moneyInput='true';formatMoneyField(field)})}
function validateMoneyInputs(form){for(const field of form.querySelectorAll('input[data-money-input]')){if(field.value==='')continue;const value=parseMoney(field.value),min=field.min===''?-Infinity:Number(field.min),max=field.max===''?Infinity:Number(field.max);if(!Number.isFinite(value)||value<min||value>max){showAppMessage(field.id==='ppf-remaining-value'?'Current Value after withdrawal cannot be negative.':'Enter a valid monetary amount.');field.focus();return false}}return true}
function formValues(form){return Object.fromEntries([...new FormData(form)].map(([key,value])=>{if(!moneyFieldKeys.has(moneyFieldKey(key))||value==='')return[key,value];const amount=parseMoney(value);return[key,Number.isFinite(amount)?String(amount):value]}))}


const displayTransactionType = entry => entry.category==='EPFO'&&entry.type==='Deposit'?'Contribution':entry.type;

let shareFontDataPromise=null;
async function shareFontData(){
  if(!shareFontDataPromise){
    const fontPaths=['fonts/Alata-Regular.ttf','fonts/InstrumentSans-Variable.ttf'];
    shareFontDataPromise=Promise.all(fontPaths.map(async path=>{
      const response=await fetch(new URL(path,document.baseURI));
      if(!response.ok)throw new Error(`Could not load local font: ${path}`);
      const bytes=new Uint8Array(await response.arrayBuffer());
      let binary='';
      for(let offset=0;offset<bytes.length;offset+=0x8000){
        binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
      }
      return [new URL(path,document.baseURI).href,`data:font/ttf;base64,${btoa(binary)}`];
    })).then(Object.fromEntries).catch(error=>{
      shareFontDataPromise=null;
      throw error;
    });
  }
  return shareFontDataPromise;
}

async function transactionShareImage(){

  await document.fonts?.ready;

  const header=document.querySelector('#header'),main=document.querySelector('#main'),navigation=document.querySelector('#nav');

  if(!header||!main||!navigation)throw new Error('Transaction details are not available to capture.');

  const width=Math.max(320,Math.ceil(document.documentElement.clientWidth)),height=Math.ceil(header.getBoundingClientRect().height+main.scrollHeight+navigation.getBoundingClientRect().height+24);

  const app=document.createElement('div');app.className='app';app.append(header.cloneNode(true),main.cloneNode(true));

  const wrapper=document.createElement('div');wrapper.setAttribute('xmlns','http://www.w3.org/1999/xhtml');wrapper.className='share-capture';wrapper.style.width=`${width}px`;wrapper.style.height=`${height}px`;wrapper.append(app,navigation.cloneNode(true));

  const embeddedFonts=await shareFontData();
  const inlineCss=[...document.querySelectorAll('style')].map(node=>({css:node.textContent,base:document.baseURI}));
  const linkedCss=await Promise.all([...document.querySelectorAll('link[rel="stylesheet"][href]')].map(async link=>{
    const response=await fetch(link.href);
    return response.ok?{css:await response.text(),base:link.href}:{css:'',base:link.href};
  }));
  const sourceCss=[...linkedCss,...inlineCss].map(({css,base})=>css.replace(/url\((['\"]?)([^'\")]+)\1\)/g,(match,quote,path)=>{
    if(/^(data:|https?:|blob:)/i.test(path))return match;
    const url=new URL(path,base).href;
    return `url(\"${embeddedFonts[url]||url}\")`;
  })).join('\n');

  const captureCss=`.share-capture{box-sizing:border-box;width:${width}px;height:${height}px;overflow:hidden;background:#F2F8F6;color:#232B38;font-family:'Instrument Sans',Arial,sans-serif}.share-capture .app{width:100%;max-width:none;min-height:0;margin:0 auto;padding:0}.share-capture #header{position:static!important;top:auto!important;width:100%;max-width:none}.share-capture #main{position:static!important;height:auto!important;max-height:none!important;min-height:0!important;overflow:visible!important;padding-bottom:24px!important}.share-capture #nav{position:static!important;inset:auto!important;transform:none!important;width:100%!important;max-width:none!important;margin:0!important;box-shadow:none!important}`;

  const serialized=new XMLSerializer().serializeToString(wrapper),css=(sourceCss+'\n'+captureCss).replace(/\]\]>/g,']]]]><![CDATA[>');

  const svg=`<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"${width}\" height=\"${height}\" viewBox=\"0 0 ${width} ${height}\"><foreignObject width=\"100%\" height=\"100%\"><div xmlns=\"http://www.w3.org/1999/xhtml\"><style><![CDATA[${css}]]></style>${serialized}</div></foreignObject></svg>`;
  const svgUrl=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}));

  try{
    const image=new Image(),loaded=new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('Could not render the transaction image.'))});
    image.src=svgUrl;await loaded;
    const scale=Math.min(2,Math.max(1,window.devicePixelRatio||1)),canvas=document.createElement('canvas');
    canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
    const context=canvas.getContext('2d');if(!context)throw new Error('Image rendering is unavailable on this device.');
    context.scale(scale,scale);context.fillStyle='#F2F8F6';context.fillRect(0,0,width,height);context.drawImage(image,0,0,width,height);
    return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Could not export the transaction image.')),'image/png'));
  }finally{URL.revokeObjectURL(svgUrl)}

}
async function shareTransactionImage(entry){

  const blob=await transactionShareImage(),filename=`wealthnest-transaction-${entry.date||today()}.png`,file=new File([blob],filename,{type:'image/png'});

  if(navigator.share&&navigator.canShare?.({files:[file]})){try{await navigator.share({title:'WealthNest transaction',text:entry.title||'Transaction details',files:[file]});return}catch(error){if(error.name==='AbortError')return}}

  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);

}



function save(){try{const next=JSON.stringify(data);localStorage.setItem(KEY,next);lastSavedData=next;return true}catch{data=JSON.parse(lastSavedData);showAppMessage('Unable to save on this device. The previous saved data has been retained.');return false}}

function totals(){return sumEntries(data.entries)}

function portfolioSummary(entries){
  const summary=sumEntries(entries),categoryNames=[...new Set(entries.map(item=>item.category))];
  if(categoryNames.length>1){summary.value=categoryNames.reduce((sum,category)=>sum+portfolioSummary(entries.filter(item=>item.category===category)).value,0);return summary}
  if(entries.some(item=>item.category==='Mutual Fund')){const groups=new Map();for(const entry of entries){const identity=mutualFundIdentity(entry);if(!groups.has(identity.key))groups.set(identity.key,[]);groups.get(identity.key).push(entry)}summary.value=[...groups.values()].reduce((sum,items)=>sum+mutualFundPosition(items).invested,0)}
  if(entries.some(item=>item.category==='Stocks')){const totalBuy=entries.reduce((sum,entry)=>sum+(entry.type==='Buy'?(Number(entry.basket?.gross)||0):0),0),totalSold=entries.reduce((sum,entry)=>sum+(entry.type==='Sell'?(Number(entry.basket?.gross)||0):0),0);summary.value=totalBuy-totalSold}
  return summary;
}
function grouped(){return groups.map((group,i)=>{const entries=data.entries.filter(e=>meta(e.category)[1]===group);return {group,color:colors[i],entries,...portfolioSummary(entries)}})}



function entryDisplayName(e){return ({'Mutual Fund':e.details?.fundName,'Recurring Deposit':e.details?.bankName,'Fixed Deposit':`${e.details?.bankName||''}${e.details?.depositReference?` | ${e.details.depositReference}`:''}`,'PPF':e.details?.bankName,'EPFO':e.details?.employerName,'LIC':e.details?.policyName,'Stocks':e.basket?.lineItems?.map(item=>item.stockName||item.ticker).filter(Boolean).join(', '),'Gold / Silver':e.details?.assetType,'Bonds':e.details?.bondName||e.details?.issuer,'Crypto':e.details?.assetName||e.details?.symbol,'Real Estate':e.details?.propertyName}[e.category]||e.title||e.category)}

function due(){if(!data.settings.reminders)return[];return data.reminders.filter(r=>!r.completed).map(r=>({...r,name:r.name||r.title,dueDate:r.dueDate,category:r.category||'Stocks',reminderType:'personal'})).filter(r=>r.dueDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate))}

function maturityRadar(){
  const maturityCategories=new Set(['Fixed Deposit','Recurring Deposit','Bonds','LIC','PPF']),todayKey=today(),[year,month,day]=todayKey.split('-').map(Number),endDate=new Date(year,month-1,day+90),endKey=`${endDate.getFullYear()}-${String(endDate.getMonth()+1).padStart(2,'0')}-${String(endDate.getDate()).padStart(2,'0')}`,items=new Map();
  for(const entry of data.entries){
    if(!maturityCategories.has(entry.category))continue;
    const date=maturityDateFor(entry);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())||new Date(`${date}T00:00:00Z`).toISOString().slice(0,10)!==date||date<todayKey||date>endKey)continue;
    let key;
    if(['Fixed Deposit','Recurring Deposit','PPF'].includes(entry.category)){const accountKey=depositAccountKey(entry);key=`${entry.category}:${accountKey==='::'?String(entry.details?.bankName||entry.title||entry.id).trim().toLocaleLowerCase():accountKey}`}
    else if(entry.category==='LIC')key=`LIC:${String(entry.details?.policyName||entry.title||entry.id||'Policy').trim().toLocaleLowerCase()}::${String(entry.details?.policyNumber||'').trim()}`;
    else key=`Bonds:${String(entry.details?.bondName||entry.details?.issuer||entry.title||entry.id||'Bond').trim().toLocaleLowerCase()}::${String(entry.details?.isin||entry.details?.bondNumber||'').trim()}`;
    const existing=items.get(key),item={key,category:entry.category,name:entryDisplayName(entry),date,amount:entry.details?.maturityAmount||'',entry};
    if(!existing||date<existing.date||(!existing.amount&&item.amount))items.set(key,item);
  }
  const upcoming=[...items.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.name.localeCompare(b.name));
  if(!upcoming.length)return '';
  const daysLeft=date=>{const [y,m,d]=date.split('-').map(Number);return Math.round((Date.UTC(y,m-1,d)-Date.UTC(year,month-1,day))/86400000)};
  return `<section class="card home-card maturity-radar-card"><div class="row home-card-header"><div><h2>Maturing in next 90 days</h2><p>From your saved investment details</p></div><span class="home-pill">${upcoming.length} due</span></div>${upcoming.map(item=>{const left=daysLeft(item.date);return `<div class="line maturity-radar-row">${badge(item.category)}<div class="line-main"><strong>${esc(item.name)}</strong><span class="muted">${esc(item.category)} | Matures ${dateText(item.date)}</span></div><div class="maturity-radar-value">${item.amount!==''?`<strong class="money">${money(item.amount)}</strong>`:''}<span>${left===0?'Today':`${left} days`}</span></div></div>`}).join('')}</section>`;
}

function valuationTargets(category){
  const entries=data.entries.filter(entry=>entry.category===category),targets=new Map();
  if(category==='Stocks'){
    for(const holding of stockBreakdown(entries).holdings){targets.set(`stock:${holding.ticker}`,{key:`stock:${holding.ticker}`,label:`${holding.ticker}${holding.name&&holding.name!==holding.ticker?` | ${holding.name}`:''}`})}
  }else for(const entry of entries){
    let key,label;
    if(category==='Mutual Fund'){const fund=mutualFundIdentity(entry);key=`fund:${fund.key}`;label=`${fund.name}${fund.folio!=='Not set'?` | Folio #${fund.folio}`:''}`}
    else if(['Recurring Deposit','Fixed Deposit','PPF','EPFO'].includes(category)){key=`account:${depositAccountKey(entry)}`;label=`${entry.details?.bankName||entry.details?.employerName||entry.title||'Account'}${bankAccountNumber(entry)?` | #${bankAccountNumber(entry)}`:''}${category==='Fixed Deposit'&&entry.details?.depositReference?` | ${entry.details.depositReference}`:''}`}
    else if(category==='LIC'){key=`policy:${String(entry.details?.policyName||entry.title||'Policy').trim().toLocaleLowerCase()}::${String(entry.details?.policyNumber||'').trim()}`;label=`${entry.details?.policyName||entry.title||'Policy'}${entry.details?.policyNumber?` | ${entry.details.policyNumber}`:''}`}
    else {label=entryDisplayName(entry);key=`holding:${String(label).trim().toLocaleLowerCase()}`}
    if(!targets.has(key))targets.set(key,{key,label});
  }
  return [{key:'all',label:'Entire category'},...targets.values()];
}

function valuationTargetOptions(category,selectedKey='all'){return valuationTargets(category).map(target=>`<option value="${esc(target.key)}" ${target.key===selectedKey?'selected':''}>${esc(target.label)}</option>`).join('')}

function valuationInvested(category,targetKey,date){
  const entries=data.entries.filter(entry=>entry.category===category&&entry.date<=date);
  if(targetKey==='all')return sumEntries(entries).invested;
  if(category==='Stocks'){
    const ticker=targetKey.slice(6),holdings=stockBreakdown(entries).holdings;
    return holdings.find(holding=>holding.ticker===ticker)?.costBasis||0;
  }
  const matches=entries.filter(entry=>{
    if(category==='Mutual Fund')return `fund:${mutualFundIdentity(entry).key}`===targetKey;
    if(['Recurring Deposit','Fixed Deposit','PPF','EPFO'].includes(category))return `account:${depositAccountKey(entry)}`===targetKey;
    if(category==='LIC'){const key=`policy:${String(entry.details?.policyName||entry.title||'Policy').trim().toLocaleLowerCase()}::${String(entry.details?.policyNumber||'').trim()}`;return key===targetKey}
    return `holding:${String(entryDisplayName(entry)).trim().toLocaleLowerCase()}`===targetKey;
  });
  return sumEntries(matches).invested;
}

function valuationHistory(){
  const months=new Map();
  for(const snapshot of data.valuations){const current=months.get(snapshot.month)||{month:snapshot.month,invested:0,value:0};current.invested+=Number(snapshot.invested)||0;current.value+=Number(snapshot.value)||0;months.set(snapshot.month,current)}
  const points=[...months.values()].sort((a,b)=>a.month.localeCompare(b.month)).slice(-6);
  if(!points.length)return '<div class="valuation-empty"><span>No monthly valuations recorded yet.</span><button class="home-pill" data-screen="valuation">Update valuation</button></div>';
  if(masked)return '<div class="valuation-empty"><span>Monthly valuation values are hidden.</span><button class="home-pill" data-screen="valuation">Update valuation</button></div>';
  const width=320,height=108,pad=12,max=Math.max(1,...points.flatMap(point=>[point.invested,point.value])),min=Math.min(0,...points.flatMap(point=>[point.invested,point.value])),range=Math.max(1,max-min),step=points.length>1?(width-pad*2)/(points.length-1):0;
  const coords=key=>points.map((point,index)=>`${(pad+step*index).toFixed(1)},${(height-pad-((point[key]-min)/range)*(height-pad*2)).toFixed(1)}`).join(' ');
  const monthLabel=month=>{const [year,m]=month.split('-').map(Number);return new Date(year,m-1,1).toLocaleDateString('en-IN',{month:'short'})};
  const latest=points.at(-1);
  return `<div class="valuation-chart-wrap"><svg class="valuation-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Invested and current value across ${points.length} recorded months"><polyline class="valuation-line-invested" points="${coords('invested')}"></polyline><polyline class="valuation-line-current" points="${coords('value')}"></polyline>${points.map((point,index)=>`<circle cx="${(pad+step*index).toFixed(1)}" cy="${(height-pad-((point.invested-min)/range)*(height-pad*2)).toFixed(1)}" r="2.5" class="valuation-point-invested"></circle><circle cx="${(pad+step*index).toFixed(1)}" cy="${(height-pad-((point.value-min)/range)*(height-pad*2)).toFixed(1)}" r="2.5" class="valuation-point-current"></circle>`).join('')}</svg><div class="valuation-month-labels">${points.map(point=>`<span>${esc(monthLabel(point.month))}</span>`).join('')}</div><div class="valuation-legend"><span><i class="is-invested"></i>Invested</span><span><i class="is-current"></i>Current value</span></div><div class="valuation-latest"><span>${esc(monthLabel(latest.month))} recorded</span><strong>${money(latest.value)}</strong></div></div>`;
}

function valuationForm(){
  const category=categories.find(([name])=>data.entries.some(entry=>entry.category===name))?.[0]||categories[0][0],date=today();
  if(!data.entries.length)return '<section class="card valuation-form-card"><h2>Update valuation</h2><p class="muted">Add an investment entry first, then record its monthly current value.</p></section>';
  const existing=data.valuations.slice().sort((a,b)=>b.date.localeCompare(a.date))[0],initialCategory=existing&&data.entries.some(entry=>entry.category===existing.category)?existing.category:category,initialDate=existing?.date||date,month=initialDate.slice(0,7),availableTargets=valuationTargets(initialCategory),initialTargetKey=existing?.category===initialCategory&&availableTargets.some(target=>target.key===existing.targetKey)?existing.targetKey:'all',saved=data.valuations.find(item=>item.month===month&&item.category===initialCategory&&item.targetKey===initialTargetKey);
  return `<section class="card valuation-form-card"><div class="valuation-form-heading"><span class="settings-navigation-icon">${icon('calendar_month')}</span><div><h2>Monthly snapshot</h2><p>Record a holding or category value for this month.</p></div></div><form id="valuation-form"><label>As of date<input name="date" type="date" value="${esc(initialDate)}" required></label><label>Category<select name="category" id="valuation-category">${categories.filter(([name])=>data.entries.some(entry=>entry.category===name)).map(([name])=>`<option value="${esc(name)}" ${name===initialCategory?'selected':''}>${esc(name)}</option>`).join('')}</select></label><label>Holding / scope<select name="targetKey" id="valuation-target">${valuationTargetOptions(initialCategory,initialTargetKey)}</select></label><label>Current value (₹)<input name="value" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Enter current value" value="${esc(saved?.value??'')}" required></label><p class="valuation-form-note">Invested amount is calculated from entries recorded up to this date. Save one category total or individual holdings per month; switching between them replaces the other snapshots for that category and month.</p><button class="primary valuation-submit" type="submit">Save monthly valuation</button></form></section>`;
}

function header(title){return screen==='home'?`<span class="brand-mark">${ascendingLedger}</span><div class="home-brand-copy"><div class="home-brand-title"><h1>Hi, ${esc(data.name)}</h1><button class="home-edit" data-action="name" aria-label="Edit display name">${icon('edit')}</button></div><p class="sub">Your private wealth overview.</p></div><div class="home-header-actions"><button class="home-update-action" data-action="update-app" aria-label="Update WealthNest" title="Update WealthNest" ${updateAvailable?'':'hidden'}>${icon('system_update_alt')}<span>Update</span></button>${isBackupDue()?`<button class="home-backup-dot" data-action="open-backup" aria-label="Backup recommended" title="Backup recommended"><span></span></button>`:''}${data.settings.lock?`<button class="home-lock-action" data-action="home-lock" aria-label="Lock WealthNest now" title="Lock now">${icon('lock')}</button>`:''}</div>`:screen==='activity'||screen==='valuation'?`<button class="portfolio-back" data-action="back" aria-label="Go back">${icon('arrow_back')}</button><h1>${esc(title)}</h1>`:screen==='basket'?`<button class="portfolio-back" data-action="back" aria-label="Go back">${icon('arrow_back')}</button><h1>${esc(title)}</h1><span class="basket-header-badge">${icon('category_stocks')}<span>Stocks</span></span>`:screen==='form'&&mode==='entry'?`<button class="portfolio-back" data-action="back" aria-label="Go back">${icon('arrow_back')}</button><h1>${esc(title)}</h1><span class="basket-header-badge">${icon(categoryVisuals[selected]?.icon||'receipt_long')}<span>${esc(selected)}</span></span>`:`<button class="${screen==='portfolio'||screen==='add'||screen==='settings'||screen==='transaction-detail'?'portfolio-back':'plain'}" data-action="back" aria-label="Go back">${icon('arrow_back')}</button><h1>${esc(title)}</h1>`}

function nav(){return `<div class="nav-items">${[['home','house','Home'],['portfolio','pie_chart','Portfolio'],['add','circle_plus','Add'],['activity','receipt_text','Transactions'],['settings','settings','Settings']].map(([id,ic,label])=>`<button data-screen="${id}" aria-label="${label}" class="nav-item ${(screen===id||(screen==='transaction-detail'&&id==='activity'))?'active ':''}${id==='add'?'nav-add':''}">${id==='add'?`<span class="nav-add-disc">${icon(ic)}</span>`:icon(ic)}<span>${label}</span></button>`).join('')}</div>`}

function home(){
  return renderHome({data,masked,totals,grouped,due,money,badge,valuationHistory,maturityRadar});
}



function portfolio(){
  return renderPortfolio({categories,filter,masked,grouped,portfolioSummary,badge,money});
}

function calendar(){
  return renderCalendar({data,calendarOffset,badge,displayTransactionType,money});
}

function mutualFundIdentity(entry){const name=String(entry.details?.fundName||'').trim(),folio=String(entry.details?.folioNumber||'').trim();return{key:name?`${name.toLocaleLowerCase()}::${folio}`:`entry:${entry.id}`,name:name||entry.title||'Unnamed fund',folio:folio||'Not set'}}

function bankAccountNumber(entry){const number=String(entry.details?.accountNumber||'').trim();if(number||entry.category==='EPFO')return number;const bank=String(entry.details?.bankName||'').trim().toLocaleLowerCase(),numbers=[...new Set(data.entries.filter(item=>item.category===entry.category&&String(item.details?.bankName||'').trim().toLocaleLowerCase()===bank).map(item=>String(item.details?.accountNumber||'').trim()).filter(Boolean))];return numbers.length===1?numbers[0]:''}

function bankAccountKey(entry){return `${String(entry.details?.bankName||'').trim().toLocaleLowerCase()}::${bankAccountNumber(entry)}`}
function depositAccountKey(entry){if(entry.category==='EPFO'){const employer=String(entry.details?.employerName||'').trim().toLocaleLowerCase(),member=String(entry.details?.memberId||'').trim().toLocaleLowerCase(),account=bankAccountNumber(entry).toLocaleLowerCase(),identity=member?`member:${member}`:account?`account:${account}`:`entry:${entry.id||entry.title||''}`;return `epfo:${employer||'employer-not-set'}::${identity}`}const key=bankAccountKey(entry),reference=entry.category==='Fixed Deposit'?String(entry.details?.depositReference||'').trim().toLocaleLowerCase():'';return reference?`${key}::deposit:${reference}`:key}
function fixedDepositRemainingPrincipal(entries){const entered=[...entries].filter(entry=>entry.type==='Withdrawal'&&entry.details?.remainingPrincipal!==''&&Number.isFinite(Number(entry.details.remainingPrincipal))).sort((a,b)=>a.date.localeCompare(b.date)).at(-1);return Math.max(0,entered?Number(entered.details.remainingPrincipal):sumEntries(entries).invested)}
function fixedDepositEstimatedMaturityAmount(entries){const revisedAmount=[...entries].filter(entry=>entry.type==='Withdrawal'&&Number(entry.details?.maturityAmount)>0).sort((a,b)=>a.date.localeCompare(b.date)).at(-1)?.details?.maturityAmount;if(Number(revisedAmount)>0)return Number(revisedAmount);const statedAmount=Number(entries.find(entry=>Number(entry.details?.maturityAmount)>0)?.details?.maturityAmount),originalPrincipal=entries.filter(entry=>entry.type==='Deposit').reduce((sum,entry)=>sum+(Number(entry.amount)||0),0),remainingPrincipal=fixedDepositRemainingPrincipal(entries);return statedAmount>0&&originalPrincipal>0?statedAmount*remainingPrincipal/originalPrincipal:null}
function fixedDepositPrincipalBefore(form){const values=formValues(form),sample={category:'Fixed Deposit',details:{bankName:values.detail_bankName,accountNumber:values.detail_accountNumber,depositReference:values.detail_depositReference}},key=depositAccountKey(sample),excludeId=editingEntryId&&!duplicateEntryMode?editingEntryId:null;return fixedDepositRemainingPrincipal(data.entries.filter(entry=>entry.category==='Fixed Deposit'&&depositAccountKey(entry)===key&&entry.date<=(values.date||today())&&entry.id!==excludeId))}
function updateFixedDepositWithdrawalPreview(form){if(!form||selected!=='Fixed Deposit')return;const type=form.elements.namedItem('type')?.value,isWithdrawal=type==='Withdrawal',isInterest=type==='Interest',isPartial=isWithdrawal&&form.querySelector('#fd-withdrawal-type')?.value!=='Full',primary=form.querySelector('#fd-deposit-interest-card'),withdrawal=form.querySelector('#fd-withdrawal-card'),remaining=form.querySelector('#fd-remaining-card'),withdrawalType=form.querySelector('#fd-withdrawal-type-field');for(const [section,show] of [[primary,!isWithdrawal],[withdrawal,isWithdrawal],[remaining,isPartial]])if(section){section.hidden=!show;section.querySelectorAll('input,select,textarea').forEach(field=>field.disabled=!show)}if(withdrawalType)withdrawalType.hidden=!isWithdrawal;if(primary)primary.querySelectorAll('[data-fd-deposit-field]').forEach(field=>{field.hidden=isInterest;field.querySelectorAll('input,select,textarea').forEach(control=>control.disabled=isInterest)});const source= isWithdrawal?withdrawal:primary,bank=source?.querySelector('#fd-bank')?.value?.trim()||'',account=source?.querySelector('#fd-account')?.value?.trim()||'',reference=source?.querySelector('#fd-reference')?.value?.trim()||'';const bankValue=form.querySelector('#fd-remaining-bank'),accountValue=form.querySelector('#fd-remaining-account'),referenceValue=form.querySelector('#fd-remaining-reference');if(bankValue)bankValue.textContent=bank||'';if(accountValue){accountValue.textContent=account?identifierHash(account):'Last 4 digits';accountValue.classList.toggle('fd-placeholder',!account)}if(referenceValue){referenceValue.textContent=reference||'e.g. FD-01';referenceValue.classList.toggle('fd-placeholder',!reference)}const heading=form.querySelector('#fd-primary-heading');if(heading)heading.textContent=isInterest?'Fixed Deposit Interest Details':'Fixed Deposit Details';const amount=form.querySelector(isWithdrawal?'#fd-withdrawal-amount':'#entry-amount');if(amount)amount.required=true;const available=fixedDepositPrincipalBefore(form),withdrawalAmount=isWithdrawal?(parseMoney(amount?.value)||0):0;if(isWithdrawal&&amount)amount.setCustomValidity(withdrawalAmount>available+0.000001?'Withdrawal amount cannot exceed the remaining principal.':'');const principal=form.querySelector('#fd-remaining-principal');if(principal&&isPartial&&principal.dataset.manuallyEdited!=='true'){principal.value=available>0?Math.max(0,available-withdrawalAmount).toFixed(2):''}}function bankAccountDetail(entries,total,{includeSummary=true}={}){
  if(!['Recurring Deposit','Fixed Deposit','PPF','EPFO'].includes(detailCategory))return '';
  const accounts=new Map();
  for(const entry of entries){
    const key=depositAccountKey(entry);
    if(!accounts.has(key))accounts.set(key,{key,name:String(entry.details?.bankName||entry.details?.employerName||(detailCategory==='EPFO'?'EPFO account':'Bank not set')).trim(),number:'',numbers:[],entries:[]});
    const account=accounts.get(key),number=bankAccountNumber(entry);
    account.entries.push(entry);
    if(number&&!account.numbers.includes(number))account.numbers.push(number);
    if(!account.number&&number)account.number=number;
  }
  const accountValue=account=>detailCategory==='Fixed Deposit'?fixedDepositRemainingPrincipal(account.entries):sumEntries(account.entries).value;
  const accountList=[...accounts.values()].sort((a,b)=>stockHoldingsSort==='value'?(accountValue(b)-accountValue(a))||a.name.localeCompare(b.name):a.name.localeCompare(b.name)||a.number.localeCompare(b.number)||String(a.entries.find(entry=>String(entry.details?.depositReference||'').trim())?.details?.depositReference||'').localeCompare(String(b.entries.find(entry=>String(entry.details?.depositReference||'').trim())?.details?.depositReference||'')));
  const accountRow=(account)=>{const summary=sumEntries(account.entries),isFixedDeposit=detailCategory==='Fixed Deposit',hideTransactionCount=['Fixed Deposit','Recurring Deposit','PPF','EPFO'].includes(detailCategory),reference=String(account.entries.find(entry=>String(entry.details?.depositReference||'').trim())?.details?.depositReference||'').trim(),memberId=String(account.entries.find(entry=>String(entry.details?.memberId||'').trim())?.details?.memberId||'').trim(),accountNumbers=detailCategory==='EPFO'?account.numbers:account.number?[account.number]:[],accountNumberText=accountNumbers.length?accountNumbers.map(number=>esc(identifierHash(number))).join(', '):'Account number not set',accountDescription=`${detailCategory==='EPFO'&&memberId?`Member ID ${esc(memberId)} | `:''}${accountNumbers.length?`Account ending ${accountNumberText}`:'Account number not set'}${reference?` | Deposit Ref ${esc(reference)}`:''}`,transactionText=`${account.entries.length} ${account.entries.length===1?'transaction':'transactions'}`,searchText=`${account.name} ${accountNumbers.join(' ')} ${reference} ${account.entries.map(entry=>entry.details?.memberId||'').join(' ')}`.toLocaleLowerCase();return `<button type="button" class="mutual-fund-group-row deposit-account-row" data-detail-bank-account-key="${esc(account.key)}" data-deposit-search-text="${esc(searchText)}">${badge(detailCategory)}<span class="mutual-fund-group-main"><strong>${esc(account.name)}</strong><span>${accountDescription}${hideTransactionCount?'':` | ${transactionText}`}</span></span><span class="mutual-fund-group-total"><strong>${money(isFixedDeposit?fixedDepositRemainingPrincipal(account.entries):summary.value)}</strong><span>${isFixedDeposit?'Remaining Principal':'Current Value'}</span></span>${icon('chevron_right')}</button>`};
  const closedAccounts=['Recurring Deposit','Fixed Deposit','PPF','EPFO'].includes(detailCategory)?accountList.filter(account=>(detailCategory==='Fixed Deposit'?fixedDepositRemainingPrincipal(account.entries):sumEntries(account.entries).value)<=0.0000001):[],visibleAccounts=['Recurring Deposit','Fixed Deposit','PPF','EPFO'].includes(detailCategory)?accountList.filter(account=>(detailCategory==='Fixed Deposit'?fixedDepositRemainingPrincipal(account.entries):sumEntries(account.entries).value)>0.0000001):accountList;
  if(detailBankAccount){
    const account=accountList.find(item=>item.key===detailBankAccount.key);
    if(account){
      const summary=sumEntries(account.entries),isFixedDeposit=detailCategory==='Fixed Deposit',isEpfo=detailCategory==='EPFO',hasAccountDetailTiles=['Fixed Deposit','Recurring Deposit','PPF','EPFO'].includes(detailCategory),accountNumbers=isEpfo?account.numbers:account.number?[account.number]:[],accountNumberText=accountNumbers.length?accountNumbers.map(identifierHash).join(', '):'Not set',accountInsights=['PPF','EPFO'].includes(detailCategory)?yearlyContributionView(detailCategory,account.entries):['Fixed Deposit','Recurring Deposit'].includes(detailCategory)?depositMaturityView(account.entries,{includeMatured:isFixedDeposit}):'',firstDetail=(key)=>account.entries.find(entry=>String(entry.details?.[key]??'').trim())?.details?.[key],maturityAmount=isFixedDeposit?fixedDepositEstimatedMaturityAmount(account.entries):Number(firstDetail('maturityAmount')),startDate=firstDetail('startDate'),maturityDate=firstDetail('maturityDate'),depositFields=isFixedDeposit?[['Bank Name',account.name],['Account Number',accountNumberText],['Deposit Reference',firstDetail('depositReference')||'Not set'],['Start Date',startDate?dateText(startDate):'Not set'],['Maturity Date',maturityDate?dateText(maturityDate):'Not set'],['Remaining Principal',money(fixedDepositRemainingPrincipal(account.entries))],['Estimated Maturity Amount',maturityAmount!==null?money(maturityAmount):'Not set']]:isEpfo?[['Employer Name',account.name],['Account Number',accountNumberText],['Member ID',firstDetail('memberId')||'Not set'],['Current Value',money(summary.value)]]:[['Bank Name',account.name],['Account Number',accountNumberText],['Start Date',startDate?dateText(startDate):'Not set'],['Maturity Date',maturityDate?dateText(maturityDate):'Not set'],['Current Value',money(summary.value)]];
      const accountSummary=hasAccountDetailTiles?`<section class="card mutual-fund-summary"><div class="stock-detail-metrics deposit-account-detail-metrics">${depositFields.map(([label,value])=>`<div><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}</div></section>`:`<section class="card mutual-fund-summary"><p class="muted">${esc(account.name)}${account.number?` | Account ${esc(identifierHash(account.number))}`:' | Account number not set'}</p><div class="money big">${money(summary.value)}</div><p class="muted">${account.entries.length} transactions | Invested ${money(summary.invested)}</p></section>`;
      const transactionsHeading=hasAccountDetailTiles?`<div class="mf-detail-transactions-heading"><h2>Transactions</h2><span class="portfolio-group-count">${account.entries.length} ${account.entries.length===1?'transaction':'transactions'}</span></div>`:'<h2>Transactions</h2>';
      return `${hasAccountDetailTiles?`${accountSummary}${accountInsights}`:`${accountInsights}${accountSummary}`}<section class="card mutual-fund-transactions">${transactionsHeading}${account.entries.map(entry=>`<div class="line">${badge(detailCategory)}<div class="line-main"><strong>${esc(entry.type==='Withdrawal'&&['PPF','EPFO'].includes(detailCategory)&&['Partial','Full'].includes(entry.details?.withdrawalType)?`Withdrawal (${entry.details.withdrawalType})`:displayTransactionType(entry))} | ${dateText(entry.date)}</strong><span class="muted">${esc(entry.details?.platform||entry.title||detailCategory)}</span></div><span class="money transaction-type-label" data-type="${esc(entry.type)}">${money(entry.type==='Sell'?mutualFundNetSaleAmount(entry):entry.amount)}</span><button class="plain" data-edit-entry="${esc(entry.id)}" aria-label="Edit ${dateText(entry.date)} transaction">${icon('edit')}</button></div>`).join('')}</section>`;
    }
  }
  const searchable=['Fixed Deposit','Recurring Deposit','PPF','EPFO'].includes(detailCategory),accountHeading=detailCategory==='EPFO'?'EPFO Accounts':'Bank Accounts',accountSubheading=detailCategory==='EPFO'?'Accounts grouped by employer and member ID':detailCategory==='Fixed Deposit'?'Deposits grouped by bank account and reference':'Deposits grouped by bank account';
  return `${includeSummary?`<section class="card portfolio-category-summary deposit-portfolio-summary"><div class="mf-summary-heading"><span>${detailCategory==='Fixed Deposit'?'Remaining Principal':detailCategory==='Recurring Deposit'||detailCategory==='PPF'||detailCategory==='EPFO'?'Current Value':'Total Value'}</span><span class="portfolio-group-count">${visibleAccounts.length} ${detailCategory==='Fixed Deposit'?(visibleAccounts.length===1?'Deposit':'Deposits'):(visibleAccounts.length===1?'Account':'Accounts')}</span></div><div class="money big">${money(detailCategory==='Fixed Deposit'?accountList.reduce((sum,account)=>sum+fixedDepositRemainingPrincipal(account.entries),0):total.value)}</div></section>`:''}<section class="card mutual-fund-holdings deposit-bank-accounts"><div class="mf-holdings-heading mf-holdings-heading-count"><div><h2>${accountHeading}</h2><p>${accountSubheading}</p></div><span class="portfolio-group-count">${visibleAccounts.length} ${detailCategory==='Fixed Deposit'?(visibleAccounts.length===1?'deposit':'deposits'):(visibleAccounts.length===1?'account':'accounts')}</span></div>${searchable?`<div class="stock-holdings-controls"><label class="stock-holdings-search mf-holdings-search deposit-account-search">${icon('search')}<input id="deposit-account-search" type="search" placeholder="${detailCategory==='EPFO'?'Search employer, member ID or account...':'Search bank or account...'}" aria-label="Search account"></label><select class="stock-holdings-sort-select" data-holdings-sort="deposit" aria-label="Sort accounts"><option value="az" ${stockHoldingsSort==='az'?'selected':''}>A–Z</option><option value="value" ${stockHoldingsSort==='value'?'selected':''}>Highest Value</option></select></div>`:''}<div class="deposit-account-list">${visibleAccounts.map(accountRow).join('')||`<p class="empty">${['Recurring Deposit','Fixed Deposit','PPF'].includes(detailCategory)&&closedAccounts.length?'No open accounts.':'No bank accounts yet.'}</p>`}${closedAccounts.length?`<details class="mf-closed-funds deposit-closed-accounts"><summary>Closed Accounts <span class="portfolio-group-count">${closedAccounts.length} ${closedAccounts.length===1?'account':'accounts'}</span></summary>${closedAccounts.map(accountRow).join('')}</details>`:''}<p class="empty deposit-account-no-results" hidden>No matching accounts.</p></div></section>`;
}
function stockBreakdown(entries){
  const groupedLines=new Map();
  const sorted=[...entries].filter(entry=>['Buy','Sell'].includes(entry.type)).sort((a,b)=>a.date.localeCompare(b.date));
  for(const entry of sorted){
    const raw=entry.legacy?.rawData??entry.legacy?.fields;
    const lines=entry.basket?.lineItems??(raw?(Array.isArray(raw.lineItems)&&raw.lineItems.length?raw.lineItems:[raw]):[]);
    for(const line of lines){
      const ticker=String(line.ticker||'').trim().toUpperCase(),quantity=Number(line.quantity),gross=Number(line.gross)||quantity*(Number(line.price)||0);
      if(!ticker||!Number.isFinite(quantity)||quantity<=0)continue;
      const holding=groupedLines.get(ticker)||{ticker,name:String(line.stockName||line.name||ticker),quantity:0,averageBuyPrice:0,buyQuantity:0,buyGross:0,sellQuantity:0,soldGross:0,buyCharges:0,sellCharges:0,realized:0};
      const charges=Number(line.charges)||0;
      if(entry.type==='Buy'){
        const oldCost=holding.quantity*holding.averageBuyPrice,newCost=oldCost+gross;
        holding.quantity+=quantity;holding.averageBuyPrice=holding.quantity?newCost/holding.quantity:0;
        holding.buyQuantity+=quantity;holding.buyGross+=gross;holding.buyCharges+=charges;
      }else{
        const sold=Math.min(quantity,holding.quantity),cost=sold*holding.averageBuyPrice;
        holding.quantity=Math.max(0,holding.quantity-sold);holding.sellQuantity+=quantity;holding.soldGross+=gross;holding.sellCharges+=charges;holding.realized+=gross-cost;
        if(holding.quantity===0)holding.averageBuyPrice=0;
      }
      groupedLines.set(ticker,holding);
    }
  }
  const all=[...groupedLines.values()].map(item=>({...item,costBasis:item.quantity*item.averageBuyPrice})).sort((a,b)=>a.ticker.localeCompare(b.ticker));
  return {holdings:all.filter(item=>item.quantity>0.0000001),closedHoldings:all.filter(item=>item.quantity<=0.0000001),unknownRealizedBasis:false};
}

function stockTickerTransactions(entries,ticker){
  return entries.flatMap(entry=>{
    if(!['Buy','Sell','Dividend','Dividends'].includes(entry.type))return [];
    const raw=entry.legacy?.rawData??entry.legacy?.fields;
    const lines=entry.basket?.lineItems??(raw?(Array.isArray(raw.lineItems)&&raw.lineItems.length?raw.lineItems:[raw]):[]);
    return lines.filter(line=>String(line.ticker||'').trim().toUpperCase()===ticker).map(line=>({entry,line}));
  }).sort((a,b)=>b.entry.date.localeCompare(a.entry.date));
}

function stockBreakdownView(entries){
  const {holdings,closedHoldings,unknownRealizedBasis}=stockBreakdown(entries);
  if(!holdings.length&&!closedHoldings.length)return '<section class="card category-summary-card"><h2>Stock holdings</h2><p class="empty">No stock basket details are available yet.</p></section>';
  const quantityFormat=new Intl.NumberFormat('en-IN',{maximumFractionDigits:6});
  const closedSection=closedHoldings.length?`<details class="stock-closed-holdings"><summary>Closed Holdings <span class="portfolio-group-count">${closedHoldings.length} ${closedHoldings.length===1?'ticker':'tickers'}</span></summary><div class="stock-closed-list">${closedHoldings.map(item=>{const count=stockTickerTransactions(entries,item.ticker).length;return `<button type="button" class="stock-closed-row" data-detail-stock-ticker="${esc(item.ticker)}">${badge('Stocks')}<span><strong>${esc(item.ticker)}</strong><small>${esc(item.name)} | 0 shares | ${count} ${count===1?'transaction':'transactions'}</small></span>${icon('chevron_right')}</button>`}).join('')}</div></details>`:'';
  const sortedHoldings=[...holdings].sort((a,b)=>stockHoldingsSort==='value'?(b.quantity*b.averageBuyPrice-a.quantity*a.averageBuyPrice)||a.ticker.localeCompare(b.ticker):a.ticker.localeCompare(b.ticker));
  return `<section class="card stock-breakdown-card"><div class="stock-holdings-heading stock-holdings-heading-count"><div><h2>Stock Holdings</h2><p>Holdings grouped by stock ticker</p></div><span class="portfolio-group-count">${holdings.length} ${holdings.length===1?'ticker':'tickers'}</span></div><div class="stock-holdings-controls"><label class="stock-holdings-search">${icon('search')}<input id="stock-ticker-search" type="search" placeholder="Search ticker or company..." aria-label="Search stock ticker or company"></label><select id="stock-ticker-sort" class="stock-holdings-sort-select" aria-label="Sort stock holdings"><option value="az" ${stockHoldingsSort==='az'?'selected':''}>A–Z</option><option value="value" ${stockHoldingsSort==='value'?'selected':''}>Highest Value</option></select></div><div class="stock-holding-list">${sortedHoldings.map(item=>`<article class="stock-holding-item" data-stock-search-text="${esc(`${item.ticker} ${item.name}`.toLowerCase())}"><button type="button" class="stock-holding-main" data-detail-stock-ticker="${esc(item.ticker)}">${badge('Stocks')}<span class="stock-holding-name"><strong>${esc(item.ticker)}</strong><span>${esc(item.name)}</span></span><span class="stock-holding-invested"><strong class="money">${money(item.quantity*item.averageBuyPrice)}</strong><span>Invested (Remaining)</span></span>${icon('chevron_right')}</button><div class="stock-holding-metrics"><div><span>Shares Held</span><strong>${quantityFormat.format(item.quantity)}</strong></div><div><span>Average Buy Price</span><strong class="money">${money(item.averageBuyPrice)}</strong></div></div></article>`).join('')}${closedSection}<p class="empty stock-holdings-no-results" hidden>No matching stocks.</p></div>${unknownRealizedBasis?'<p class="muted stock-breakdown-note">Some sale entries do not have an original cost basis, so their realized P&amp;L is not included.</p>':''}</section>`;
}
function maturityDateFor(entry){
  const details=entry.details||{};
  if(details.maturityDate)return details.maturityDate;
  if(!details.startDate||!Number(details.tenureMonths))return '';
  const start=new Date(`${details.startDate}T00:00:00`);
  if(Number.isNaN(start.getTime()))return '';
  const monthIndex=start.getFullYear()*12+start.getMonth()+Number(details.tenureMonths),year=Math.floor(monthIndex/12),month=monthIndex%12;
  const day=Math.min(start.getDate(),new Date(year,month+1,0).getDate());
  return `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}

function depositMaturityView(entries,{includeMatured=false}={}){
  const deposits=entries.filter(entry=>entry.type==='Deposit');
  const accounts=new Map();
  for(const entry of deposits){
    const key=depositAccountKey(entry),account=accounts.get(key)||{key,name:String(entry.details?.bankName||entry.title||'Deposit account').trim(),number:bankAccountNumber(entry),entries:[],details:entry.details||{}};
    account.entries.push(entry);
    accounts.set(key,account);
  }
  const active=[...accounts.values()].map(account=>{
    const maturityDate=maturityDateFor(account.entries.at(-1));
    const accountTransactions=entries.filter(entry=>depositAccountKey(entry)===account.key);
    const startDate=account.details.startDate||account.entries[0]?.date||'';
    const tenure=Number(account.details.tenureMonths)||0;
    const remaining=maturityDate?Math.ceil((new Date(`${maturityDate}T00:00:00`)-new Date(`${today()}T00:00:00`))/86400000):Infinity;
    const currentValue=includeMatured?fixedDepositRemainingPrincipal(accountTransactions):sumEntries(accountTransactions).value;
    let elapsed=0;
    if(startDate&&tenure){const start=new Date(`${startDate}T00:00:00`),now=new Date(`${today()}T00:00:00`);elapsed=Math.max(0,(now.getFullYear()-start.getFullYear())*12+now.getMonth()-start.getMonth()+(now.getDate()-start.getDate())/30)}
    return {...account,maturityDate,startDate,tenure,elapsed:Math.min(tenure,elapsed),progress:tenure?Math.min(100,Math.max(0,elapsed/tenure*100)):0,remaining,currentValue};
  }).filter(account=>account.currentValue>0.0000001&&(includeMatured||account.remaining===Infinity||account.remaining>=0)).sort((a,b)=>a.remaining-b.remaining||a.name.localeCompare(b.name));
  if(!active.length)return `<section class="card deposit-maturity-card"><h2>Active Deposits</h2><p class="empty">${includeMatured?'No deposits with a remaining balance.':'No active deposits with a future maturity date.'}</p></section>`;
  return `<section class="card deposit-maturity-card"><div class="category-detail-heading"><div><h2>Active Deposits</h2><p class="muted">Sorted by nearest maturity date</p></div></div>${active.map(account=>{const reference=String(account.details?.depositReference||'').trim();return `<article class="deposit-maturity-row"><div class="deposit-maturity-top"><div><strong>${esc(account.name)}${reference?` | ${esc(reference)}`:''}</strong><span>${account.number?`Account ending ${esc(identifierHash(account.number))}`:'Account number not set'}</span></div><div class="deposit-maturity-value"><strong class="money">${money(account.currentValue)}</strong>${account.remaining<0?'<span class="home-due-status is-overdue">Matured</span>':''}</div></div><div class="deposit-maturity-meta"><span>${account.remaining<0?'Matured':'Matures'} ${account.maturityDate?dateText(account.maturityDate):'Date not set'}</span><span>${account.tenure?`${Math.floor(account.elapsed)} / ${account.tenure} months`:'Tenure not set'}</span></div>${account.tenure?`<div class="deposit-progress" role="progressbar" aria-label="Deposit tenure elapsed" aria-valuemin="0" aria-valuemax="${account.tenure}" aria-valuenow="${Math.floor(account.elapsed)}"><span style="width:${account.progress.toFixed(1)}%"></span></div>`:'<p class="muted">Add a start date and tenure to show progress.</p>'}</article>`}).join('')}</section>`;
}

function financialYear(entry){
  const supplied=String(entry.details?.financialYear||'').trim();
  if(/^\d{4}\s*[-–/]\s*\d{2,4}$/.test(supplied))return supplied.replace(/\s+/g,' ').replace('-', '–').replace('/', '–');
  const date=new Date(`${entry.date}T00:00:00`),year=date.getFullYear(),start=date.getMonth()<3?year-1:year;
  return `${start}–${String(start+1).slice(-2)}`;
}

function yearlyContributionView(category,entries){
  const totalsByYear=new Map();
  for(const entry of entries){
    if(category==='LIC'&&entry.type!=='Premium')continue;
    const year=financialYear(entry),summary=totalsByYear.get(year)||{contribution:0,total:0,entries:0,deposits:0,interest:0,withdrawals:0};
    const amount=Math.abs(Number(entry.amount)||0);
    summary.entries++;
    if(category==='PPF'||category==='EPFO'){
      if(entry.type==='Deposit')summary.deposits+=amount;
      else if(entry.type==='Interest')summary.interest+=amount;
      else if(entry.type==='Withdrawal')summary.withdrawals+=amount;
    }else{
      summary.total+=amount;
      if(entry.type==='Premium')summary.contribution+=amount;
    }
    totalsByYear.set(year,summary);
  }
  const years=[...totalsByYear].sort(([a],[b])=>b.localeCompare(a));
  if(!years.length)return '';
    if(category==='LIC'){const maxPremium=Math.max(...years.map(([,summary])=>summary.total));return `<section class="card yearly-contribution-card"><div class="category-detail-heading"><div><h2>Yearly Premiums</h2><p class="muted">Premiums paid in each financial year. Bar length compares years shown, not a payment target.</p></div></div>${years.map(([year,summary])=>`<article class="yearly-contribution-row"><div class="yearly-contribution-heading"><strong>${esc(year)}</strong><span class="money">Premiums Paid ${money(summary.total)}</span></div><div class="yearly-contribution-track" role="img" aria-label="${esc(year)} premiums paid ${money(summary.total)}, relative to highest year"><span style="width:${maxPremium?Math.min(100,summary.total/maxPremium*100).toFixed(1):0}%"></span></div><div class="yearly-contribution-footer"><span>${summary.entries} ${summary.entries===1?'premium entry':'premium entries'}</span></div></article>`).join('')}</section>`}
  if(category==='PPF'||category==='EPFO')return `<section class="card yearly-contribution-card"><div class="category-detail-heading"><div><h2>Yearly ${category==='PPF'?'PPF':'EPFO'} activity</h2><p class="muted">Annual contributions, interest, and withdrawals. Net change is calculated separately.</p></div></div>${years.map(([year,summary])=>{const netChange=summary.deposits+summary.interest-summary.withdrawals,grossActivity=summary.deposits+summary.interest+summary.withdrawals,flows=[[category==='PPF'?'Deposits':'Contributions',summary.deposits,'deposit'],['Interest',summary.interest,'interest'],['Withdrawals',summary.withdrawals,'withdrawal']];return `<article class="yearly-contribution-row"><div class="yearly-contribution-heading"><strong>${esc(year)}</strong><span>${summary.entries} ${summary.entries===1?'entry':'entries'}</span></div><div class="ppf-yearly-flow-track" role="img" aria-label="${category==='PPF'?'Deposits':'Contributions'} ${money(summary.deposits)}, interest ${money(summary.interest)}, withdrawals ${money(summary.withdrawals)}">${flows.map(([label,value,kind])=>`<span class="is-${kind}" style="width:${grossActivity?value/grossActivity*100:0}%" title="${label} ${money(value)}"></span>`).join('')}</div><div class="ppf-yearly-legend">${flows.map(([label,value,kind])=>`<div class="ppf-yearly-legend-item"><span class="ppf-yearly-dot is-${kind}"></span><span>${label}</span><strong class="money">${money(value)}</strong></div>`).join('')}<div class="ppf-yearly-legend-item"><span class="ppf-yearly-dot is-net-change"></span><span>Net Change</span><strong class="money">${money(netChange)}</strong></div></div></article>`}).join('')}</section>`;
  return `<section class="card yearly-contribution-card"><div class="category-detail-heading"><div><h2>Yearly contributions</h2><p class="muted">Contribution or premiums compared with each financial year total</p></div></div>${years.map(([year,summary])=>`<article class="yearly-contribution-row"><div class="yearly-contribution-heading"><strong>${esc(year)}</strong><span class="money">${money(summary.total)} total</span></div><div class="yearly-contribution-track" role="img" aria-label="${money(summary.contribution)} contribution out of ${money(summary.total)} total"><span style="width:${summary.total?Math.min(100,summary.contribution/summary.total*100).toFixed(1):0}%"></span></div><div class="yearly-contribution-footer"><span>Premiums ${money(summary.contribution)}</span><span>${summary.entries} entries</span></div></article>`).join('')}</section>`;
}

function mutualFundNetSaleAmount(entry){const nav=Number(entry.fundFigures?.nav??entry.details?.nav)||0,units=Number(entry.fundFigures?.units??entry.details?.units)||0,charges=Number(entry.details?.charges)||0;return nav>0&&units>0?Math.max(0,nav*units-charges):Number(entry.amount)||0}

function mutualFundGrossAmount(entry){const charges=Number(entry.details?.charges)||0;if(entry.type==='Sell'){const nav=Number(entry.fundFigures?.nav??entry.details?.nav)||0,units=Number(entry.fundFigures?.units??entry.details?.units)||0;return nav*units||mutualFundNetSaleAmount(entry)+charges}return Math.max(0,(Number(entry.amount)||0)-charges)}

function mutualFundPosition(entries){
  let invested=0,units=0,redeemedAmount=0,redeemedUnits=0,realizedProfit=0;
  for(const entry of [...entries].sort((a,b)=>a.date.localeCompare(b.date))){
    const entryUnits=Number(entry.fundFigures?.units??entry.details?.units)||0;
    if(entry.type==='Sell'){
      const average=units>0?invested/units:0,proceeds=mutualFundNetSaleAmount(entry),cost=entryUnits*average;
      invested=Math.max(0,invested-cost);units=Math.max(0,units-entryUnits);redeemedAmount+=proceeds;redeemedUnits+=entryUnits;realizedProfit+=proceeds-cost;
    }else if(['Lumpsum','SIP'].includes(entry.type)){invested+=Number(entry.amount)||0;units+=entryUnits;}
  }
  return {invested,units,redeemedAmount,redeemedUnits,realizedProfit,avgNav:units?invested/units:0};
}

function mutualFundRealizedProfits(entries){
  let invested=0,units=0;
  const profits=new Map();
  for(const entry of [...entries].sort((a,b)=>a.date.localeCompare(b.date))){
    const entryUnits=Number(entry.fundFigures?.units??entry.details?.units)||0;
    if(entry.type==='Sell'){
      const averageCost=units>0?invested/units:0;
      profits.set(entry.id,mutualFundNetSaleAmount(entry)-entryUnits*averageCost);
      invested-=entryUnits*averageCost;
      units-=entryUnits;
    }else{
      invested+=Number(entry.amount)||0;
      units+=entryUnits;
    }
  }
  return profits;
}

function categoryDetail(){
  return renderCategoryDetail({data,detailCategory,detailFund,detailStockTicker,holdingsSort:stockHoldingsSort,badge,money,mutualFundIdentity,mutualFundPosition,mutualFundRealizedProfits,mutualFundNetSaleAmount,stockBreakdown,stockBreakdownView,stockTickerTransactions,bankAccountDetail,yearlyContributionView,displayTransactionType});
}

function add(){
  return renderAdd({addCategoryOrder,categoryData,categoryVisuals,groups,colors});
}

// Category entry forms

// Shared category form: common transaction fields, then the selected category fields.

const { updateRecurringDepositPreview, amountLabel, updatePpfForm, updateEpfoRemainingPreview, updateLicForm, form, stockRow, basketForm, updateBasketEstimate, renumberStockRows } = createForms(() => ({ data, selected, mode, editingEntryId, duplicateEntryMode, categoryVisuals, money, bankAccountKey, depositAccountKey, formValues, formatMoneyField }));

function activity(){
  return renderTransactions({data,categories,filter,search,activitySort,activityFlow,activityDateRange,activityStartDate,activityEndDate,activityCategory,activityMonthOffset,showActivityFilters,entryBadge,entryDisplayName,displayTransactionType,mutualFundGrossAmount,money});
}

function transactionDetail(){
  return renderTransactionDetail({data,selectedTransactionId,entryBadge,displayTransactionType,depositAccountKey,mutualFundGrossAmount,money});
}

function showLockSetup(lockImmediately=false){
  if($('#lock-setup-overlay'))return;
  lockAfterSetup=lockImmediately;
  showLockSetupDialog();
}

function settings(){
  return renderSettings({data,categories,settingsPage,editingReminderId,backupDirectory,backupStatusKey:BACKUP_STATUS_KEY,backupDue:isBackupDue(),supportsBackupFolder,money});
}

function render(){const currentRoute=captureRoute();if(lastRenderedRoute&&routeKey(currentRoute)!==routeKey(lastRenderedRoute)&&!restoringNavigation){navigationHistory.push(lastRenderedRoute);if(navigationHistory.length>50)navigationHistory.shift()}lastRenderedRoute=currentRoute;$('#header').classList.toggle('section-sticky',unlocked&&(screen==='home'||screen==='portfolio'||screen==='add'||screen==='activity'||screen==='settings'||screen==='transaction-detail'||screen==='valuation'));$('#header').classList.toggle('settings-header',unlocked&&screen==='settings');$('#header').classList.toggle('add-header',unlocked&&(screen==='add'||screen==='basket'));$('#header').classList.toggle('activity-header',unlocked&&(screen==='activity'||screen==='transaction-detail'));if(!unlocked){$('#header').innerHTML='';$('#header').className='header welcome-header';$('#nav').innerHTML='';$('#main').classList.add('welcome-content');$('#main').innerHTML=`<section class="unlock-screen"><div class="unlock-card"><div class="unlock-logo-wrap"><div class="welcome-logo-glow" aria-hidden="true"></div><div class="unlock-logo-card">${ascendingLedger}</div></div><h1>Unlock Wealth<span>Nest</span></h1><p class="unlock-subtitle">Enter your 4-digit PIN to continue.</p><form id="unlock-form" class="unlock-form"><label for="unlock-pin" class="sr-only">4-digit PIN</label><input id="unlock-pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="••••" autocomplete="current-password" required autofocus><button class="primary unlock-submit">${icon('lock')}<span>Unlock</span></button></form><p id="error" class="error unlock-error"></p><p class="unlock-trust">${icon('verified_user')}<span>Private &amp; stored on this device</span></p></div></section>`;return}if(screen==='welcome'){$('#header').innerHTML='';$('#header').className='header welcome-header';$('#nav').innerHTML='';$('#main').innerHTML=welcome();$('#main').classList.add('welcome-content');return}$('#header').classList.remove('welcome-header');$('#main').classList.remove('welcome-content');const titles={basket:'Stock basket',calendar:'Calendar',detail:detailStockTicker?.ticker||detailFund?.name||detailCategory,portfolio:'Portfolio',add:'Add Investment',activity:'Transactions','transaction-detail':'Transaction Details',valuation:'Update valuation',settings:settingsPage==='backup'?'Device Backup':settingsPage==='csv'?'Export CSV':settingsPage==='reminders'?'Reminders':'Settings',form:mode==='account'?'Add Accounts':'Add Investment'};$('#header').innerHTML=header(titles[screen]);$('#nav').innerHTML=nav();$('#main').innerHTML=({home,portfolio,calendar,detail:categoryDetail,add,activity,'transaction-detail':transactionDetail,valuation:valuationForm,settings,form,basket:()=>basketForm()}[screen])();if(screen==='form'&&mode==='entry'&&editingEntryId){const entry=data.entries.find(e=>e.id===editingEntryId);const form=$('#entry-form');if(entry&&form&&selected!=='Mutual Fund'){for(const [key,value] of Object.entries(entry)){const field=form.elements.namedItem(key);if(field&&typeof value!=='object')field.value=value??''}for(const [key,value] of Object.entries(entry.details||{})){const field=form.elements.namedItem('detail_'+key);if(field)field.value=value??''}}}formatMoneyInputs($('#main'));if(screen==='form'&&selected==='Fixed Deposit')updateFixedDepositWithdrawalPreview($('#entry-form'));if(screen==='form'&&selected==='Recurring Deposit')updateRecurringDepositPreview($('#entry-form'));if(screen==='form'&&selected==='PPF')updatePpfForm($('#entry-form'))}

function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

async function hash(pin){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pin));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}

document.addEventListener('click',ev=>{if(ev.target.closest('[data-clear-activity-search]')){search='';render();$('#search')?.focus();return}if(!ev.target.closest('[data-clear-activity-filters]'))return;activityDateRange='all';activityStartDate='';activityEndDate='';activityCategory='All';filter='All';activitySort='Newest';activityFlow='All';render()});

document.addEventListener('click',ev=>{const accountButton=ev.target.closest('button[data-detail-bank-account-key]');if(accountButton){const entry=data.entries.find(item=>item.category===detailCategory&&depositAccountKey(item)===accountButton.dataset.detailBankAccountKey);if(entry){detailBankAccount={key:depositAccountKey(entry)};screen='detail';render()}ev.preventDefault();ev.stopImmediatePropagation();return}if(ev.target.closest('[data-detail-category],[data-screen]'))detailBankAccount=null});
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.detailStockTicker){detailStockTicker={ticker:b.dataset.detailStockTicker};screen='detail';render();ev.preventDefault();ev.stopImmediatePropagation();return}if(b.dataset.detailPolicyKey){detailFund={key:b.dataset.detailPolicyKey};render();ev.preventDefault();ev.stopImmediatePropagation();return}if(b.dataset.detailFundKey){const entry=data.entries.find(item=>item.category==='Mutual Fund'&&mutualFundIdentity(item).key===b.dataset.detailFundKey);if(!entry)return;detailFund=mutualFundIdentity(entry);screen='detail';render();ev.preventDefault();ev.stopImmediatePropagation();return}if(b.dataset.screen||b.dataset.detailCategory){detailFund=null;detailStockTicker=null}});

document.addEventListener('click',async ev=>{if(ev.target.id==='app-dialog-overlay'){closeAppDialog(false);
    return}
  if(ev.target.id==='name-dialog-overlay'){closeNameDialog();
    return}
  const allocationSegment=ev.target.closest('[data-allocation-filter]');
  if(allocationSegment){filter=allocationSegment.dataset.allocationFilter;
    render();
    return}
  const detail=ev.target.closest('[data-entry-detail]');
  if(detail){openTransactionDetail(detail.dataset.entryDetail);
    return}
  const b=ev.target.closest('button');
  if(!b)return;
  if(b.dataset.action==='undo-delete'){undoDelete();return}
  if(b.dataset.action==='app-dialog-confirm'){closeAppDialog(true);
    return}
  if(b.dataset.action==='app-dialog-cancel'){closeAppDialog(false);
    return}
  if(b.dataset.shareEntry){const entry=data.entries.find(item=>item.id===b.dataset.shareEntry);
    if(!entry)return;
    b.disabled=true;
    try{await shareTransactionImage(entry)}
    catch(error){showAppMessage('Unable to create the transaction page image. Please try again.')}
    finally{b.disabled=false}
    return}
  if(b.dataset.settingsPage){settingsPage=b.dataset.settingsPage;
    screen='settings';
    render();
    return}
  if(b.dataset.screen){if(b.dataset.screen==='settings')settingsPage='';
    if(b.dataset.screen==='add')mode='entry';
    screen=b.dataset.screen;
    filter='All';
    search='';
    render();
    return}
  if(b.dataset.action==='get-started'){localStorage.setItem(WELCOME_KEY,'1');
    screen='home';
    render();
    return}
  if(b.hasAttribute('data-toggle-activity-filters')){if(showActivityFilters){showActivityFilters=false;
      activityDateRange='all';
      activityStartDate='';
      activityEndDate='';
      activityCategory='All';
      filter='All';
      activitySort='Newest';
      activityFlow='All'}
    else{showActivityFilters=true}render();
    return}
  if(b.hasAttribute('data-activity-month-picker')){openMonthPicker(b,Number(b.dataset.year),Number(b.dataset.month),(year,month)=>{const now=new Date();activityMonthOffset=(year-now.getFullYear())*12+(month-now.getMonth());render()});
    return}
  if(b.dataset.activityMonthStep){activityMonthOffset+=Number(b.dataset.activityMonthStep);
    render();
    return}
  if(b.dataset.filter){filter=b.dataset.filter;
    render();
    return}
  if(b.hasAttribute('data-calculate-epf')){const form=$('#entry-form');
    const values=formValues(form);
    try{const amount=form.elements.namedItem('amount');
      amount.value=epfContribution(values.detail_employeeContribution,values.detail_employerContribution).toFixed(2);
      formatMoneyField(amount)}
    catch(error){showAppMessage(error.message)}
    return}
  if(b.hasAttribute('data-project-deposit')){const form=$('#entry-form');
    const values=formValues(form);
    try{if(!['Buy','Deposit','SIP'].includes(values.type))throw Error('Choose a contribution type for a projection.');
      const result=depositProjection(selected,values.amount,values.detail_interestRate,values.detail_tenureMonths);
      $('#deposit-projection').textContent=`Illustrative total contributions: ${money(result.invested)} | Interest: ${money(result.interest)} | Estimated maturity: ${money(result.maturity)}. This is not the current balance.`}
    catch(error){$('#deposit-projection').textContent=error.message}
    return}
  if(b.hasAttribute('data-calculate-trade')){const form=$('#entry-form');
    const values=formValues(form);
    const details=Object.fromEntries(Object.entries(values).filter(([key])=>key.startsWith('detail_')).map(([key,value])=>[key.slice(7),value]));
    try{const amount=form.elements.namedItem('amount');
      amount.value=tradeAmount(selected,details,values.type).toFixed(2);
      formatMoneyField(amount)}
    catch(error){showAppMessage(error.message)}
    return}
  if(b.hasAttribute('data-add-stock')){$('#basket-rows').insertAdjacentHTML('beforeend',stockRow());
    formatMoneyInputs($('#basket-rows .basket-row:last-child'));
    return}
  if(b.hasAttribute('data-remove-stock')){const rows=document.querySelectorAll('.basket-row');
    if(rows.length>1)b.closest('.basket-row').remove();
    else showAppMessage('Keep at least one stock.');
    return}
  if(b.dataset.calendar){calendarOffset+=Number(b.dataset.calendar);
    render();
    return}
  if(b.dataset.detailCategory){detailCategory=b.dataset.detailCategory;
    screen='detail';
    render();
    return}
  if(b.dataset.toggleAccount){const account=data.accounts.find(a=>a.id===b.dataset.toggleAccount);
    if(account){account.status=account.status==='CLOSED'?'ACTIVE':'CLOSED';
      save();
      render()}
    return}
  if(b.dataset.editAccount){const account=data.accounts.find(a=>a.id===b.dataset.editAccount);
    if(!account)return;
    editingAccountId=account.id;
    selected=account.category;
    mode='account';
    screen='form';
    render();
    return}
  if(b.dataset.category){editingAccountId=null;
    editingEntryId=null;
    selected=b.dataset.category;
    screen=selected==='Stocks'&&mode==='entry'?'basket':'form';
    if(screen==='basket')window.scrollTo(0,0);
    render();
    return}
  if(b.dataset.editEntry){const e=data.entries.find(x=>x.id===b.dataset.editEntry);
    if(!e)return;
    editingEntryId=e.id;
    duplicateEntryMode=false;
    editingAccountId=null;
    selected=e.category;
    mode='entry';
    screen=e.basket?'basket':'form';
    render();
    return}
  if(b.dataset.reminderEdit){editingReminderId=b.dataset.reminderEdit;
    settingsPage='reminders';
    screen='settings';
    render();
    return}
  if(b.hasAttribute('data-reminder-cancel')){editingReminderId=null;
    render();
    return}
  if(b.dataset.reminderDelete){const index=data.reminders.findIndex(item=>item.id===b.dataset.reminderDelete);if(index<0)return;const [deleted]=data.reminders.splice(index,1);
    if(editingReminderId===b.dataset.reminderDelete)editingReminderId=null;
    if(save()){render();showUndoToast('Reminder deleted',()=>{data.reminders.splice(Math.min(index,data.reminders.length),0,deleted);if(save())render()})}else render();
    return}
  if(b.dataset.reminderDone||b.dataset.reminderSkip){const reminderId=b.dataset.reminderDone||b.dataset.reminderSkip,reminder=data.reminders.find(r=>r.id===reminderId);
    if(reminder){if(reminder.frequency==='once'){reminder.completed=true}
      else{const dueDate=reminder.dueDate;
        const [y,m,d]=dueDate.split('-').map(Number),after=new Date(Date.UTC(y,m-1,d+1)).toISOString().slice(0,10),next=nextDueDate(reminder.dueDate,reminder.frequency,after,reminder.endDate||'');
        if(next)reminder.dueDate=next;
        else reminder.completed=true}save();
      render()}
    return}
  if(b.dataset.duplicateEntry){const original=data.entries.find(item=>item.id===b.dataset.duplicateEntry);
    if(!original)return;
    editingEntryId=original.id;
    duplicateEntryMode=true;
    selected=original.category;
    mode='entry';
    screen=selected==='Stocks'?'basket':'form';
    render();
    return}
  if(b.dataset.deleteEntry){const index=data.entries.findIndex(item=>item.id===b.dataset.deleteEntry);if(index<0)return;const [deleted]=data.entries.splice(index,1);
    if(screen==='transaction-detail')screen='activity';
    selectedTransactionId=null;
    if(save()){render();showUndoToast('Transaction deleted',()=>{data.entries.splice(Math.min(index,data.entries.length),0,deleted);if(save())render()})}else render();
    return}
  if(b.dataset.deleteAccount){const index=data.accounts.findIndex(item=>item.id===b.dataset.deleteAccount);if(index<0)return;const [deleted]=data.accounts.splice(index,1);
    if(save()){render();showUndoToast('Account deleted',()=>{data.accounts.splice(Math.min(index,data.accounts.length),0,deleted);if(save())render()})}else render();
    return}
  switch(b.dataset.action){case'back':goBack();
    break;
    case'name':showNameDialog(data.name||'');
    break;
    case'cancel-name-dialog':closeNameDialog();
    break;
    case'mask':masked=!masked;
    render();
    break;
    case'cancel-lock-setup':lockAfterSetup=false;
    $('#lock-setup-overlay')?.remove();
    break;
    case'update-app':window.dispatchEvent(new Event('wealthnest:apply-update'));
    break;
    case'open-backup':screen='settings';
    settingsPage='backup';
    render();
    break;
    case'home-lock':if(!data.settings.pinHash){showLockSetup(true)}
    else{if(!data.settings.lock){data.settings.lock=true;
        if(!save())break}unlocked=false;
      screen='home';
      render()}break;
    case'install-app':window.dispatchEvent(new Event('wealthnest:install'));
    break;
    case'clear-local-data':if(await showAppConfirm('Clear all WealthNest data stored on this device? This cannot be undone.')){clearUndoToasts();localStorage.removeItem(KEY);
      localStorage.removeItem(BACKUP_STATUS_KEY);
      localStorage.removeItem(WELCOME_KEY);
      data=initial();
      lastSavedData=JSON.stringify(data);
      navigationHistory=[];
      screen='welcome';
      filter='All';
      search='';
      editingAccountId=null;
      editingEntryId=null;
      editingReminderId=null;
      duplicateEntryMode=false;
      selectedTransactionId=null;
      detailCategory='';
      detailFund=null;
      detailStockTicker=null;
      detailBankAccount=null;
      settingsPage='';
      lockAfterSetup=false;
      selected='';
      unlocked=true;
      render()}break;
    case'backup':{const filename=`wealthnest-backup-${backupTimestamp()}.json`,content=JSON.stringify(data,null,2);
      try{if(!backupDirectory||!await writeBackupToFolder(backupDirectory,filename,content))download(filename,content,'application/json');
        localStorage.setItem(BACKUP_STATUS_KEY,new Date().toISOString());
        if(screen==='settings')render()}
      catch(error){showAppMessage(`Could not save to the selected folder. ${error.message||'Choose another folder or use the normal download option.'}`)}break}case'choose-backup-folder':try{backupDirectory=await window.showDirectoryPicker({mode:'readwrite'});
      await saveBackupFolder(backupDirectory);
      render()}
    catch(error){if(error.name!=='AbortError')showAppMessage('Unable to remember this folder in your browser.')}break;
    case'forget-backup-folder':try{await forgetBackupFolder();
      backupDirectory=null;
      render()}
    catch{showAppMessage('Could not forget the selected backup folder.')}break;
    case'restore':$('#restore-file').click();
    break;
    case'csv':{const period=$('#export-period')?.value||'all',category=$('#export-category')?.value||'',types=[...document.querySelectorAll('.export-type-check:checked')].map(input=>input.value),account=$('#export-account')?.value||'';
      const now=new Date(),todayKey=today();
      let start='',end=todayKey;
      if(period==='this-month')start=`${todayKey.slice(0,7)}-01`;
      else if(period==='last-month'){const d=new Date(now.getFullYear(),now.getMonth()-1,1);
        start=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`;
        const lastDay=new Date(now.getFullYear(),now.getMonth(),0);
        end=`${lastDay.getFullYear()}-${String(lastDay.getMonth()+1).padStart(2,'0')}-${String(lastDay.getDate()).padStart(2,'0')}`}
      else if(period==='3m'){const d=new Date(now.getFullYear(),now.getMonth()-3,1),day=Math.min(now.getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate());
        start=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`}
      else if(period==='custom'){start=$('#export-start')?.value||'';
        end=$('#export-end')?.value||todayKey;
        if(start&&end<start){showAppMessage('The end date must be on or after the start date.');
          break}}
      const entries=data.entries.filter(e=>(!start||e.date>=start)&&(!end||e.date<=end)&&(!category||e.category===category)&&(!types.length||types.includes(e.type)||(e.type==='Dividend'&&types.includes('Dividends'))||(e.category==='EPFO'&&e.type==='Deposit'&&types.includes('Contribution')))&&(!account||e.accountId===account));
      const rows=[['Date','Category','Description','Type','Account','Amount','Value'],...entries.map(e=>[e.date,e.category,e.title,displayTransactionType(e),data.accounts.find(a=>a.id===e.accountId)?.name||'',e.amount,e.value])];
      download(`wealthnest-transactions-${today()}.csv`,rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv');
      break}}});
  

document.addEventListener('keydown',ev=>{if(ev.key!=='Enter'&&ev.key!==' ')return;const segment=ev.target.closest('[data-allocation-filter]');if(segment){ev.preventDefault();filter=segment.dataset.allocationFilter;render();return}const row=ev.target.closest('.activity-row-open');if(!row)return;ev.preventDefault();openTransactionDetail(row.dataset.entryDetail)});

document.addEventListener('change',async ev=>{const el=ev.target;if(el.id==='activity-date-range'){activityDateRange=el.value;render();return}if(el.id==='activity-category-filter'){activityCategory=el.value;render();return}if(el.id==='activity-transaction-type'){filter=el.value;render();return}if(el.id==='activity-sort'){activitySort=el.value;render();return}if(el.id==='activity-flow'){activityFlow=el.value;render();return}if(el.id==='activity-start-date'){activityStartDate=el.value;render();return}if(el.id==='activity-end-date'){activityEndDate=el.value;render();return}if(el.id==='export-period'){const custom=$('#export-custom-range');if(custom)custom.hidden=el.value!=='custom';return}if(el.classList.contains('export-type-check')){const count=document.querySelectorAll('.export-type-check:checked').length,label=$('#export-selection-label'),selected=$('#export-types-selected');if(label)label.textContent=`CSV | ${count} type${count===1?'':'s'} selected`;if(selected)selected.textContent=count?`${count} selected`:'All types';return}if(el.dataset.setting){const key=el.dataset.setting;if(key==='lock'&&el.checked){el.checked=false;showLockSetup();return}data.settings[key]=el.checked;save();return}if(el.id==='restore-file'&&el.files[0]){try{const parsed=JSON.parse(await el.files[0].text());const legacy=parsed?.wealthNestData||(!parsed?.version&&parsed?.masters);const incoming=legacy?convertLegacyBackup(parsed):parsed;const usedTransactionIds=new Set();for(const entry of incoming.entries||[]){if(!entry||typeof entry!=='object')continue;if(typeof entry.id!=='string'||!entry.id||usedTransactionIds.has(entry.id))entry.id=crypto.randomUUID();usedTransactionIds.add(entry.id)}validateBackup(incoming);normalizeCategoryNames(incoming);if(await showAppConfirm(legacy?'Import this earlier backup and replace current WealthNest data? Original records are retained in the backup data. Review imported amounts, valuations, and sale cost basis.':'Restore this backup and replace current WealthNest data?')){const previous=data;incoming.reminders=Array.isArray(incoming.reminders)?incoming.reminders:[];incoming.valuations=Array.isArray(incoming.valuations)?incoming.valuations:[];clearUndoToasts();if(incoming.settings&&typeof incoming.settings==='object')delete incoming.settings.autoBackup;data=incoming;if(!save()){data=previous;return}localStorage.setItem(WELCOME_KEY,'1');unlocked=!data.settings.lock;screen='home';render()}}catch(error){showAppMessage(`Could not restore backup. ${error.message || 'Invalid backup.'}`)}el.value=''}});

window.addEventListener('wealthnest:update-ready',()=>{updateAvailable=true;if(screen==='home'&&unlocked)render()});

document.addEventListener('input',ev=>{if(ev.target.closest('#entry-form')&&$('#deposit-projection'))$('#deposit-projection').textContent='';if(ev.target.id==='search'){search=ev.target.value;const pos=ev.target.selectionStart;render();$('#search').focus();$('#search').setSelectionRange(pos,pos)}});

document.addEventListener('change',ev=>{const form=ev.target.closest('#valuation-form');if(!form||(!['valuation-category','valuation-target'].includes(ev.target.id)&&ev.target.name!=='date'))return;const category=$('#valuation-category'),target=$('#valuation-target'),dateField=form.elements.namedItem('date'),valueField=form.elements.namedItem('value');if(ev.target.id==='valuation-category'&&target){target.innerHTML=valuationTargetOptions(category.value);target.value='all'}if(valueField&&dateField&&category&&target){const month=dateField.value.slice(0,7),snapshot=data.valuations.find(item=>item.month===month&&item.category===category.value&&item.targetKey===target.value);valueField.value=snapshot?String(snapshot.value):''}});

document.addEventListener('input',ev=>{if(!['entry-amount','mf-nav','mf-units'].includes(ev.target.id)||selected!=='Mutual Fund'||screen!=='form')return;const amountField=$('#entry-amount'),navField=$('#mf-nav'),unitsField=$('#mf-units');if(!amountField||!navField||!unitsField)return;const amount=parseMoney(amountField.value),nav=parseMoney(navField.value),units=Number(unitsField.value);if(ev.target===navField)delete navField.dataset.autoCalculated;if(ev.target===unitsField)delete unitsField.dataset.autoCalculated;const setAuto=(field,value)=>{field.value=Number.isFinite(value)&&value>0?String(Number(value.toFixed(6))):'';if(field.value)field.dataset.autoCalculated='true';else delete field.dataset.autoCalculated};if(ev.target===amountField){if(unitsField.dataset.autoCalculated==='true'&&nav>0)setAuto(unitsField,mutualFundFigures(amount,nav,'').units);else if(navField.dataset.autoCalculated==='true'&&units>0)setAuto(navField,mutualFundFigures(amount,'',units).nav);else if(!units&&nav>0)setAuto(unitsField,mutualFundFigures(amount,nav,'').units);else if(!nav&&units>0)setAuto(navField,mutualFundFigures(amount,'',units).nav)}else if(ev.target===navField){if((!unitsField.value||unitsField.dataset.autoCalculated==='true')&&amount>0&&nav>0)setAuto(unitsField,mutualFundFigures(amount,nav,'').units)}else if((!navField.value||navField.dataset.autoCalculated==='true')&&amount>0&&units>0)setAuto(navField,mutualFundFigures(amount,'',units).nav)});

document.addEventListener('input',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='Fixed Deposit'){if(ev.target.id==='fd-remaining-principal')ev.target.dataset.manuallyEdited='true';updateFixedDepositWithdrawalPreview(form)}});
document.addEventListener('change',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='Fixed Deposit')updateFixedDepositWithdrawalPreview(form)});
document.addEventListener('input',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='Recurring Deposit'){if(ev.target.id==='rd-remaining-value')ev.target.dataset.manuallyEdited='true';updateRecurringDepositPreview(form)}});
document.addEventListener('change',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='Recurring Deposit')updateRecurringDepositPreview(form)});
document.addEventListener('input',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='PPF'){if(ev.target.id==='ppf-remaining-value')ev.target.dataset.manuallyEdited='true';updatePpfForm(form)}});
document.addEventListener('change',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='PPF'&&['entry-type','ppf-withdrawal-type'].includes(ev.target.id))updatePpfForm(form)});
document.addEventListener('input',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='EPFO')updateEpfoRemainingPreview(form)});
document.addEventListener('change',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='EPFO')updateEpfoRemainingPreview(form)});
document.addEventListener('input',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='LIC'){if(ev.target.id==='lic-remaining-value')ev.target.dataset.manuallyEdited='true';updateLicForm(form)}});
document.addEventListener('change',ev=>{const form=ev.target.closest('#entry-form');if(form&&selected==='LIC')updateLicForm(form)});
document.addEventListener('change',ev=>{if(!['type','entry-type','basket-type','epfo-withdrawal-type'].includes(ev.target.id))return;const sale=document.querySelector('#sale-details');if(sale)sale.hidden=ev.target.value!=='Sell';const mfAmount=document.querySelector('#entry-form #entry-amount');if(mfAmount&&selected==='Mutual Fund')mfAmount.required=ev.target.value!=='Sell';const label=document.querySelector('#entry-amount-label');if(label)label.textContent=amountLabel(selected,ev.target.value)+' (₹)';if(selected==='EPFO'){if(ev.target.id==='entry-type'){document.querySelectorAll('#entry-form [data-epfo-type-panel]').forEach(panel=>{const active=panel.dataset.epfoTypePanel===ev.target.value;panel.hidden=!active;panel.querySelectorAll('input,select,textarea').forEach(control=>control.disabled=!active)});const typeField=document.querySelector('#epfo-withdrawal-type-field'),typeSelect=document.querySelector('#epfo-withdrawal-type');if(typeField)typeField.hidden=ev.target.value!=='Withdrawal';if(typeSelect)typeSelect.disabled=ev.target.value!=='Withdrawal'}if(ev.target.id==='entry-type'||ev.target.id==='epfo-withdrawal-type'){const isPartial=document.querySelector('#entry-type')?.value==='Withdrawal'&&document.querySelector('#epfo-withdrawal-type')?.value==='Partial',remaining=document.querySelector('#epfo-remaining-panel');if(remaining){remaining.hidden=!isPartial;remaining.querySelectorAll('input,select,textarea').forEach(control=>control.disabled=!isPartial)}}}});

document.addEventListener('focusin',ev=>{if(ev.target.matches('input[data-money-input]'))normalizeMoneyField(ev.target)});
document.addEventListener('input',ev=>{if(ev.target.matches('input[data-money-input]'))delete ev.target.dataset.moneyRaw});
document.addEventListener('focusout',ev=>{if(ev.target.matches('input[data-money-input]'))formatMoneyField(ev.target)});

document.addEventListener('submit',async ev=>{ev.preventDefault();
  if(ev.target.id==='entry-form'&&selected==='PPF'){const remainingValue=ev.target.querySelector('#ppf-remaining-value');if(remainingValue&&remainingValue.value.trim()&&parseMoney(remainingValue.value)<0){showAppMessage('Current Value after withdrawal cannot be negative.');remainingValue.focus();return}}
  if(ev.target.id==='entry-form'&&selected==='LIC'&&ev.target.querySelector('#lic-withdrawal-type')?.value==='Partial'){const remainingValue=ev.target.querySelector('#lic-remaining-value');if(remainingValue&&remainingValue.value.trim()&&parseMoney(remainingValue.value)<0){showAppMessage('Current Value after withdrawal cannot be negative.');remainingValue.focus();return}}
  if(!validateMoneyInputs(ev.target))return;
  if(ev.target.id==='name-dialog-form'){const name=$('#name-dialog-input')?.value.trim();
    if(!name){$('#name-dialog-input')?.focus();
      return}
    const previous=data.name;
    data.name=name.slice(0,80);
    if(save()){closeNameDialog();
      render()}
    else data.name=previous;
    return}
  if(ev.target.id==='reminder-form'){const form=ev.target,v=formValues(form),name=v.name.trim(),existing=data.reminders.find(r=>r.id===editingReminderId);
    if(!name||!/^\d{4}-\d{2}-\d{2}$/.test(v.dueDate)){showAppMessage('Enter a reminder name and valid due date.');
      return}
    if(v.amount!==''&&(!Number.isFinite(Number(v.amount))||Number(v.amount)<0)){showAppMessage('Enter a valid amount.');
      return}
    const item={id:existing?.id||crypto.randomUUID(),name,dueDate:v.dueDate,frequency:v.frequency,category:v.category,amount:v.amount===''?'':Number(v.amount),completed:false};
    data.reminders=existing?data.reminders.map(r=>r.id===existing.id?item:r):[...data.reminders,item];
    if(save()){editingReminderId=null;
      render()}
    return}
  if(ev.target.id==='valuation-form'){
    const values=formValues(ev.target),value=Number(values.value),date=values.date,category=values.category,targetKey=values.targetKey,parsedDate=new Date(`${date}T00:00:00Z`),validDate=/^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(parsedDate.getTime())&&parsedDate.toISOString().slice(0,10)===date;
    if(!validDate||!Number.isFinite(value)||value<0){showAppMessage('Enter a valid date and current value.');return}
    const target=valuationTargets(category).find(item=>item.key===targetKey);
    if(!target){showAppMessage('Choose a holding or category to value.');return}
    const month=date.slice(0,7),invested=valuationInvested(category,targetKey,date),existing=data.valuations.find(item=>item.month===month&&item.category===category&&item.targetKey===targetKey),snapshot={id:existing?.id||crypto.randomUUID(),month,date,category,targetKey,targetLabel:target.label,invested,value};
    const previous=data.valuations;
    data.valuations=[...previous.filter(item=>!(item.month===month&&item.category===category&&(targetKey==='all'||item.targetKey==='all'||item.targetKey===targetKey))),snapshot];
    if(save()){screen='home';render()}else data.valuations=previous;
    return
  }
  if(ev.target.id==='lock-setup-form'){const pin=$('#lock-setup-pin').value,confirmPin=$('#lock-setup-confirm').value,error=$('#lock-setup-error');
    if(pin!==confirmPin){error.textContent='PINs do not match.';
      return}data.settings.pinHash=await hash(pin);
    data.settings.lock=true;
    if(save()){unlocked=!lockAfterSetup;
      lockAfterSetup=false;
      screen='home';
      $('#lock-setup-overlay')?.remove();
      render()}
    else error.textContent='PIN could not be saved on this device. Please try again.';
    return}
  if(ev.target.id==='basket-form'){const form=ev.target;
    const v=formValues(form);
    const items=[...form.querySelectorAll('.basket-row')].map(row=>({
      ticker:row.querySelector('[name=ticker]').value,
      stockName:row.querySelector('[name=stockName]').value,
      quantity:row.querySelector('[name=quantity]').value,
      price:parseMoney(row.querySelector('[name=price]').value)
    }));
    try{const basket=calculateBasket(items,v.charges,v.type);
      if(v.type==='Sell'&&v.basisRemoved==='')throw Error('Enter the original cost of shares sold.');
      const record={
        id:duplicateEntryMode?crypto.randomUUID():(editingEntryId||crypto.randomUUID()),
        category:'Stocks',
        title:v.title.trim(),
        accountId:v.accountId||'',
        date:v.date,
        type:v.type,
        amount:basket.amount,
        value:basket.amount,
        basisRemoved:v.basisRemoved,
        valueRemoved:v.basisRemoved,
        details:{broker:v.broker,exchange:v.exchange,orderType:v.orderType},
        basket
      };
      if(!record.title)throw Error('Enter a description.');
      const previous=data.entries;
      data.entries=editingEntryId&&!duplicateEntryMode?previous.map(e=>e.id===editingEntryId?{...e,...record}:e):[...previous,record];
      if(save()){editingEntryId=null;
        duplicateEntryMode=false;
        screen='activity';
        render()}
      else data.entries=previous}
    catch(error){showAppMessage(error.message)}
    return}
  if(ev.target.id==='entry-form'){const v=formValues(ev.target);
    const isSaleOrWithdrawal=['Sell','Withdrawal'].includes(v.type);
    const requiresValueRemoved=!['Mutual Fund','Recurring Deposit','Fixed Deposit'].includes(selected);
    if(mode==='entry'&&isSaleOrWithdrawal&&(v.basisRemoved===''||(requiresValueRemoved&&v.valueRemoved===''))){showAppMessage(selected==='Mutual Fund'?'Enter the amount you paid for units sold.':'Enter cost basis and holding value removed for this sale or withdrawal.');
      return}
    if(mode==='account'&&v.frequency!=='once'&&!v.dueDate){showAppMessage('Choose a first due date for a recurring schedule.');
      return}
    if(mode==='account'&&v.endDate&&(!v.dueDate||v.endDate<v.dueDate)){showAppMessage('The schedule end date must be on or after the first due date.');
      return}
    let mfTransaction=null;
    if(mode==='entry'&&selected==='Mutual Fund'){try{mfTransaction=calculateMutualFundTransaction(v.amount,v.nav,v.units,v.detail_charges,v.type)}
      catch(error){showAppMessage(error.message);
        return}
      if(v.type==='Sell'){
        const target=mutualFundIdentity({id:'redemption-check',details:{fundName:v.detail_fundName,folioNumber:v.detail_folioNumber}});
        const excludeId=editingEntryId&&!duplicateEntryMode?editingEntryId:null;
        const positionEntries=data.entries.filter(entry=>entry.category==='Mutual Fund'&&mutualFundIdentity(entry).key===target.key&&entry.date<=v.date&&entry.id!==excludeId);
        const available=Math.max(0,mutualFundPosition(positionEntries).units);
        if(mfTransaction.units>available+0.0000001){
          showAppMessage(`You can redeem up to ${new Intl.NumberFormat('en-IN',{maximumFractionDigits:6}).format(available)} units currently held in this fund and folio.`);
          return;
        }
      }
    }
    if(mfTransaction){v.nav=mfTransaction.nav;v.units=mfTransaction.units}
    const details=Object.fromEntries(Object.entries(v).filter(([key])=>key.startsWith('detail_')).map(([key,value])=>[key.slice(7),value]));
    for(const key of Object.keys(v))if(key.startsWith('detail_'))delete v[key];
    const record={
      ...v,
      details,
      id:crypto.randomUUID(),
      category:selected,
      amount:mfTransaction?mfTransaction.amount:Number(v.amount)||0,
      basisRemoved:selected==='Mutual Fund'&&v.type==='Sell'?0:['Recurring Deposit','Fixed Deposit','PPF','EPFO'].includes(selected)&&v.type==='Withdrawal'?v.amount:v.basisRemoved,
      valueRemoved:selected==='Mutual Fund'&&v.type==='Sell'
        ?v.basisRemoved
        :['Recurring Deposit','Fixed Deposit','PPF','EPFO'].includes(selected)&&v.type==='Withdrawal'
          ?v.amount
          :v.valueRemoved,
      amountNeedsReview:false,
      valueNeedsReview:(v.value==null||v.value==='')&&!['Sell','Withdrawal'].includes(v.type)&&!['Recurring Deposit','PPF'].includes(selected)
    };
    if(mode==='entry'){record.value=v.value==null||v.value===''?null:Number(v.value);
      if(selected==='Mutual Fund')record.fundFigures={nav:mfTransaction.nav,units:mfTransaction.units};
      if(editingEntryId&&!duplicateEntryMode){const index=data.entries.findIndex(e=>e.id===editingEntryId);
        if(index<0){showAppMessage('Entry not found.');
          return}data.entries[index]={...data.entries[index],...record,id:editingEntryId}}
      else data.entries.push(record)}
    else if(editingAccountId){const index=data.accounts.findIndex(a=>a.id===editingAccountId);
      if(index<0){showAppMessage('Account not found.');
        return}data.accounts[index]={...data.accounts[index],...record,scheduleDay:data.accounts[index].dueDate===record.dueDate?data.accounts[index].scheduleDay:null,id:editingAccountId}}
    else data.accounts.push(record);
    if(save()){const wasEditingEntry=Boolean(editingEntryId)&&!duplicateEntryMode;
      editingAccountId=null;
      editingEntryId=null;
      duplicateEntryMode=false;
      screen=wasEditingEntry?'activity':'add';
      render()}}
  else if(ev.target.id==='unlock-form'){if(await hash($('#unlock-pin').value)===data.settings.pinHash){unlocked=true;
      screen='home';
      render()}
    else $('#error').textContent='Incorrect PIN.'}});
  

document.addEventListener('input',ev=>{if(ev.target.closest('#basket-form'))updateBasketEstimate()});
document.addEventListener('change',ev=>{const isSort=ev.target.id==='stock-ticker-sort'||ev.target.matches('[data-holdings-sort]');if(!isSort)return;const searchSelector=ev.target.id==='stock-ticker-sort'?'#stock-ticker-search':ev.target.dataset.holdingsSort==='mf'?'#mf-fund-search':ev.target.dataset.holdingsSort==='lic'?'#lic-policy-search':'#deposit-account-search';const currentQuery=$(searchSelector)?.value||'';stockHoldingsSort=ev.target.value;render();if(currentQuery){const input=$(searchSelector);if(input){input.value=currentQuery;input.dispatchEvent(new Event('input',{bubbles:true}))}}});
document.addEventListener('input',ev=>{if(ev.target.id!=='stock-ticker-search')return;const query=ev.target.value.trim().toLocaleLowerCase(),rows=[...document.querySelectorAll('.stock-holding-item')];let visible=0;for(const row of rows){const match=row.dataset.stockSearchText.includes(query);row.hidden=!match;if(match)visible++}const empty=document.querySelector('.stock-holdings-no-results');if(empty)empty.hidden=visible>0});
document.addEventListener('input',ev=>{if(ev.target.id!=='mf-fund-search')return;const query=ev.target.value.trim().toLocaleLowerCase(),rows=[...document.querySelectorAll('.mf-holding-item')];let visible=0;for(const row of rows){const match=row.dataset.mfSearchText.includes(query);row.hidden=!match;if(match)visible++}const empty=document.querySelector('.mf-holdings-no-results');if(empty)empty.hidden=visible>0});
document.addEventListener('input',ev=>{if(ev.target.id!=='lic-policy-search')return;const query=ev.target.value.trim().toLocaleLowerCase(),rows=[...document.querySelectorAll('.lic-policy-row')],closed=document.querySelector('[data-lic-closed-policies]');let visible=0,closedVisible=0;for(const row of rows){const match=row.dataset.licSearchText.includes(query);row.hidden=!match;if(match){visible++;if(row.closest('[data-lic-closed-policies]'))closedVisible++}}if(closed&&query&&closedVisible)closed.open=true;const empty=document.querySelector('.lic-policy-no-results');if(empty)empty.hidden=visible>0});
document.addEventListener('input',ev=>{if(ev.target.id!=='deposit-account-search')return;const query=ev.target.value.trim().toLocaleLowerCase(),rows=[...document.querySelectorAll('.deposit-account-row')];let visible=0;for(const row of rows){const match=row.dataset.depositSearchText.includes(query);row.hidden=!match;if(match)visible++}const empty=document.querySelector('.deposit-account-no-results');if(empty)empty.hidden=visible>0});

document.addEventListener('change',ev=>{if(ev.target.id!=='basket-type')return;const isSell=ev.target.value==='Sell';const sale=document.querySelector('#sale-details');if(sale)sale.hidden=!isSell;updateBasketEstimate()});

document.addEventListener('click',ev=>{if(ev.target.closest('[data-add-stock],[data-remove-stock]'))requestAnimationFrame(()=>{renumberStockRows();updateBasketEstimate()})});

document.addEventListener('submit',ev=>{if(ev.target.id!=='basket-form')return;const title=ev.target.elements.namedItem('title');if(title&&!title.value.trim()){const type=ev.target.elements.namedItem('type')?.value||'Buy',ticker=ev.target.querySelector('[name=ticker]')?.value.trim();title.value=`${type==='Dividend'?'Stock dividend':type==='Sell'?'Stock sale':'Stock purchase'}${ticker?` | ${ticker}`:''}`}},true);

getBackupFolder().then(handle=>{backupDirectory=handle||null;if(screen==='settings')render()}).catch(()=>{backupDirectory=null});

render();

document.addEventListener('click',ev=>{const input=ev.target.closest('input[type="date"]');if(input){ev.preventDefault();openDatePicker(input);return}if(isDatePickerOpen()&&!ev.target.closest('.wn-date-picker'))closeDatePicker()},true);

document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){closeDatePicker();closeNameDialog();if($('#app-dialog-overlay'))closeAppDialog(false);if($('#lock-setup-overlay')){lockAfterSetup=false;$('#lock-setup-overlay').remove()}}});

document.addEventListener('click',ev=>{const button=ev.target.closest('[data-stocks-help]');if(!button)return;const help=document.getElementById(button.dataset.stocksHelp);if(!help)return;help.hidden=!help.hidden;button.setAttribute('aria-expanded',String(!help.hidden))});

