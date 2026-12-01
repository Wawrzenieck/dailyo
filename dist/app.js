'use strict';

const $ = (selector, element = document) => element.querySelector(selector);
const $$ = (selector, element = document) => [...element.querySelectorAll(selector)];
const icons = {
  logo: '<path d="M5 9.3 12 5l7 4.3-7 4.3z" fill="currentColor" fill-opacity=".8"/><path d="m5 12.8 7 4.3 7-4.3M5 16.3l7 4.2 7-4.2"/>',
  routine: '<rect x="4" y="5" width="16" height="15" rx="4"/><path d="M8 9h8m-8 4h5m-5 4h3"/>',
  week: '<rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M8 3.5v4m8-4v4m-12.5 3h17m-12 4h2m3 0h2m-7 3h2"/>',
  categories: '<rect x="4" y="4" width="6" height="6" rx="1.8"/><rect x="14" y="4" width="6" height="6" rx="1.8"/><rect x="4" y="14" width="6" height="6" rx="1.8"/><rect x="14" y="14" width="6" height="6" rx="1.8"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m10 3-.6 2.2-1.7 1-2.2-.6-2 3.4 1.6 1.6v2l-1.6 1.6 2 3.4 2.2-.6 1.7 1L10 21h4l.6-2.2 1.7-1 2.2.6 2-3.4-1.6-1.6v-2l1.6-1.6-2-3.4-2.2.6-1.7-1L14 3z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  focus: '<path d="M12 2.8 14 9l6.2 3-6.2 2-2 6.2-2.5-6.2-6.2-2 6.2-3z"/><path d="M19 3v4m-2-2h4M5 17v4m-2-2h4"/>',
  work: '<rect x="3.5" y="6.5" width="17" height="13.5" rx="3"/><path d="M9 6.5v-2h6v2m-11 5.5c5.5 2.4 10.5 2.4 16 0m-9 1.8h2"/>',
  movement: '<path d="M13 2.8 5.7 13h5l-.5 8.2 8.2-11h-5z"/>',
  food: '<path d="M4 4v5a3 3 0 0 0 6 0V4M7 4v16m10 0v-6h3V4c-3 0-5 3.5-5 7v3h2"/>',
  rest: '<path d="M19.9 15.5A8.4 8.4 0 0 1 8.5 4.1a8.4 8.4 0 1 0 11.4 11.4Z"/><path d="M17 4v4m-2-2h4m1 4v2m-1-1h2"/>',
  personal: '<path d="M12 19.9s-7.7-4.5-7.7-9.8a4.1 4.1 0 0 1 7.7-2.2 4.1 4.1 0 0 1 7.7 2.2c0 5.3-7.7 9.8-7.7 9.8Z"/>',
  time: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M15 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
  trash: '<path d="M4 7h16M10 7V4h4v3m4.5 0-.9 12H6.4L5.5 7m4.5 4v4m4-4v4"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.7" ry="8.5"/><path d="M3.5 12h17"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.3 10.8 7.6-4.4m-7.6 6.8 7.6 4.4"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 17v3h14v-3"/>',
  upload: '<path d="M12 15V3m-4 4 4-4 4 4M5 17v3h14v-3"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9a2.5 2.5 0 1 1 4.1 1.9c-1.2 1-1.6 1.2-1.6 2.6m0 3h.01"/>',
};
const categoryIds = ['focus', 'work', 'movement', 'food', 'rest', 'personal'];
const monday = Date.UTC(2024, 0, 1, 12);
const storageKey = 'dailyo-state-v1';
const backupLimit = 2 * 1024 * 1024;
const maxBlocks = 512;
const app = $('#app');
const main = $('#main');
const intro = $('#intro');
const editor = $('#editor');
const confirmDialog = $('#confirm');
let state = { blocks: [], language: 'system', seenIntro: false };
let activeView = 'routine';
let previousView = 'routine';
let introStep = 0;
let replay = false;
let day = today();
let edit = null;
let confirmation = null;
let toastTimer;
let locale;
let language;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Array.isArray(saved.blocks)) state = saved;
} catch { /* Use the empty routine after first launch or unreadable data. */ }

function today() {
  return (new Date().getDay() + 6) % 7;
}

function setLocale() {
  const system = window.dailyoDeviceLocale || navigator.language || 'en';
  const base = system.toLowerCase().split('-')[0];
  language = state.language === 'system' ? (languages[base] ? base : 'en') : state.language;
  if (!languages[language]) language = 'en';
  locale = state.language === 'system' && base === language ? system : defaultLocales[language];
  document.documentElement.lang = locale;
  syncLabels();
}

function t(key, values = {}) {
  const choices = localeStrings[key];
  const value = choices?.[Object.keys(languages).indexOf(language)] || choices?.[1] || key;
  return value.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}

function syncLabels() {
  $$('[data-text]').forEach(element => { element.textContent = t(element.dataset.text); });
  $$('[data-label]').forEach(element => { element.setAttribute('aria-label', t(element.dataset.label)); });
  $('#title').placeholder = t('placeholder');
}

function weekday(index, format = 'long') {
  const value = new Intl.DateTimeFormat(locale, { weekday: format, timeZone: 'UTC' })
    .format(new Date(monday + index * 86400000)).replace(/\.$/, '');
  return value.slice(0, 1).toLocaleUpperCase(locale) + value.slice(1);
}

function shortDay(index) {
  return weekday(index, 'short').slice(0, 3);
}

function countLabel(count) {
  return t(count === 1 ? 'countOne' : 'countMany', { count });
}

function escape(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function svg(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (icons[name] || '') + '</svg>';
}

function hydrateIcons() {
  $$('[data-icon]').forEach(element => { element.innerHTML = svg(element.dataset.icon); });
}

function categoryIcon(id) {
  return '<span class="category-icon tint-' + id + '">' + svg(id) + '</span>';
}

function minuteToTime(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

function formatTime(minutes) {
  if (minutes === 1440) return '24:00';
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
    .format(new Date(monday - 12 * 3600000 + minutes * 60000));
}

function duration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (!hours) return remaining + ' min';
  return hours + ' h' + (remaining ? ' ' + remaining + ' min' : '');
}

function blockName(block) {
  return block.sample && localeStrings[block.sample] ? t(block.sample) : block.title;
}

function segments(block) {
  return block.days.flatMap(index => {
    if (block.end > block.start) return [{ block, day: index, start: block.start, end: block.end }];
    const first = { block, day: index, start: block.start, end: 1440 };
    return block.end ? [first, { block, day: (index + 1) % 7, start: 0, end: block.end }] : [first];
  });
}

function segmentsByDay() {
  const result = Array.from({ length: 7 }, () => []);
  for (const item of state.blocks.flatMap(segments)) result[item.day].push(item);
  return result.map(items => items.sort((a, b) => a.start - b.start));
}

function totalTime(items) {
  return items.reduce((sum, item) => sum + item.end - item.start, 0);
}

function persist(changes) {
  const next = { ...state, ...changes };
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    toast(t('storageError'));
    return false;
  }
  state = next;
  return true;
}

function toast(message) {
  const target = $('#toast');
  target.textContent = message;
  target.classList.add('shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => target.classList.remove('shown'), 3200);
}

function pageHeading(title, subtitle) {
  return '<section class="page-heading"><h1>' + escape(t(title)) + '</h1>' + (subtitle ? '<p>' + escape(t(subtitle)) + '</p>' : '') + '</section>';
}

function dataButton(action, text, icon, classes) {
  return '<button type="button" class="' + classes + '" data-action="' + action + '">' + (icon ? svg(icon) : '') + '<span>' + escape(t(text)) + '</span></button>';
}

function renderRoutine() {
  const schedule = segmentsByDay();
  const items = schedule[day];
  const weekTime = totalTime(schedule.flat());
  const days = schedule.map((entries, index) => {
    const bars = entries.slice(0, 4).map(entry => '<i class="tint-' + entry.block.category + '"></i>').join('');
    return '<button type="button" class="day-chip" data-action="day" data-day="' + index + '" aria-pressed="' + (day === index)
      + '" aria-label="' + escape(weekday(index) + ' · ' + countLabel(entries.length)) + '"'
      + (index === today() ? ' aria-current="date"' : '') + '><span>' + escape(shortDay(index)) + '</span><span class="day-bands" aria-hidden="true">' + (bars || '<i></i>') + '</span></button>';
  }).join('');

  const rows = items.map((item, index) => {
    const block = item.block;
    const name = escape(blockName(block));
    const start = escape(formatTime(item.start));
    const end = escape(formatTime(item.end));
    return '<li class="timeline-row" style="--row:' + Math.min(index, 5) + '"><div class="timeline-time"><span>' + start + '</span><small>' + end
      + '</small></div><button type="button" class="block-card tint-' + block.category + '" data-action="edit" data-id="' + block.id
      + '" aria-label="' + name + ' · ' + start + '–' + end + ' · ' + escape(t(block.category)) + '">' + categoryIcon(block.category)
      + '<span class="block-copy"><strong>' + name + '</strong><small>' + escape(t(block.category)) + '</small></span><span class="block-end">' + svg('right') + '</span></button></li>';
  }).join('');

  const empty = '<div class="empty glass"><div class="empty-orbit">' + svg('time') + '</div><h3>' + escape(t('emptyDay')) + '</h3><p>'
    + escape(t('emptyDescription')) + '</p>' + dataButton('new', 'addBlock', 'plus', 'secondary-button') + '</div>';

  main.innerHTML = pageHeading('myRoutine', 'routineSubtitle')
    + '<section class="hero glass" aria-label="' + escape(t('planned')) + '"><div class="hero-copy"><span class="hero-caption">' + svg('time') + escape(t('planned'))
    + '</span><strong>' + duration(weekTime) + '</strong><small>' + escape(t('inWeek')) + '</small></div>'
    + '<div class="hero-art" aria-hidden="true">' + artMarkup() + '</div></section>'
    + '<div class="days" aria-label="' + escape(t('days')) + '">' + days + '</div>'
    + '<section class="day-section"><header class="day-heading"><div><h2>' + escape(weekday(day)) + '</h2><p>' + escape(countLabel(items.length))
    + (items.length ? ' <span>·</span> ' + duration(totalTime(items)) : '') + '</p></div>'
    + (day !== today() ? dataButton('today', 'today', '', 'today-button') : '<span class="today-flag">' + escape(t('today')) + '</span>')
    + '</header>' + (rows ? '<ol class="timeline">' + rows + '</ol>' : empty) + '</section>';
}

function renderWeek() {
  const schedule = segmentsByDay();
  const all = schedule.flat();
  const firstHour = Math.min(6, Math.floor(Math.min(...all.map(item => item.start), 360) / 120) * 2);
  const lastHour = Math.max(22, Math.ceil(Math.max(...all.map(item => item.end), 1320) / 120) * 2);
  const range = (lastHour - firstHour) * 60;
  const ticks = Array.from({ length: Math.floor((lastHour - firstHour) / 2) + 1 }, (_, index) => firstHour + index * 2);
  const headings = schedule.map((_, index) => '<button type="button" data-action="open-day" data-day="' + index
    + '" aria-label="' + escape(weekday(index)) + '" class="' + (index === today() ? 'today-column' : '') + '">' + escape(shortDay(index)) + '</button>').join('');
  const lines = ticks.map(hour => '<div class="grid-tick" style="--at:' + (hour - firstHour) / (lastHour - firstHour) * 100 + '%"><span>' + String(hour).padStart(2, '0') + '</span></div>').join('');
  const columns = schedule.map((items, index) => '<div class="week-column' + (index === today() ? ' current-column' : '') + '">' + items.map(item => {
    const label = blockName(item.block) + ' · ' + weekday(index) + ' · ' + formatTime(item.start) + '–' + formatTime(item.end);
    const y = (item.start - firstHour * 60) / range * 100;
    const height = (item.end - item.start) / range * 100;
    return '<button type="button" class="week-block tint-' + item.block.category + '" data-action="edit" data-id="' + item.block.id
      + '" style="--at:' + y + '%;--length:' + height + '%" aria-label="' + escape(label) + '"></button>';
  }).join('') + '</div>').join('');
  const legend = categoryIds.filter(id => all.some(item => item.block.category === id)).map(id =>
    '<span class="tint-' + id + '"><i></i>' + escape(t(id)) + '</span>').join('');
  main.innerHTML = pageHeading('weekTitle', 'weekSubtitle') + '<section class="week-panel glass"><div class="week-head"><span></span>' + headings
    + '</div><div class="week-grid"><div class="grid-lines" aria-hidden="true">' + lines + '</div><div class="week-columns">' + columns
    + '</div></div></section>' + (legend ? '<div class="week-legend">' + legend + '</div>' : '');
}

function renderCategories() {
  const all = segmentsByDay().flat();
  main.innerHTML = pageHeading('categories', 'categorySubtitle') + '<div class="category-gallery">' + categoryIds.map(id => {
    const items = all.filter(item => item.block.category === id);
    return '<article class="gallery-card tint-' + id + ' glass">' + categoryIcon(id) + '<h2>' + escape(t(id)) + '</h2><p>'
      + escape(countLabel(items.length)) + (items.length ? ' · ' + duration(totalTime(items)) : '') + '</p></article>';
  }).join('') + '</div>';
}

function settingsRow(action, text, icon, extra = '') {
  return '<button type="button" class="settings-row ' + extra + '" data-action="' + action + '"><span class="settings-symbol">' + svg(icon)
    + '</span><span>' + escape(t(text)) + '</span><span class="settings-arrow">' + svg('right') + '</span></button>';
}

function renderSettings() {
  const base = (window.dailyoDeviceLocale || navigator.language || 'en').toLowerCase().split('-')[0];
  const options = '<option value="system">' + escape(t('device')) + ' (' + escape(languages[base] || languages.en) + ')</option>'
    + Object.entries(languages).map(([code, name]) => '<option value="' + code + '" lang="' + code + '">' + name + '</option>').join('');
  const sample = state.blocks.some(block => block.sample) ? '<section class="settings-card glass"><h2>' + escape(t('sample')) + '</h2>'
    + settingsRow('clear-sample', 'clearSample', 'trash', 'danger') + '</section>' : '';
  main.innerHTML = dataButton('settings-back', 'back', 'back', 'text-button back-button') + pageHeading('settings') + '<div class="settings-stack">'
    + '<section class="settings-card glass"><label class="settings-heading" for="language"><span class="settings-symbol">' + svg('globe')
    + '</span><span>' + escape(t('language')) + '</span></label><select id="language">' + options + '</select></section>'
    + '<section class="settings-card glass"><h2>' + escape(t('backup')) + '</h2><p>' + escape(t('backupText')) + '</p>'
    + settingsRow('share', 'share', 'share') + settingsRow('save-file', 'saveFile', 'download') + settingsRow('restore', 'restore', 'upload') + '</section>'
    + '<section class="settings-card glass"><h2>' + escape(t('guide')) + '</h2><p>' + escape(t('guideText')) + '</p>'
    + settingsRow('guide', 'guide', 'help') + '</section>' + sample + '</div>';
  $('#language').value = state.language;
}

function artMarkup() {
  return '<div class="art-glow"></div><div class="art-stack"><i></i><i></i><i></i><i></i></div><img class="art-image" src="art.png" alt="">';
}

function renderIntro(moveFocus = false) {
  app.hidden = true;
  intro.hidden = false;
  const number = introStep + 1;
  const progress = [1, 2, 3].map(step => '<i class="' + (step === number ? 'is-current' : '') + '"></i>').join('');
  const visual = introStep === 0 ? '<div class="intro-sculpture">' + artMarkup() + '</div>'
    : introStep === 1 ? '<div class="intro-schedule" aria-hidden="true"><div><small>07:00</small>' + categoryIcon('movement') + '<i></i></div>'
    + '<div><small>09:00</small>' + categoryIcon('focus') + '<i></i></div><div><small>12:00</small>' + categoryIcon('food') + '<i></i></div></div>'
    : '<div class="intro-categories" aria-hidden="true">' + categoryIds.map(categoryIcon).join('') + '</div>';
  const buttons = number < 3 ? dataButton('intro-next', 'next', '', 'primary-button')
    : !replay ? dataButton('intro-finish', 'startRoutine', '', 'primary-button') + dataButton('intro-demo', 'tryExample', '', 'secondary-button')
    : dataButton('intro-finish', 'done', '', 'primary-button');
  intro.innerHTML = '<header class="intro-top"><div class="wordmark"><span class="brand-icon">' + svg('logo') + '</span>Dailyo</div>'
    + dataButton('intro-finish', replay ? 'close' : 'skip', '', 'text-button') + '</header><div class="intro-body"><div class="intro-visual motion-enter">'
    + visual + '</div><div class="intro-copy motion-enter"><div class="slide-dots" role="img" aria-label="' + escape(t('slide', { number })) + '">' + progress
    + '</div><h1 tabindex="-1">' + escape(t('introTitle' + number)) + '</h1><p>' + escape(t('introText' + number))
    + '</p></div><footer class="intro-actions">' + buttons
    + (number > 1 ? dataButton('intro-back', 'back', 'back', 'text-button') : '') + '</footer></div>';
  bindArt(intro);
  if (moveFocus) $('h1', intro).focus({ preventScroll: true });
}

function bindArt(root) {
  const image = $('.art-image', root);
  if (!image) return;
  function ready() {
    if (image.naturalWidth) image.parentElement.classList.add('has-art');
  }
  if (image.complete) ready();
  else image.addEventListener('load', ready, { once: true });
}

function render(moveFocus = false) {
  intro.hidden = true;
  app.hidden = false;
  $('#dock').hidden = activeView === 'settings';
  for (const button of $$('.nav-button')) {
    if (button.dataset.action === activeView) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (activeView === 'routine') renderRoutine();
  if (activeView === 'week') renderWeek();
  if (activeView === 'categories') renderCategories();
  if (activeView === 'settings') renderSettings();
  syncLabels();
  bindArt(main);
  if (moveFocus) {
    window.scrollTo(0, 0);
    const heading = $('h1', main);
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  }
}

function switchView(view) {
  if (view === 'settings' && activeView !== 'settings') previousView = activeView;
  activeView = view;
  render(true);
}

function id() {
  return crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join('-');
}

function sampleBlocks() {
  const weekdays = [0, 1, 2, 3, 4];
  const definitions = [
    ['movement', 420, 465, [0, 2, 4]],
    ['focus', 510, 690, weekdays],
    ['food', 720, 780, weekdays],
    ['work', 810, 990, weekdays],
    ['rest', 1230, 1320, [0, 2, 4, 6]],
    ['personal', 600, 720, [5, 6]],
  ];
  return definitions.map(([category, start, end, days], index) => {
    const sample = 'sample' + (index + 1);
    return { id: id(), title: t(sample), category, start, end, days, sample };
  });
}

function finishIntro(demo = false) {
  if (replay) {
    replay = false;
    switchView('settings');
    return;
  }
  if (!persist({ seenIntro: true, blocks: demo ? sampleBlocks() : state.blocks })) return;
  if (demo) day = 0;
  switchView('routine');
}

function editDays() {
  $('#edit-days').innerHTML = Array.from({ length: 7 }, (_, index) => '<button type="button" class="editor-day" data-action="edit-day" data-day="' + index
    + '" aria-pressed="' + edit.days.includes(index) + '" aria-label="' + escape(weekday(index)) + '">' + escape(shortDay(index)) + '</button>').join('');
}

function editCategories() {
  $('#edit-categories').innerHTML = categoryIds.map(category => '<button type="button" class="editor-category tint-' + category + (edit.category === category ? ' chosen' : '')
    + '" data-action="edit-category" data-category="' + category + '" aria-pressed="' + (edit.category === category) + '">'
    + categoryIcon(category) + '<span>' + escape(t(category)) + '</span></button>').join('');
}

function errorInEditor(message = '') {
  const element = $('#editor-error');
  element.hidden = !message;
  element.textContent = message;
  if (message) element.scrollIntoView({ block: 'nearest' });
}

function openEditor(block, copying = false) {
  const starts = segmentsByDay()[day];
  const afterLast = starts.length ? starts[starts.length - 1].end : 540;
  const start = block?.start ?? (afterLast <= 1380 ? afterLast : 540);
  edit = {
    id: copying ? null : block?.id,
    days: copying ? [] : block ? [...block.days] : [day],
    category: block?.category ?? 'personal',
  };
  $('#editor-title').textContent = t(copying ? 'duplicate' : block ? 'edit' : 'new');
  $('#editor-description').textContent = t(copying ? 'copyHelp' : block ? 'editHelp' : 'newHelp');
  $('#title').value = block ? blockName(block) : '';
  $('#start').value = minuteToTime(start);
  $('#end').value = minuteToTime(block?.end ?? (start + 60) % 1440);
  $('#edit-actions').hidden = !edit.id;
  errorInEditor();
  editDays();
  editCategories();
  if (!editor.open) editor.showModal();
  editor.scrollTop = 0;
  updateOvernight();
}

function toMinutes(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function updateOvernight() {
  let hint = $('#overnight-hint');
  if (!hint) {
    hint = document.createElement('p');
    hint.id = 'overnight-hint';
    hint.className = 'field-hint';
    $('.time-fields').after(hint);
    $('#end').setAttribute('aria-describedby', hint.id);
  }
  const start = $('#start').value;
  const end = $('#end').value;
  hint.textContent = t('overnight');
  hint.hidden = !start || !end || start <= end;
}

function conflictBetween(block, others) {
  const occupied = others.flatMap(segments);
  return segments(block).flatMap(slot => occupied.filter(item =>
    slot.day === item.day && slot.start < item.end && item.start < slot.end))[0];
}

function saveBlock(event) {
  event.preventDefault();
  const title = $('#title').value.trim();
  const start = toMinutes($('#start').value);
  const end = toMinutes($('#end').value);
  if (!title) { errorInEditor(t('missingName')); return; }
  if (!edit.days.length) { errorInEditor(t('missingDays')); return; }
  if (!Number.isInteger(start) || !Number.isInteger(end) || start === end) {
    errorInEditor(t('invalidTimes'));
    return;
  }
  const block = { id: edit.id || id(), title, category: edit.category, start, end, days: [...edit.days].sort((a, b) => a - b) };
  const others = state.blocks.filter(candidate => candidate.id !== edit.id);
  if (others.length >= maxBlocks) { errorInEditor(t('storageError')); return; }
  const conflict = conflictBetween(block, others);
  if (conflict) { errorInEditor(t('conflict', { day: weekday(conflict.day), title: blockName(conflict.block) })); return; }
  if (!persist({ blocks: [...others, block] })) { errorInEditor(t('storageError')); return; }
  if (activeView === 'routine' && !segments(block).some(slot => slot.day === day)) day = block.days[0];
  editor.close();
  render();
  toast(t('saved'));
}

function ask(title, description, action, callback, dangerous = true) {
  $('#confirm-title').textContent = title;
  $('#confirm-description').textContent = description;
  const button = $('#confirm-button');
  button.className = dangerous ? 'danger-button' : 'primary-button';
  button.textContent = action;
  confirmation = callback;
  confirmDialog.returnValue = '';
  confirmDialog.showModal();
}

confirmDialog.addEventListener('close', () => {
  const callback = confirmation;
  confirmation = null;
  if (confirmDialog.returnValue === 'accept') callback?.();
  confirmDialog.returnValue = '';
});

function removeBlock() {
  const target = edit?.id;
  if (!target) return;
  ask(t('deleteTitle'), t('deleteHelp'), t('delete'), () => {
    if (!persist({ blocks: state.blocks.filter(block => block.id !== target) })) return;
    editor.close();
    render();
    toast(t('deleted'));
  });
}

function removeSample() {
  ask(t('clearTitle'), t('clearText'), t('clearSample'), () => {
    if (!persist({ blocks: state.blocks.filter(block => !block.sample) })) return;
    render();
    toast(t('cleared'));
  });
}

function makeBackup() {
  return JSON.stringify({
    format: 'dailyo-routine', version: 1, exportedAt: new Date().toISOString(),
    blocks: state.blocks.map(({ title, ...block }) => ({ ...block, title: blockName({ ...block, title }) })),
  }, null, 2);
}

function exportBackup(mode) {
  const payload = makeBackup();
  if (window.DailyoAndroid) {
    window.DailyoAndroid.exportBackup(mode, payload);
    return;
  }
  const file = new File([payload], 'Dailyo-backup.json', { type: 'application/json' });
  if (mode === 'share' && navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file] }).catch(error => { if (error.name !== 'AbortError') toast(t('backupError')); });
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t('backupSaved'));
}

function parseBackup(raw) {
  if (typeof raw !== 'string' || raw.length > backupLimit) throw new Error('backup size');
  const saved = JSON.parse(raw.replace(/^\uFEFF/, ''));
  if (saved?.format !== 'dailyo-routine' || saved.version !== 1 || !Array.isArray(saved.blocks) || saved.blocks.length > maxBlocks) throw new Error('backup format');
  const blocks = [];
  const occupied = Array.from({ length: 7 }, () => new Uint8Array(1440));
  for (const entry of saved.blocks) {
    if (!entry || typeof entry.title !== 'string' || !entry.title.trim() || entry.title.length > 70
      || !categoryIds.includes(entry.category) || !Number.isInteger(entry.start) || !Number.isInteger(entry.end)
      || entry.start < 0 || entry.start >= 1440 || entry.end < 0 || entry.end >= 1440 || entry.start === entry.end
      || !Array.isArray(entry.days) || !entry.days.length || entry.days.length > 7
      || new Set(entry.days).size !== entry.days.length || entry.days.some(index => !Number.isInteger(index) || index < 0 || index > 6)) throw new Error('invalid block');
    const { title, category, start, end, days, sample } = entry;
    const block = { id: id(), title: title.trim(), category, start, end, days: [...days].sort((a, b) => a - b) };
    if (/^sample[1-6]$/.test(sample)) block.sample = sample;
    for (const slot of segments(block)) {
      if (occupied[slot.day].subarray(slot.start, slot.end).includes(1)) throw new Error('overlap');
      occupied[slot.day].fill(1, slot.start, slot.end);
    }
    blocks.push(block);
  }
  return blocks;
}

function receiveBackup(raw) {
  let blocks;
  try { blocks = parseBackup(raw); }
  catch { toast(t('invalidBackup')); return; }
  if (confirmDialog.open) return;
  ask(t('restoreTitle'), t('restoreHelp', { blocks: countLabel(blocks.length) }), t('restore'), () => {
    if (!persist({ blocks, seenIntro: true })) return;
    render();
    toast(t('restored'));
  }, false);
}

window.dailyoBackupResult = (status, raw) => {
  if (status === 'read') receiveBackup(raw);
  if (status === 'saved') toast(t('backupSaved'));
  if (status === 'invalid') toast(t('invalidBackup'));
  if (status === 'error') toast(t('backupError'));
};

window.dailyoSetDeviceLocale = value => {
  if (!value || value === window.dailyoDeviceLocale) return;
  window.dailyoDeviceLocale = value;
  if (state.language !== 'system') return;
  setLocale();
  if (!intro.hidden) renderIntro();
  else render();
};

window.dailyoBack = () => {
  if (confirmDialog.open) { confirmDialog.close(); return true; }
  if (editor.open) { editor.close(); return true; }
  if (!intro.hidden && introStep > 0) { introStep--; renderIntro(true); return true; }
  if (!intro.hidden && replay) { finishIntro(); return true; }
  if (activeView === 'settings') { switchView(previousView); return true; }
  if (activeView !== 'routine') { switchView('routine'); return true; }
  return false;
};

const actionHandlers = {
  routine: () => switchView('routine'),
  week: () => switchView('week'),
  categories: () => switchView('categories'),
  settings: () => switchView(activeView === 'settings' ? previousView : 'settings'),
  'settings-back': () => switchView(previousView),
  day: button => { day = Number(button.dataset.day); render(); $('[data-action="day"][data-day="' + day + '"]')?.focus({ preventScroll: true }); },
  'open-day': button => { day = Number(button.dataset.day); switchView('routine'); },
  today: () => { day = today(); render(); $('[data-action="day"][data-day="' + day + '"]')?.focus({ preventScroll: true }); },
  new: () => openEditor(),
  edit: button => { const block = state.blocks.find(item => item.id === button.dataset.id); if (block) openEditor(block); },
  'close-editor': () => editor.close(),
  duplicate: () => { const block = state.blocks.find(item => item.id === edit?.id); if (block) openEditor(block, true); },
  'ask-delete': removeBlock,
  'edit-day': button => {
    const index = Number(button.dataset.day);
    edit.days = edit.days.includes(index) ? edit.days.filter(value => value !== index) : [...edit.days, index];
    button.setAttribute('aria-pressed', String(edit.days.includes(index)));
    errorInEditor();
  },
  'edit-category': button => {
    edit.category = button.dataset.category;
    $$('.editor-category', editor).forEach(option => {
      option.classList.toggle('chosen', option === button);
      option.setAttribute('aria-pressed', String(option === button));
    });
    const icon = $('.category-icon', button);
    icon.classList.remove('category-pop');
    void icon.offsetWidth;
    icon.classList.add('category-pop');
  },
  guide: () => { replay = true; introStep = 0; window.scrollTo(0, 0); renderIntro(true); },
  'intro-next': () => { introStep = Math.min(2, introStep + 1); renderIntro(true); },
  'intro-back': () => { introStep = Math.max(0, introStep - 1); renderIntro(true); },
  'intro-finish': () => finishIntro(),
  'intro-demo': () => finishIntro(true),
  'clear-sample': removeSample,
  share: () => exportBackup('share'),
  'save-file': () => exportBackup('save'),
  restore: () => window.DailyoAndroid ? window.DailyoAndroid.importBackup() : $('#import-file').click(),
};

document.addEventListener('click', event => {
  const control = event.target.closest('button[data-action]');
  if (control) actionHandlers[control.dataset.action]?.(control);
});

document.addEventListener('change', async event => {
  if (event.target.id === 'language') {
    const choice = event.target.value;
    if (!persist({ language: choice })) { event.target.value = state.language; return; }
    setLocale();
    render();
    $('#language').focus({ preventScroll: true });
  }
  if (event.target.id === 'import-file') {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > backupLimit) { toast(t('invalidBackup')); return; }
    try { receiveBackup(await file.text()); }
    catch { toast(t('invalidBackup')); }
  }
});

$('#edit-form').addEventListener('submit', saveBlock);
$('#edit-form').addEventListener('input', event => {
  errorInEditor();
  if (event.target.type === 'time') updateOvernight();
});
hydrateIcons();
setLocale();
if (state.seenIntro) render();
else renderIntro();
