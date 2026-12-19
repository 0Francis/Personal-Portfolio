// Admin UI: plain DOM, no framework. Text from content and GitHub is only ever set as textContent.

// ---------- token, API, small helpers ----------

const tokenFromHash = new URLSearchParams(location.hash.slice(1)).get('token');
if (tokenFromHash) {
  sessionStorage.setItem('admin-token', tokenFromHash);
  history.replaceState(null, '', '#dashboard');
}
const token = sessionStorage.getItem('admin-token');

class ApiError extends Error {
  constructor(status, data) {
    super(data.error || `Request failed (${status})`);
    this.status = status;
    this.data = data;
  }
}

async function api(path, { method = 'GET', body, form } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'X-Admin-Token': token ?? '', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, data);
  return data;
}

/** h('div', { class: 'x', onclick }, 'text', child) → element. Strings become text nodes. */
function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'value' || (key in node && typeof value !== 'string')) node[key] = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
  return node;
}

/** replaceChildren, skipping null/false slots (the DOM would print them as text). */
function show(node, ...children) {
  node.replaceChildren(...children.flat().filter(child => child !== null && child !== undefined && child !== false));
}

function toast(message, type = '') {
  const node = h('div', { class: type }, message);
  document.getElementById('toast').append(node);
  setTimeout(() => node.remove(), type === 'error' ? 7000 : 3500);
}

/** A notice box for an API error, listing validation problems when there are any. */
function errorBox(error) {
  const problems = error.data?.problems ?? [];
  const box = h('div', { class: 'notice error', role: 'alert' }, error.message, problems.length ? h('ul', {}, problems.map(problem => h('li', {}, problem))) : null);
  // Save buttons sit at the bottom of long forms; bring the reason into view once it is on the page.
  requestAnimationFrame(() => box.isConnected && box.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  return box;
}

const formatBytes = bytes => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);
const formatDate = value => new Date(value).toLocaleDateString('en', { year: 'numeric', month: 'short', day: 'numeric' });
const slugify = value => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// en-CA formats as YYYY-MM-DD in the local time zone (toISOString would give the UTC date).
const today = () => new Date().toLocaleDateString('en-CA');

const getPath = (object, path) => path.split('.').reduce((value, key) => value?.[key], object);
function setPath(object, path, value, optional) {
  const keys = path.split('.');
  const last = keys.pop();
  const parent = keys.reduce((value, key) => (value[key] ??= {}), object);
  if (optional && (value === '' || value === undefined || (Array.isArray(value) && !value.length))) delete parent[last];
  else parent[last] = value;
}

// ---------- shared state ----------

const state = { info: null, site: null, dirty: null };
const view = document.getElementById('view');

function setDirty(label) {
  state.dirty = label;
}
window.addEventListener('beforeunload', event => {
  if (state.dirty) event.preventDefault();
});

// ---------- form fields ----------

/**
 * Field descriptors: { key: 'links.repo', label, type, hint, optional, wide }.
 * type: text (default), textarea, checkbox, url, date, list (comma separated), image.
 */
function field(item, spec, onChange) {
  const value = getPath(item, spec.key);
  const update = next => {
    setPath(item, spec.key, next, spec.optional);
    onChange();
  };
  const wrap = (control, extra) => h('label', { class: `field${spec.wide ? ' wide' : ''}` }, h('span', {}, spec.label), control, spec.hint ? h('small', {}, spec.hint) : null, extra);

  if (spec.type === 'checkbox') {
    return h('label', { class: `check${spec.wide ? ' wide' : ''}` }, h('input', { type: 'checkbox', checked: Boolean(value), onchange: event => update(event.target.checked) }), spec.label);
  }
  if (spec.type === 'textarea') {
    return wrap(h('textarea', { value: value ?? '', rows: spec.rows ?? 4, oninput: event => update(event.target.value) }));
  }
  if (spec.type === 'list') {
    return wrap(h('input', { value: (value ?? []).join(', '), oninput: event => update(event.target.value.split(',').map(part => part.trim().replace(/^@/, '')).filter(Boolean)) }));
  }
  if (spec.type === 'image') return imageField(spec, value, update);
  return wrap(h('input', { type: spec.type ?? 'text', value: value ?? '', placeholder: spec.placeholder, oninput: event => update(event.target.value.trim() === '' ? '' : event.target.value) }));
}

function imageField(spec, value, update) {
  const thumb = h('div', { class: 'thumb' });
  const input = h('input', { value: value ?? '', placeholder: 'https://… or /assets/images/…' });
  const showThumb = url => show(thumb, url ? h('img', { src: url, alt: '' }) : 'no image');
  const set = url => {
    input.value = url;
    showThumb(url);
    update(url);
  };
  input.addEventListener('input', () => set(input.value.trim()));
  showThumb(value);

  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    const chosen = file.files[0];
    if (!chosen) return;
    const url = await uploadImage(chosen);
    if (url) set(url);
    file.value = '';
  } });

  return h('div', { class: `field${spec.wide ? ' wide' : ''}` },
    h('span', {}, spec.label),
    h('div', { class: 'image-field' }, thumb, h('div', {},
      input,
      h('div', { class: 'row mt-sm' },
        h('button', { type: 'button', class: 'button button-outline button-small', onclick: () => file.click() }, 'Upload…'),
        h('button', { type: 'button', class: 'button button-outline button-small', onclick: async () => { const url = await pickImage(); if (url) set(url); } }, 'Choose from R2'),
        h('button', { type: 'button', class: 'button button-outline button-small', onclick: () => set('') }, 'Clear'),
        file)
    )),
    spec.hint ? h('small', {}, spec.hint) : null);
}

async function uploadImage(file, name) {
  if (!state.info.r2.configured) {
    toast('R2 is not configured yet. See the Images page.', 'error');
    return null;
  }
  const form = new FormData();
  form.append('file', file);
  if (name) form.append('name', name);
  toast(`Uploading ${file.name}…`);
  try {
    const result = await api('/images', { method: 'POST', form });
    toast(`Uploaded: ${result.width}×${result.height}, ${formatBytes(result.bytes)}`);
    if (result.hostAdded) toast(`Added ${state.info.r2.host} to imageHosts in content/config.json`);
    return result.url;
  } catch (error) {
    toast(error.message, 'error');
    return null;
  }
}

/** Opens the gallery dialog; resolves with the chosen URL, or null. */
function pickImage() {
  const dialog = document.getElementById('gallery');
  return new Promise(resolve => {
    const close = url => { dialog.close(); resolve(url); };
    show(dialog, h('h2', { class: 'sub mt-0' }, 'Choose an image'), h('p', { class: 'muted' }, 'Loading…'));
    dialog.onclose = () => resolve(null);
    dialog.showModal();
    api('/images').then(images => {
      show(dialog, 
        h('div', { class: 'row spread' }, h('h2', { class: 'sub mt-0' }, 'Choose an image'), h('button', { class: 'button button-outline button-small', onclick: () => close(null) }, 'Cancel')),
        images.length ? h('div', { class: 'cards' }, images.map(image => h('div', { class: 'card', onclick: () => close(image.url) }, h('img', { src: image.url, alt: '', loading: 'lazy' }), h('div', {}, h('code', {}, image.key))))) : h('p', { class: 'muted' }, 'No images uploaded yet.')
      );
    }).catch(error => show(dialog, errorBox(error), h('button', { class: 'button button-outline', onclick: () => close(null) }, 'Close')));
  });
}

// ---------- list editor (projects, experience) ----------

/**
 * A list on the left, a form on the right; "Save" writes the whole section, in list order.
 * options: { section, title, lead, fields, label(item), detail(item), blank(), extra(item) }
 */
function listEditor(options, { items, selectIndex = 0, startDirty = false } = {}) {
  let list = items ?? structuredClone(state.site[options.section]).sort((a, b) => a.order - b.order);
  let selected = Math.min(selectIndex, list.length - 1);
  let error = null;
  const markDirty = () => { setDirty(options.title); render(); };
  if (startDirty) setDirty(options.title);

  const move = (index, by) => {
    const [item] = list.splice(index, 1);
    list.splice(index + by, 0, item);
    if (selected === index) selected = index + by;
    else if (selected === index + by) selected = index;
    markDirty();
  };

  async function save() {
    const payload = list.map((item, index) => ({ ...item, order: index + 1 }));
    try {
      const site = await api(`/site/${options.section}`, { method: 'PUT', body: payload });
      state.site = site;
      list = structuredClone(site[options.section]).sort((a, b) => a.order - b.order);
      error = null;
      setDirty(null);
      toast(`${options.title} saved`);
    } catch (caught) {
      error = caught;
    }
    render();
  }

  function render() {
    const item = list[selected];
    const listNodes = list.map((entry, index) => h('div', { class: 'list-item', 'aria-selected': String(index === selected), onclick: () => { selected = index; render(); } },
      h('div', {}, options.label(entry) || '(untitled)', h('small', {}, options.detail(entry))),
      h('div', { class: 'moves' },
        h('button', { class: 'icon-button', title: 'Move up', disabled: index === 0, onclick: event => { event.stopPropagation(); move(index, -1); } }, '↑'),
        h('button', { class: 'icon-button', title: 'Move down', disabled: index === list.length - 1, onclick: event => { event.stopPropagation(); move(index, 1); } }, '↓'))));

    const form = item ? h('div', { class: 'panel' },
      h('div', { class: 'form' }, options.fields.map(spec => field(item, spec, () => { setDirty(options.title); refreshList(); }))),
      options.extra?.(item),
      h('div', { class: 'row spread mt-sm' },
        h('button', { class: 'button button-danger', onclick: () => {
          if (!confirm(`Delete "${options.label(item) || 'this entry'}"? It is removed when you save.`)) return;
          list.splice(selected, 1);
          selected = Math.max(0, selected - 1);
          markDirty();
        } }, 'Delete'),
        h('button', { class: 'button button-dark', onclick: save }, `Save ${options.title.toLowerCase()}`))
    ) : h('p', { class: 'muted' }, 'Nothing here yet.');

    show(view, 
      h('h1', {}, options.title),
      h('p', { class: 'lead' }, options.lead),
      state.dirty ? h('div', { class: 'notice warn' }, 'Unsaved changes. Save to write them to content/.') : null,
      error ? errorBox(error) : null,
      h('div', { class: 'split' },
        h('div', {}, h('div', { class: 'list' }, listNodes), h('div', { class: 'list-actions' },
          h('button', { class: 'button button-outline', onclick: () => { list.push(options.blank()); selected = list.length - 1; markDirty(); } }, '+ New'),
          h('button', { class: 'button button-dark', onclick: save, disabled: !state.dirty }, 'Save'))),
        form)
    );
  }

  // Typing should not rebuild the form (it would lose focus), so only the list labels refresh.
  function refreshList() {
    view.querySelectorAll('.list-item').forEach((node, index) => {
      const entry = list[index];
      node.firstChild.firstChild.textContent = options.label(entry) || '(untitled)';
      node.firstChild.querySelector('small').textContent = options.detail(entry);
    });
    const save = view.querySelector('.list-actions .button-dark');
    if (save) save.disabled = false;
  }

  render();
}

const projectEditor = {
  section: 'projects',
  title: 'Projects',
  lead: 'Featured projects appear on the home page, in this order. Unfeatured ones stay in content but are hidden.',
  label: project => `${project.featured ? '★ ' : ''}${project.title}`,
  detail: project => `${project.year} · ${project.type || 'no type'}`,
  blank: () => ({ id: '', title: '', year: String(new Date().getFullYear()), type: '', summary: '', description: '', tools: [], image: '', imageAlt: '', links: {}, featured: false, order: 0 }),
  fields: [
    { key: 'title', label: 'Title' },
    { key: 'id', label: 'ID', hint: 'a-z, 0-9 and hyphens; must be unique' },
    { key: 'type', label: 'Type', placeholder: 'WEB APP' },
    { key: 'year', label: 'Year' },
    { key: 'summary', label: 'One-line summary', wide: true },
    { key: 'description', label: 'Description', type: 'textarea', wide: true, hint: 'Problem → what you built → result.' },
    { key: 'tools', label: 'Tools', type: 'list', wide: true, hint: 'Comma separated' },
    { key: 'team', label: 'Teammates', type: 'list', wide: true, optional: true, hint: 'GitHub usernames, comma separated. Shown as "Built with @name" links.' },
    { key: 'image', label: 'Image', type: 'image', wide: true },
    { key: 'imageAlt', label: 'Image description (alt text)', wide: true },
    { key: 'links.repo', label: 'Repo link', type: 'url', optional: true },
    { key: 'links.live', label: 'Live link', type: 'url', optional: true },
    { key: 'links.caseStudy', label: 'Case study link', type: 'url', optional: true },
    { key: 'source.github', label: 'GitHub source (owner/repo)', optional: true },
    { key: 'featured', label: 'Featured on the home page', type: 'checkbox', wide: true }
  ],
  extra: project => {
    const saved = state.site.projects.some(entry => entry.id === project.id);
    const study = (state.caseStudies ?? []).find(entry => entry.project === project.id);
    const note = !saved ? 'Save the project first.'
      : study ? (study.published ? `Published at /work/${project.id}/` : 'Draft: not on the site yet.')
      : `Optional long-form write-up, shown at /work/${project.id}/.`;
    return h('div', { class: 'row mt-sm' },
      h('button', { class: 'button button-outline', disabled: !saved, onclick: () => {
        if (state.dirty && !confirm(`${state.dirty} has unsaved changes. Leave anyway?`)) return;
        setDirty(null);
        caseStudyEditor(project);
      } }, study ? 'Edit case study' : 'Write a case study'),
      h('small', { class: 'muted' }, note));
  }
};

const experienceEditor = {
  section: 'experience',
  title: 'Experience',
  lead: 'Shown on the home page in this order.',
  label: item => item.role,
  detail: item => `${item.company} · ${item.period}`,
  blank: () => ({ id: '', role: '', company: '', period: '', location: '', description: '', order: 0 }),
  fields: [
    { key: 'role', label: 'Role' },
    { key: 'id', label: 'ID', hint: 'a-z, 0-9 and hyphens' },
    { key: 'company', label: 'Company' },
    { key: 'period', label: 'Period', placeholder: '2025 - Present' },
    { key: 'location', label: 'Location' },
    { key: 'description', label: 'Description', type: 'textarea', wide: true }
  ]
};

// ---------- views ----------

const views = {
  async dashboard() {
    const status = await api('/publish/status');
    const { projects, experience } = state.site;
    const posts = await api('/posts');
    const { r2 } = state.info;
    show(view, 
      h('h1', {}, 'Dashboard'),
      h('p', { class: 'lead' }, 'Edit content here, check it in the preview, then publish. Publishing commits content/ and pushes; Netlify deploys the push.'),
      h('div', { class: 'stats' },
        h('div', { class: 'stat' }, h('strong', {}, status.branch), h('span', {}, 'branch')),
        h('div', { class: 'stat' }, h('strong', {}, status.contentChanges.length ? `${status.contentChanges.length} changed` : 'clean'), h('span', {}, 'content/ vs last commit')),
        h('div', { class: 'stat' }, h('strong', {}, status.ahead === null ? 'no upstream' : status.ahead ? `${status.ahead} to push` : 'pushed'), h('span', {}, 'commits not on GitHub')),
        h('div', { class: 'stat' }, h('strong', {}, `${projects.filter(project => project.featured).length}/${projects.length}`), h('span', {}, 'featured projects')),
        h('div', { class: 'stat' }, h('strong', {}, String(experience.length)), h('span', {}, 'experience entries')),
        h('div', { class: 'stat' }, h('strong', {}, `${posts.filter(post => post.published).length}/${posts.length}`), h('span', {}, 'posts published'))),
      status.lastCommit ? h('p', {}, 'Last commit: ', h('code', {}, status.lastCommit.hash), ` ${status.lastCommit.subject} (${status.lastCommit.when})`) : null,
      status.branch !== 'main' ? h('div', { class: 'notice warn' }, `You are on ${status.branch}. Netlify only deploys main to production; pushes to this branch show up as a deploy preview if it has a pull request.`) : null,
      status.changes.length > status.contentChanges.length ? h('div', { class: 'notice' }, 'There are changes outside content/ too. Publish never commits those; handle them with git yourself.') : null,
      r2.configured ? h('div', { class: 'notice' }, `Images upload to R2 and are served from ${r2.host}.`) : h('div', { class: 'notice warn' }, 'R2 is not configured, so image uploads are off. See the Images page.'),
      h('div', { class: 'row' },
        h('a', { class: 'button button-dark', href: state.info.previewUrl, target: '_blank', rel: 'noreferrer' }, 'Open preview ↗'),
        h('a', { class: 'button button-outline', href: state.info.siteUrl, target: '_blank', rel: 'noreferrer' }, 'Open live site ↗'))
    );
  },

  async projects() {
    state.caseStudies = await api('/work');
    listEditor(projectEditor);
  },
  experience: () => listEditor(experienceEditor),

  profile() {
    const profile = structuredClone(state.site.profile);
    let error = null;
    const fields = [
      { key: 'name', label: 'Name' },
      { key: 'location', label: 'Location' },
      { key: 'headline', label: 'Headline', hint: 'The last word is highlighted on the home page.', wide: true },
      { key: 'intro', label: 'Intro', type: 'textarea', wide: true },
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'availability', label: 'Availability', hint: 'Leave empty to hide.' },
      { key: 'photo', label: 'Profile photo', type: 'image', wide: true, hint: 'The hero image on the home page. Uploads are converted to WebP.' },
      { key: 'photoAlt', label: 'Photo description (alt text)', wide: true, hint: 'Leave empty to use your name.' },
      { key: 'socials.github', label: 'GitHub URL', type: 'url' },
      { key: 'socials.linkedin', label: 'LinkedIn URL', type: 'url' }
    ];
    const render = () => show(view, 
      h('h1', {}, 'Profile'),
      h('p', { class: 'lead' }, 'Name, intro and contact details for the home page, footer and link previews.'),
      error ? errorBox(error) : null,
      h('div', { class: 'panel' },
        h('div', { class: 'form' }, fields.map(spec => field(profile, spec, () => setDirty('Profile')))),
        h('button', { class: 'button button-dark', onclick: async () => {
          try {
            state.site = await api('/site/profile', { method: 'PUT', body: profile });
            error = null;
            setDirty(null);
            toast('Profile saved');
          } catch (caught) { error = caught; }
          render();
        } }, 'Save profile'))
    );
    render();
  },

  async github() {
    show(view, h('h1', {}, 'Import from GitHub'), h('p', { class: 'muted' }, 'Loading repositories…'));
    let repos;
    try {
      repos = await api('/github/repos');
    } catch (error) {
      view.append(errorBox(error));
      return;
    }
    let showForks = false;
    const importRepo = async repo => {
      try {
        const draft = await api(`/github/draft?repo=${encodeURIComponent(repo.fullName)}`);
        const items = [...structuredClone(state.site.projects).sort((a, b) => a.order - b.order), draft];
        current = 'projects';
        history.replaceState(null, '', '#projects');
        navigate('projects', false);
        listEditor(projectEditor, { items, selectIndex: items.length - 1, startDirty: true });
        toast('Draft created. Fill in the type and description, then save.');
      } catch (error) {
        toast(error.message, 'error');
      }
    };
    const render = () => {
      const shown = repos.filter(repo => showForks || !repo.fork);
      show(view, 
        h('h1', {}, 'Import from GitHub'),
        h('p', { class: 'lead' }, `Public repositories, most recently pushed first.${state.info.github ? '' : ' Without GITHUB_TOKEN the API allows 60 requests an hour.'} Importing prefills a project draft; nothing is saved until you save it.`),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: showForks, onchange: event => { showForks = event.target.checked; render(); } }), 'Show forks'),
        h('table', {},
          h('thead', {}, h('tr', {}, ['Repository', 'Language', '★', 'Last push', ''].map(label => h('th', {}, label)))),
          h('tbody', {}, shown.map(repo => h('tr', {},
            h('td', {}, h('a', { href: repo.url, target: '_blank', rel: 'noreferrer' }, h('strong', {}, repo.name)), ' ',
              repo.fork ? h('span', { class: 'badge' }, 'fork') : null, ' ',
              repo.archived ? h('span', { class: 'badge' }, 'archived') : null,
              h('br'), h('small', {}, repo.description || 'No description')),
            h('td', {}, repo.language ?? '–'),
            h('td', {}, String(repo.stars)),
            h('td', {}, formatDate(repo.pushedAt)),
            h('td', {}, repo.imported ? h('span', { class: 'badge green' }, 'imported') : h('button', { class: 'button button-outline button-small', onclick: () => importRepo(repo) }, 'Import')))))));
    };
    render();
  },

  async posts() {
    const posts = await api('/posts');
    show(view, 
      h('h1', {}, 'Posts'),
      h('p', { class: 'lead' }, 'Drafts are never built, but once published to GitHub every file in content/ is public in the repo.'),
      h('div', { class: 'row mb' }, h('button', { class: 'button button-dark', onclick: () => postEditor(null) }, '+ New post')),
      posts.length ? h('table', {},
        h('thead', {}, h('tr', {}, ['Title', 'Date', 'Status'].map(label => h('th', {}, label)))),
        h('tbody', {}, posts.map(post => h('tr', {},
          h('td', {}, h('a', { href: '#posts', onclick: event => { event.preventDefault(); postEditor(post.slug); } }, h('strong', {}, post.title || post.slug)), h('br'), h('small', {}, post.excerpt ?? '')),
          h('td', {}, post.date ?? '–'),
          h('td', {}, post.problems.length ? h('span', { class: 'badge red', title: post.problems.join('\n') }, 'invalid') : post.published ? h('span', { class: 'badge green' }, 'published') : h('span', { class: 'badge' }, 'draft'))))))
        : h('p', { class: 'muted' }, 'No posts yet. The blog shows an empty state and the Notes link stays hidden until one is published.')
    );
  },

  async images() {
    const { r2 } = state.info;
    if (!r2.configured) {
      show(view, 
        h('h1', {}, 'Images'),
        h('div', { class: 'notice warn' }, 'Image uploads are off. Fix these in .env, then restart the admin:', h('ul', {}, r2.missing.map(name => h('li', {}, h('code', {}, name))))),
        h('p', { class: 'muted' }, 'Until then, images can still point at files in src/public/assets/images/.')
      );
      return;
    }
    show(view, h('h1', {}, 'Images'), h('p', { class: 'muted' }, 'Loading…'));
    let images;
    try {
      images = await api('/images');
    } catch (error) {
      view.append(errorBox(error));
      return;
    }
    const name = h('input', { class: 'inline-input w-sm', placeholder: 'Name (optional), e.g. barqata dashboard' });
    const file = h('input', { type: 'file', accept: 'image/*' });
    const remove = async image => {
      if (!confirm(`Delete ${image.key} from R2?`)) return;
      try {
        await api(`/images?key=${encodeURIComponent(image.key)}`, { method: 'DELETE' });
      } catch (error) {
        if (error.status !== 409) return toast(error.message, 'error');
        if (!confirm(`Still used by: ${error.data.usedBy.join(', ')}.\n\nThose pages will show a broken image. Delete anyway?`)) return;
        await api(`/images?key=${encodeURIComponent(image.key)}&force=1`, { method: 'DELETE' });
      }
      toast('Deleted');
      views.images();
    };
    show(view, 
      h('h1', {}, 'Images'),
      h('p', { class: 'lead' }, `Uploads are resized to fit 1600px, converted to WebP and stripped of metadata, then stored on R2 (${r2.host}).`),
      h('div', { class: 'panel row mb-lg' }, file, name, h('button', { class: 'button button-dark', onclick: async () => {
        if (!file.files[0]) return toast('Choose a file first', 'error');
        if (await uploadImage(file.files[0], name.value.trim())) views.images();
      } }, 'Upload')),
      images.length ? h('div', { class: 'cards' }, images.map(image => h('div', { class: 'card' },
        h('img', { src: image.url, alt: '', loading: 'lazy' }),
        h('div', {},
          h('code', {}, image.key),
          h('span', {}, `${formatBytes(image.size)} · ${formatDate(image.lastModified)}`),
          image.usedBy.length ? h('span', { class: 'badge green' }, `used by ${image.usedBy.join(', ')}`) : h('span', { class: 'badge' }, 'unused'),
          h('div', { class: 'row' },
            h('button', { class: 'button button-outline button-small', onclick: () => navigator.clipboard.writeText(image.url).then(() => toast('URL copied')) }, 'Copy URL'),
            h('button', { class: 'button button-danger button-small', onclick: () => remove(image) }, 'Delete'))))))
        : h('p', { class: 'muted' }, 'No images yet.')
    );
  },

  async publish() {
    const status = await api('/publish/status');
    const message = h('input', { class: 'inline-input w-md', placeholder: 'What changed? e.g. add BARQATA project' });
    const results = h('div', {});
    const publishButton = h('button', { class: 'button button-dark', disabled: !status.contentChanges.length && !status.ahead, onclick: async () => {
      publishButton.disabled = true;
      show(results, h('p', { class: 'muted' }, 'Validating, building, committing and pushing…'));
      try {
        const result = await api('/publish', { method: 'POST', body: { message: message.value } });
        show(results, h('div', { class: 'notice' }, `Pushed ${result.branch}. Netlify will deploy it in about a minute.`), steps(result.steps));
        toast('Published');
      } catch (error) {
        show(results, errorBox(error), error.data?.steps ? steps(error.data.steps) : null);
      }
      publishButton.disabled = false;
    } }, status.contentChanges.length ? 'Commit & push' : 'Push');

    const steps = list => h('div', {}, list.map(step => h('div', { class: 'step' },
      h('h3', {}, `${step.ok ? '✓' : '✗'} ${step.name}`),
      step.hint ? h('div', { class: 'notice warn' }, step.hint) : null,
      step.output ? h('pre', { class: 'output' }, step.output) : null)));

    show(view, 
      h('h1', {}, 'Publish'),
      h('p', { class: 'lead' }, 'Validate and build, review the diff, then commit content/ and push. Only files in content/ are ever committed from here.'),
      status.branch !== 'main' ? h('div', { class: 'notice warn' }, `Branch ${status.branch}: this will not reach the production site until it is merged into main.`) : null,
      h('h2', { class: 'sub' }, 'Changed content'),
      status.contentChanges.length ? h('pre', { class: 'output' }, status.contentChanges.join('\n')) : h('p', { class: 'muted' }, status.ahead ? `No new changes, but ${status.ahead} commit(s) are waiting to be pushed.` : 'Nothing to publish.'),
      h('div', { class: 'row my' },
        h('button', { class: 'button button-outline', onclick: async () => {
          show(results, h('p', { class: 'muted' }, 'Validating and building…'));
          try {
            const check = await api('/publish/check', { method: 'POST', body: {} });
            show(results, steps(check.steps), check.diff ? h('div', {}, h('h2', { class: 'sub' }, 'Diff'), diffView(check.diff)) : null);
          } catch (error) {
            show(results, errorBox(error));
          }
        } }, 'Check & show diff')),
      status.contentChanges.length ? h('div', { class: 'row mb-lg' }, h('span', { class: 'muted' }, 'content:'), message, publishButton) : status.ahead ? publishButton : null,
      results
    );
  }
};

function diffView(diff) {
  return h('pre', { class: 'output diff' }, diff.split('\n').map(line => {
    const kind = line.startsWith('+') && !line.startsWith('+++') ? 'add' : line.startsWith('-') && !line.startsWith('---') ? 'del' : line.startsWith('@@') || line.startsWith('diff ') ? 'meta' : '';
    return h('span', { class: kind }, `${line}\n`);
  }));
}

/** Post editor with a live preview rendered by the build's Markdown pipeline. */
async function postEditor(slug) {
  const post = slug ? await api(`/posts/${slug}`) : { title: '', slug: '', date: today(), category: 'NOTES', excerpt: '', coverImage: '', published: false, body: '' };
  let slugTouched = Boolean(slug);
  let error = null;
  const preview = h('div', { class: 'preview post-body' });
  let timer;
  const refreshPreview = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const { html } = await api('/posts/preview', { method: 'POST', body: { body: post.body } });
      preview.innerHTML = html; // sanitized on the server by the same rules as the build
    }, 250);
  };

  const fields = [
    { key: 'title', label: 'Title' },
    { key: 'slug', label: 'Slug', hint: 'URL: /blog/<slug>/' },
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'category', label: 'Category' },
    { key: 'excerpt', label: 'Excerpt', wide: true, hint: 'One sentence for listings and link previews.' },
    { key: 'coverImage', label: 'Cover image', type: 'image', wide: true, optional: true },
    { key: 'published', label: 'Published', type: 'checkbox', wide: true }
  ];

  const render = () => {
    const form = h('div', { class: 'form' }, fields.map(spec => field(post, spec, () => {
      setDirty('Post');
      if (spec.key === 'slug') slugTouched = true;
      if (spec.key === 'title' && !slugTouched) {
        post.slug = slugify(post.title);
        form.querySelectorAll('input')[1].value = post.slug;
      }
    })));
    const body = h('textarea', { value: post.body, oninput: event => { post.body = event.target.value; setDirty('Post'); refreshPreview(); } });
    show(view, 
      h('p', {}, h('a', { href: '#posts' }, '← All posts')),
      h('h1', {}, slug ? 'Edit post' : 'New post'),
      error ? errorBox(error) : null,
      h('div', { class: 'panel' }, form,
        h('div', { class: 'field' }, h('span', {}, 'Body (Markdown) · Preview'), h('div', { class: 'editor' }, body, preview)),
        h('div', { class: 'row spread' },
          slug ? h('button', { class: 'button button-danger', onclick: async () => {
            if (!confirm(`Delete "${post.title}"?`)) return;
            await api(`/posts/${slug}`, { method: 'DELETE' });
            setDirty(null);
            toast('Post deleted');
            navigate('posts');
          } }, 'Delete') : h('span'),
          h('button', { class: 'button button-dark', onclick: async () => {
            try {
              const saved = slug ? await api(`/posts/${slug}`, { method: 'PUT', body: post }) : await api('/posts', { method: 'POST', body: post });
              setDirty(null);
              toast('Post saved');
              postEditor(saved.slug);
            } catch (caught) {
              error = caught;
              render();
            }
          } }, 'Save post')))
    );
    refreshPreview();
  };
  render();
}

/** Case study editor: Markdown with the same live preview as posts, saved to content/work/<id>.md. */
async function caseStudyEditor(project) {
  const existing = (state.caseStudies ?? []).find(entry => entry.project === project.id);
  const study = existing ? await api(`/work/${project.id}`) : { project: project.id, published: false, body: `## The problem\n\n## What I built\n\n## How it turned out\n` };
  let error = null;
  const preview = h('div', { class: 'preview post-body' });
  let timer;
  const refreshPreview = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      const { html } = await api('/posts/preview', { method: 'POST', body: { body: study.body } });
      preview.innerHTML = html; // sanitized on the server by the same rules as the build
    }, 250);
  };
  const back = async () => { setDirty(null); await views.projects(); };

  const render = () => {
    const body = h('textarea', { value: study.body, oninput: event => { study.body = event.target.value; setDirty('Case study'); refreshPreview(); } });
    show(view,
      h('p', {}, h('a', { href: '#projects', onclick: event => { event.preventDefault(); if (!state.dirty || confirm('Case study has unsaved changes. Leave anyway?')) back(); } }, '← Projects')),
      h('h1', {}, `Case study: ${project.title}`),
      h('p', { class: 'lead' }, `Shown at /work/${project.id}/ with the project's type, tools, team and links above it. The project card links to it once it is published.`),
      error ? errorBox(error) : null,
      study.problems?.length ? errorBox({ message: study.problems.join('\n') }) : null,
      h('div', { class: 'panel' },
        h('div', { class: 'form' }, field(study, { key: 'published', label: 'Published', type: 'checkbox', wide: true }, () => setDirty('Case study'))),
        h('div', { class: 'field' }, h('span', {}, 'Body (Markdown) · Preview'), h('div', { class: 'editor' }, body, preview)),
        h('div', { class: 'row spread' },
          existing ? h('button', { class: 'button button-danger', onclick: async () => {
            if (!confirm(`Delete the case study for "${project.title}"?`)) return;
            await api(`/work/${project.id}`, { method: 'DELETE' });
            toast('Case study deleted');
            back();
          } }, 'Delete') : h('span'),
          h('button', { class: 'button button-dark', onclick: async () => {
            try {
              await api(`/work/${project.id}`, { method: 'PUT', body: study });
              setDirty(null);
              toast('Case study saved');
              state.caseStudies = await api('/work');
              caseStudyEditor(project);
            } catch (caught) {
              error = caught;
              render();
            }
          } }, 'Save case study')))
    );
    refreshPreview();
  };
  render();
}

// ---------- routing ----------

async function navigate(name, run = true) {
  if (!views[name]) name = 'dashboard';
  document.querySelectorAll('#nav a').forEach(link => link.toggleAttribute('aria-current', link.getAttribute('href') === `#${name}`));
  if (!run) return;
  try {
    await views[name]();
  } catch (error) {
    show(view, errorBox(error));
  }
}

let current = location.hash.slice(1);
window.addEventListener('hashchange', () => {
  const next = location.hash.slice(1);
  if (state.dirty && !confirm(`${state.dirty} has unsaved changes. Leave anyway?`)) {
    history.replaceState(null, '', `#${current}`);
    return;
  }
  setDirty(null);
  current = next;
  navigate(next);
});

async function start() {
  if (!token) {
    show(view, h('h1', {}, 'Open the admin from the terminal'), h('p', { class: 'lead' }, 'For safety, the admin needs the one-time link that `npm run admin` prints (it ends in #token=…). Open that link in this browser tab.'));
    return;
  }
  try {
    [state.info, state.site] = await Promise.all([api('/info'), api('/site')]);
  } catch (error) {
    show(view, h('h1', {}, 'Cannot reach the admin API'), errorBox(error), h('p', { class: 'lead' }, 'If the admin restarted, it printed a new link: open that one.'));
    return;
  }
  document.getElementById('preview-link').href = state.info.previewUrl;
  document.getElementById('live-link').href = state.info.siteUrl;
  navigate(current);
}

start();
