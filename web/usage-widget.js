// usage-widget.js — the Claude usage widget at the top of the home screen.
// Claude has no public API for plan usage, so the numbers are typed in from Claude's own usage
// screen (Settings, Usage). They are stored as settings: usage.session (0-100), usage.weekly,
// usage.sessionResetAt / usage.weeklyResetAt (ISO time), usage.updatedAt (ISO time).
import { api, el, icon, toast, haptic, holdReload, releaseReload } from './kit.js';

const root = document.getElementById('widgets');
let data = {};

const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(100, Math.max(0, Math.round(Number(v)))) : null);

function until(iso) {
  const ms = Date.parse(iso) - Date.now();
  if (!Number.isFinite(ms)) return '—';
  if (ms <= 0) return 'now';
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours}h ${mins % 60}m`;
  return `${Math.round(hours / 24)}d`;
}

function ago(iso) {
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const mins = Math.round(ms / 60000);
  if (mins < 1) return 'Updated just now';
  if (mins < 60) return `Updated ${mins} min ago`;
  const hours = Math.round(mins / 60);
  return hours < 24 ? `Updated ${hours} h ago` : `Updated ${Math.round(hours / 24)} d ago`;
}

function gauge(pct) {
  const p = pct === null ? 0 : pct;
  const fill = el('div', { class: 'w-fill', text: pct === null ? '—' : `${p}%` });
  fill.style.setProperty('--p', String(p));
  return el('div', { class: 'w-gauge' }, fill);
}

function card(kind, label, pct, resetAt) {
  return el('div', { class: `w-card ${kind}` },
    el('div', { class: 'w-card-text' },
      el('div', { class: 'w-card-k', text: label }),
      el('div', {},
        el('div', { class: 'w-card-v', text: pct === null ? '—' : `${pct}% used` }),
        el('div', { class: 'w-card-s', text: resetAt ? `Resets in ${until(resetAt)}` : 'Tap + to add' }))),
    gauge(pct));
}

function render() {
  const s = num(data['usage.session']);
  const w = num(data['usage.weekly']);
  const sReset = data['usage.sessionResetAt'];
  const wReset = data['usage.weeklyResetAt'];
  const plus = el('button', { class: 'w-plus', type: 'button', 'aria-label': 'Update usage' });
  plus.append(icon('plus', { size: 22, strokeWidth: 1.8 }));
  plus.addEventListener('click', openSheet);

  const widget = el('div', { class: 'widget' },
    el('div', { class: 'w-head' }, el('h2', { class: 'w-title', text: 'Claude usage' }), plus),
    el('p', { class: 'w-label', text: 'Used this session' }),
    el('div', { class: 'w-row' },
      el('div', { class: 'w-big' }, el('span', { class: 'w-num', text: s === null ? '—' : String(s) }), el('span', { class: 'w-unit', text: '%' })),
      el('div', { class: 'w-pill' }, el('div', { class: 'w-pill-k', text: 'Weekly' }), el('div', { class: 'w-pill-v', text: w === null ? '—' : `${w}%` }))),
    el('div', { class: 'w-cards' }, card('green', 'Session', s, sReset), card('blue', 'Weekly', w, wReset)),
    el('div', { class: 'w-foot', text: data['usage.updatedAt'] ? ago(data['usage.updatedAt']) : 'Type in your numbers from Claude, Settings, Usage' }));
  root.replaceChildren(widget);
}

function field(id, label, value, step) {
  return el('div', { class: 'w-field' },
    el('label', { for: id, text: label }),
    el('input', { id, type: 'number', inputmode: 'decimal', min: '0', step: step || '1', value: value ?? '' }));
}

function openSheet() {
  haptic('light');
  holdReload('usage-sheet');
  const s = num(data['usage.session']);
  const w = num(data['usage.weekly']);
  const close = () => { back.remove(); releaseReload('usage-sheet'); };
  const fS = field('u-s', 'Session used %', s);
  const fSr = field('u-sr', 'Session resets in (hours)', '', '0.1');
  const fW = field('u-w', 'Weekly used %', w);
  const fWr = field('u-wr', 'Weekly resets in (days)', '', '0.1');
  const save = el('button', { class: 'w-btn primary', type: 'button', text: 'Save' });
  const cancel = el('button', { class: 'w-btn', type: 'button', text: 'Cancel' });
  const back = el('div', { class: 'w-sheet-back' },
    el('div', { class: 'w-sheet', role: 'dialog', 'aria-label': 'Update Claude usage' },
      el('h3', { text: 'Update usage' }),
      el('p', { text: 'Copy these from Claude, Settings, Usage. Leave a reset blank to keep it.' }),
      el('div', { class: 'w-fields' }, fS, fSr, fW, fWr),
      el('div', { class: 'w-actions' }, cancel, save)));
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  cancel.addEventListener('click', close);
  save.addEventListener('click', async () => {
    const val = (node) => node.querySelector('input').value.trim();
    const patch = {};
    const sv = num(val(fS)); const wv = num(val(fW));
    if (val(fS) !== '' && sv === null) return toast('Session must be 0 to 100', { kind: 'error' });
    if (val(fW) !== '' && wv === null) return toast('Weekly must be 0 to 100', { kind: 'error' });
    if (sv !== null) patch['usage.session'] = sv;
    if (wv !== null) patch['usage.weekly'] = wv;
    const sh = Number(val(fSr)); const wd = Number(val(fWr));
    if (val(fSr) !== '' && Number.isFinite(sh) && sh >= 0) patch['usage.sessionResetAt'] = new Date(Date.now() + sh * 3600_000).toISOString();
    if (val(fWr) !== '' && Number.isFinite(wd) && wd >= 0) patch['usage.weeklyResetAt'] = new Date(Date.now() + wd * 86400_000).toISOString();
    if (!Object.keys(patch).length) return close();
    patch['usage.updatedAt'] = new Date().toISOString();
    try {
      const res = await api('/api/settings', { method: 'PATCH', body: patch });
      data = res.settings || { ...data, ...patch };
      render();
      close();
    } catch (err) {
      toast(err && err.message ? err.message : 'Could not save', { kind: 'error' });
    }
  });
  document.body.append(back);
}

async function load() {
  try {
    const res = await api('/api/settings', { timeout: 5000 });
    data = (res && res.settings) || {};
  } catch { /* offline: keep what is shown */ }
  render();
}

load();
setInterval(render, 30_000);                       // keep "resets in" and "updated" fresh
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
