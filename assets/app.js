import { icon } from './icons.js';

const LABEL = { done: 'Complete', wip: 'In progress', todo: 'Not started' };
const WEIGHT = { done: 1, wip: 0.5, todo: 0 };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const count = (list) => list.reduce((a, x) => (a[x.status]++, a), { done: 0, wip: 0, todo: 0 });

async function main() {
  const res = await fetch('data/status.json', { cache: 'no-cache' });
  const data = await res.json();

  // Simple text bindings
  document.querySelectorAll('[data-bind]').forEach((el) => {
    const v = data[el.dataset.bind];
    if (v != null) el.textContent = v;
  });
  document.querySelectorAll('[data-bind-href]').forEach((el) => { el.href = data[el.dataset.bindHref]; });
  document.title = `${data.name} · Project map`;

  const updated = new Date(data.updated + 'T12:00:00Z');
  const t = document.getElementById('updated');
  t.dateTime = data.updated;
  t.textContent = updated.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('commit').textContent = data.sourceCommit;

  renderOverall(data);
  renderSkills(data.skills);
  renderRegions(data.groups);
}

function renderOverall(data) {
  const all = [...data.skills, ...data.groups.flatMap((g) => g.items)];
  const c = count(all);
  const total = all.length;
  const pct = Math.round((all.reduce((a, x) => a + WEIGHT[x.status], 0) / total) * 100);

  const bar = document.getElementById('overall-bar');
  bar.innerHTML = ['done', 'wip', 'todo'].map((k) => `<span class="s-${k}" title="${LABEL[k]}: ${c[k]}"></span>`).join('');
  requestAnimationFrame(() => {
    ['done', 'wip', 'todo'].forEach((k, i) => { bar.children[i].style.width = `${(c[k] / total) * 100}%`; });
  });
  bar.setAttribute('aria-label', `${c.done} complete, ${c.wip} in progress, ${c.todo} not started`);
  animateNumber(document.getElementById('overall-pct'), pct, (n) => `${n}%`);

  const s = count(data.skills);
  document.getElementById('stats').innerHTML = `
    <div class="stat is-all"><div class="stat-num">${s.done}/${data.skills.length}</div><div class="stat-label">Skills complete</div></div>
    <div class="stat is-done"><div class="stat-num">${c.done}</div><div class="stat-label">Features complete</div></div>
    <div class="stat is-wip"><div class="stat-num">${c.wip}</div><div class="stat-label">In progress</div></div>
    <div class="stat is-todo"><div class="stat-num">${c.todo}</div><div class="stat-label">Not started</div></div>`;
}

function renderSkills(skills) {
  const grid = document.getElementById('skills-grid');
  grid.innerHTML = skills.map((s, i) => `
    <button class="skill ${s.status}" data-id="${esc(s.id)}" data-status="${s.status}" style="animation-delay:${i * 25}ms"
            aria-label="${esc(s.name)}: ${LABEL[s.status]}">
      <span class="slot">${icon(s.id)}</span>
      <span>
        <span class="skill-name">${esc(s.name)}</span><br>
        <span class="skill-state">${LABEL[s.status]}</span>
      </span>
    </button>`).join('');

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.skill');
    if (btn) openSkill(skills.find((s) => s.id === btn.dataset.id));
  });

  document.querySelectorAll('.filters .chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filters .chip').forEach((c) => c.classList.toggle('is-on', c === chip));
      const f = chip.dataset.filter;
      grid.querySelectorAll('.skill').forEach((el) => el.classList.toggle('is-hidden', f !== 'all' && el.dataset.status !== f));
    });
  });
}

function openSkill(s) {
  const list = (items, cls) => items.length
    ? `<ul class="list ${cls}">${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`
    : `<p class="empty">${cls === 'in' ? 'Nothing yet.' : 'Nothing left on the list.'}</p>`;
  document.getElementById('sheet-body').innerHTML = `
    <div class="sheet-top ${s.status}-c">
      <span class="slot">${icon(s.id)}</span>
      <div><h3>${esc(s.name)}</h3><span class="pill">${LABEL[s.status]}</span></div>
    </div>
    <div class="sheet-main">
      <p class="sheet-summary">${esc(s.summary)}</p>
      <h4>In the game</h4>${list(s.done, 'in')}
      <h4>Still to do</h4>${list(s.left, 'out')}
    </div>`;
  const dlg = document.getElementById('sheet');
  dlg.showModal();
}

function renderRegions(groups) {
  const R = 24, C = 2 * Math.PI * R;
  document.getElementById('regions').innerHTML = groups.map((g, i) => {
    const c = count(g.items);
    const n = g.items.length;
    const doneLen = (c.done / n) * C;
    const wipLen = (c.wip / n) * C;
    const wide = n > 14 ? ' wide' : '';
    return `
      <article class="region${wide}" style="animation-delay:${i * 60}ms">
        <div class="region-head">
          <span class="region-ico">${icon(g.icon)}</span>
          <div><h3>${esc(g.name)}</h3><p class="blurb">${esc(g.blurb)}</p></div>
          <div class="ring" title="${c.done} of ${n} complete">
            <svg viewBox="0 0 58 58">
              <circle class="track" cx="29" cy="29" r="${R}"/>
              <circle class="r-wip" cx="29" cy="29" r="${R}" stroke-dasharray="${doneLen + wipLen} ${C}" />
              <circle class="r-done" cx="29" cy="29" r="${R}" stroke-dasharray="${doneLen} ${C}" />
            </svg>
            <span class="ring-num">${c.done}/${n}</span>
          </div>
        </div>
        <ul class="items">
          ${g.items.map((it) => `<li class="item ${it.status}"${it.note ? ` title="${esc(it.note)}"` : ''}>${esc(it.name)}</li>`).join('')}
        </ul>
      </article>`;
  }).join('');
}

function animateNumber(el, to, fmt) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; }
  const start = performance.now(), dur = 900;
  const step = (now) => {
    const p = Math.min(1, (now - start) / dur);
    el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3))));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

main().catch((err) => {
  console.error(err);
  document.getElementById('skills-grid').innerHTML = '<p class="empty">Could not load data/status.json.</p>';
});
