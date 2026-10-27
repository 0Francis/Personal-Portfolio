import { initialContent } from './content.js';
import { acceptInvite, getUser, handleAuthCallback, logout, onAuthChange, requestPasswordRecovery, updateUser } from '@netlify/identity';

const $ = selector => document.querySelector(selector);
const gate = $('#admin-gate');
const panel = $('#admin-panel');
const status = $('#admin-status');
let content = structuredClone(initialContent);
let selectedId = null;
let inviteToken = null;
let recoveryMode = false;
const schemas = {
  projects: [['title','Title','text'],['year','Year','text'],['type','Category','text'],['description','Description','textarea'],['tools','Tools','text'],['image','Image path','text'],['link','Project URL','url'],['featured','Featured on home','checkbox']],
  experience: [['role','Role','text'],['company','Organization','text'],['period','Period','text'],['location','Location','text'],['description','Description','textarea']],
  posts: [['title','Title','text'],['date','Date','date'],['category','Category','text'],['excerpt','Excerpt','textarea'],['body','Body','textarea'],['published','Published','checkbox']]
};
const kind = () => $('#content-kind').value;
const items = () => content[kind()];
const html = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

$('#login').addEventListener('click', () => $('#login-form').scrollIntoView({ behavior: 'smooth', block: 'center' }));
$('#show-recovery').addEventListener('click', () => {
  $('#login-form').hidden = true;
  $('#recovery-request-form').hidden = false;
  status.textContent = '';
});
$('#back-to-login').addEventListener('click', () => {
  $('#recovery-request-form').hidden = true;
  $('#login-form').hidden = false;
  status.textContent = '';
});
$('#show-bootstrap').addEventListener('click', async () => {
  status.textContent = 'Checking owner setup...';
  let setup;
  try { setup = await api('/api/auth/bootstrap'); }
  catch {
    status.textContent = 'Setup service not found. Deploy the latest site to Netlify, then try again.';
    return;
  }
  if (!setup.available) {
    status.textContent = setup.reason === 'complete'
      ? 'Owner setup is already complete. Sign in with your admin email and password.'
      : 'Setup is not configured. Add PORTFOLIO_ADMIN_EMAIL and a 32+ character PORTFOLIO_ADMIN_BOOTSTRAP_SECRET in Netlify, then redeploy.';
    return;
  }
  $('#login-form').hidden = true;
  $('#show-bootstrap').hidden = true;
  $('#bootstrap-form').hidden = false;
  status.textContent = '';
});
$('#cancel-bootstrap').addEventListener('click', () => {
  $('#bootstrap-form').hidden = true;
  $('#login-form').hidden = false;
  status.textContent = '';
});
$('#logout').addEventListener('click', async () => { await logout(); });
$('#login-form').addEventListener('submit', async event => {
  event.preventDefault(); status.textContent = 'Signing in…';
  const form = new FormData(event.currentTarget);
  try { await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: form.get('email'), password: form.get('password') }) }); await refreshAuth(); }
  catch (error) { status.textContent = error.message; }
});
$('#invite-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const password = form.get('password');
  if (password !== form.get('confirm')) { status.textContent = 'Those passwords do not match.'; return; }
  try { await acceptInvite(inviteToken, password); sessionStorage.removeItem('portfolio-invite-token'); inviteToken = null; await refreshAuth(); }
  catch (error) { status.textContent = error.message; }
});
$('#recovery-request-form').addEventListener('submit', async event => {
  event.preventDefault();
  const email = new FormData(event.currentTarget).get('email');
  try {
    await requestPasswordRecovery(email);
    status.textContent = 'If that email belongs to an account, a reset link is on its way.';
  } catch {
    status.textContent = 'Could not request a reset link. Please try again shortly.';
  }
});
$('#bootstrap-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const secret = form.get('secret');
  const password = form.get('password');
  if (password !== form.get('confirm')) { status.textContent = 'Those passwords do not match.'; return; }
  try {
    await api('/api/auth/bootstrap', { method: 'POST', body: JSON.stringify({ secret, password }) });
    event.currentTarget.reset();
    await refreshAuth();
  } catch (error) { status.textContent = error.message; }
});
$('#reset-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const password = form.get('password');
  if (password !== form.get('confirm')) { status.textContent = 'Those passwords do not match.'; return; }
  try {
    await updateUser({ password });
    recoveryMode = false;
    $('#reset-form').hidden = true;
    status.textContent = 'Password updated. Signing you in...';
    await refreshAuth();
  } catch (error) { status.textContent = error.message; }
});
onAuthChange(async event => {
  if (event === 'logout') { panel.hidden = true; gate.hidden = false; $('#logout').hidden = true; $('#login').hidden = false; status.textContent = 'Signed out.'; }
  else if (event === 'recovery') {
    recoveryMode = true;
    gate.hidden = false; panel.hidden = true;
    $('#login-form').hidden = true; $('#invite-form').hidden = true; $('#recovery-request-form').hidden = true; $('#reset-form').hidden = false;
    status.textContent = '';
  }
  else await refreshAuth();
});

async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || `Request failed (${response.status})`);
  return response.status === 204 ? null : response.json();
}

async function refreshAuth() {
  const user = await getUser();
  if (!user) { gate.hidden = false; panel.hidden = true; return; }
  try {
    content = await api('/api/content?admin=1');
    gate.hidden = true; panel.hidden = false; $('#login').hidden = true; $('#logout').hidden = false; renderList();
  } catch (error) { gate.hidden = false; panel.hidden = true; status.textContent = error.message; }
}

function renderList() {
  const select = $('#item-list');
  select.innerHTML = items().map(item => `<option value="${html(item.id)}">${html(item.title || item.role || 'Untitled')}${item.published === false ? ' (draft)' : ''}</option>`).join('');
  if (!items().some(item => item.id === selectedId)) selectedId = items()[0]?.id || null;
  select.value = selectedId || '';
  renderForm();
}

function renderForm() {
  const item = items().find(entry => entry.id === selectedId);
  $('#fields').innerHTML = (item ? schemas[kind()] : []).map(([key,label,type]) => {
    const value = item[key] ?? '';
    if (type === 'checkbox') return `<label class="field-check"><input name="${key}" type="checkbox" ${value ? 'checked' : ''}> ${label}</label>`;
    return `<label class="field"><span>${label}</span>${type === 'textarea' ? `<textarea name="${key}">${html(value)}</textarea>` : `<input name="${key}" type="${type}" value="${html(value)}">`}</label>`;
  }).join('');
  $('#delete-item').disabled = !item;
}

$('#content-kind').addEventListener('change', () => { selectedId = null; renderList(); });
$('#item-list').addEventListener('change', event => { selectedId = event.target.value; renderForm(); });
$('#new-item').addEventListener('click', () => {
  const id = `${kind().slice(0,-1)}-${crypto.randomUUID().slice(0,8)}`;
  const item = Object.fromEntries(schemas[kind()].map(([key,,type]) => [key, type === 'checkbox' ? false : '']));
  items().unshift({ id, ...item }); selectedId = id; renderList();
});
$('#content-form').addEventListener('submit', async event => {
  event.preventDefault();
  const item = items().find(entry => entry.id === selectedId); if (!item) return;
  for (const [key,,type] of schemas[kind()]) { const field = event.currentTarget.elements.namedItem(key); item[key] = type === 'checkbox' ? field.checked : field.value.trim(); }
  try { await api('/api/content', { method: 'PUT', body: JSON.stringify(content) }); $('#save-status').textContent = 'Saved.'; renderList(); }
  catch (error) { $('#save-status').textContent = error.message; }
});
$('#delete-item').addEventListener('click', async () => {
  if (!selectedId || !confirm('Delete this entry? This cannot be undone.')) return;
  content[kind()] = items().filter(item => item.id !== selectedId); selectedId = null;
  try { await api('/api/content', { method: 'PUT', body: JSON.stringify(content) }); $('#save-status').textContent = 'Deleted.'; renderList(); }
  catch (error) { $('#save-status').textContent = error.message; }
});
document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(tab => tab.classList.toggle('active', tab === button));
  $('#admin-content').hidden = button.dataset.tab !== 'content'; $('#traffic-panel').hidden = button.dataset.tab !== 'analytics';
  if (button.dataset.tab === 'analytics') loadTraffic();
}));
$('#refresh-traffic').addEventListener('click', loadTraffic);

async function loadTraffic() {
  const target = $('#traffic-summary'); target.innerHTML = '<p class="muted">Loading…</p>';
  try {
    const data = await api('/api/traffic');
    const days = Object.entries(data.daily).sort(([a],[b]) => a.localeCompare(b)).slice(-30);
    const max = Math.max(1, ...days.map(([,value]) => value));
    target.innerHTML = `<div class="metric"><strong>${data.pageviews}</strong><span>PAGEVIEWS</span></div><div class="metric"><strong>${data.outbound}</strong><span>OUTBOUND CLICKS</span></div><div class="metric"><strong>${Object.keys(data.daily).length}</strong><span>ACTIVE DAYS</span></div><div class="daily-bars">${days.map(([date,value]) => `<div class="bar-col" title="${date}: ${value}"><div class="bar" style="height:${Math.max(2,value/max*100)}%"></div><span>${date.slice(8)}</span></div>`).join('')}</div>`;
  } catch (error) { target.innerHTML = `<p class="muted">${html(error.message)}</p>`; }
}

const callback = location.hash ? await handleAuthCallback().catch(error => { status.textContent = error.message; return null; }) : null;
inviteToken = callback?.type === 'invite' ? callback.token : sessionStorage.getItem('portfolio-invite-token');
if (inviteToken) { $('#login-form').hidden = true; $('#invite-form').hidden = false; }
if (callback?.type === 'recovery') {
  recoveryMode = true;
  gate.hidden = false; panel.hidden = true;
  $('#login-form').hidden = true; $('#invite-form').hidden = true; $('#recovery-request-form').hidden = true; $('#reset-form').hidden = false;
} else if (!recoveryMode) refreshAuth();
