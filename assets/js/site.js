import { initialContent } from './content.js';
import { handleAuthCallback } from '@netlify/identity';

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const safeProjectUrl = value => /^https?:\/\//i.test(String(value || '')) ? value : '';
const safeImageUrl = value => /^\/assets\/images\/[a-z0-9._/-]+$/i.test(String(value || '')) ? value : '';
async function readContent() {
  try { const response = await fetch('/api/content'); if (response.ok) return await response.json(); } catch {}
  return initialContent;
}
function track(type, target) {
  if (navigator.doNotTrack === '1') return;
  fetch('/api/traffic', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, target }) }).catch(() => {});
}
const pageName = location.pathname === '/blog.html' ? 'blog' : 'home';
if (location.hash.includes('recovery_token=')) {
  location.replace(`/admin.html${location.search}${location.hash}`);
} else if (location.hash.includes('invite_token=')) {
  const result = await handleAuthCallback().catch(() => null);
  if (result?.type === 'invite' && result.token) {
    sessionStorage.setItem('portfolio-invite-token', result.token);
    location.replace('/admin.html');
  }
}
if (!sessionStorage.getItem(`visited:${pageName}`)) { sessionStorage.setItem(`visited:${pageName}`, '1'); track('pageview', pageName); }
document.querySelectorAll('a[href^="http"], a[href^="mailto:"]').forEach(link => link.addEventListener('click', () => track('outbound', link.hostname || 'email')));
document.querySelectorAll('[data-year]').forEach(node => node.textContent = new Date().getFullYear());

const content = await readContent();
const projects = document.querySelector('#projects');
if (projects) projects.innerHTML = content.projects.filter(item => item.featured !== false).map((item, index) => `<article class="project-row"><div class="project-index">0${index + 1}</div><div class="project-copy"><p class="eyebrow">${escapeHtml(item.type)} <span>·</span> ${escapeHtml(item.year)}</p><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p><div class="project-tools">${escapeHtml(item.tools)}</div>${safeProjectUrl(item.link) ? `<a class="text-link" href="${escapeHtml(safeProjectUrl(item.link))}" target="_blank" rel="noreferrer">See project ↗</a>` : ''}</div><div class="project-image">${safeImageUrl(item.image) ? `<img src="${escapeHtml(safeImageUrl(item.image))}" alt="${escapeHtml(item.title)}" loading="lazy">` : `<span class="image-placeholder">${escapeHtml(item.title.slice(0, 2).toUpperCase())}</span>`}</div></article>`).join('');
const experience = document.querySelector('#experience');
if (experience) experience.innerHTML = content.experience.map(item => `<article class="experience-row"><div class="experience-date">${escapeHtml(item.period)}</div><div><h3>${escapeHtml(item.role)}</h3><p class="experience-company">${escapeHtml(item.company)} <span>· ${escapeHtml(item.location)}</span></p><p>${escapeHtml(item.description)}</p></div></article>`).join('');
const posts = document.querySelector('#posts');
if (posts) posts.innerHTML = content.posts.filter(post => post.published).sort((a, b) => b.date.localeCompare(a.date)).map(post => `<article class="post-row"><p class="eyebrow">${escapeHtml(post.category)} <span>·</span> ${escapeHtml(new Date(`${post.date}T00:00:00`).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' }))}</p><h2>${escapeHtml(post.title)}</h2><p>${escapeHtml(post.excerpt)}</p><details><summary>Read note <span>↓</span></summary><div class="post-body">${escapeHtml(post.body).split('\n\n').map(paragraph => `<p>${paragraph}</p>`).join('')}</div></details></article>`).join('') || '<p class="muted">No published notes yet. The internet is patient.</p>';
if (window.netlifyIdentity) { window.netlifyIdentity.init(); window.netlifyIdentity.on('login', () => window.netlifyIdentity.close()); }
