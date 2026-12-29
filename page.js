{
const C = window.CONTENT, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const safe = u => /^(https?:|mailto:|[\w./-]+$)/i.test(u || '') ? esc(u) : '';

document.querySelectorAll('[data-k]').forEach(e => e.textContent = C[e.dataset.k]);
document.title = C.name;
$('big').innerHTML = C.field.word.split('\n').map(esc).join(' <br>');

/* Chesspe */
$('co-intro').textContent = C.chesspe.intro;
$('co-facts').innerHTML = C.chesspe.facts.map(f => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('');
$('co-foot').innerHTML = safe(C.chesspe.url) ? `<a href="${safe(C.chesspe.url)}" class="go">Visit chesspe.com</a>` : '';

/* The line drawing in lookahead.js, on the Hairline engine (hairline.js, MIT, unmodified) */
window.hairline = f => {
  const stage = $('figure'), out = $('read');
  HL.inject(document); stage.dataset.hairline = f.name; stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', f.means);
  const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
  const say = t => out.textContent = t === 'rest' ? 'Settled on the best line. Point at another to follow it.' : 'Following ' + t + ' of 9';
  let last = 'rest'; say(last);
  f.mount({ stage, svg, read: { get textContent() { return last; }, set textContent(t) { say(last = t); } } }, f.range[1]);
};

/* Projects */
$('works').innerHTML = C.projects.map((p, i) => {
  const d = LABS[p.demo] ? p.demo : 'classify', u = safe(p.url);
  return `<article><canvas id="lab-${i}" data-lab="${d}" role="img" aria-label="${esc(LABS[d].how)}"></canvas><div><h3>${esc(p.title)}</h3><p class="when">${esc(p.when)}</p><p class="words">${esc(p.text)}</p><p class="stack">${p.stack.map(esc).join(', ')}</p>${u ? `<a class="go" href="${u}">${/github\.com/.test(u) ? 'See the code' : 'Open the project'}</a>` : ''}<p class="how">${esc(LABS[d].how)}</p></div></article>`;
}).join('');
document.querySelectorAll('[data-lab]').forEach(c => runLab(c, c.dataset.lab));

/* Paper and skills */
const pu = safe(C.paper.url);
$('paper-title').innerHTML = pu ? `<a href="${pu}">${esc(C.paper.title)}</a>` : esc(C.paper.title);
$('paper-by').textContent = C.paper.by; $('paper-where').textContent = C.paper.where;
$('skill-list').innerHTML = C.skills.map(s => `<div><dt>${esc(s.k)}</dt><dd>${esc(s.v)}</dd></div>`).join('');

/* Journey: one shelf of the marble run for each step. run.js draws the shelves */
const now = C.journey.findIndex(j => j.now);
$('steps').innerHTML = C.journey.map((j, i) => `<li class="${i === now ? 'now' : now >= 0 && i > now ? 'later' : ''}"><h3>${esc(j.title)}</h3><p><b>${esc(j.when)}</b><br>${esc(j.text)}</p></li>`).join('');

/* Certificates */
$('certs').innerHTML = C.certificates.map(c => { const u = safe(c.url), m = safe(c.image); return `<li>${m ? `<img src="${m}" alt="">` : ''}<div><h3>${esc(c.title)}</h3><p>${esc(c.issuer)}, ${esc(c.date)}</p></div>${u ? `<a class="go" href="${u}">Verify</a>` : ''}</li>`; }).join('');

/* Menu on narrow screens */
const menu = $('menu'), links = $('links'), show = on => { menu.setAttribute('aria-expanded', on); links.classList.toggle('open', on); menu.textContent = on ? 'Close' : 'Menu'; };
menu.onclick = () => show(menu.getAttribute('aria-expanded') !== 'true');
links.onclick = e => { if (e.target.closest('a')) show(false); };
addEventListener('keydown', e => { if (e.key === 'Escape' && links.classList.contains('open')) { show(false); menu.focus(); } });
addEventListener('click', e => { if (!e.target.closest('nav')) show(false); });

/* The bar: says which section you are in, and swaps its colours to stand out from it */
const parts = [...document.querySelectorAll('[data-ground]')], nav = document.querySelector('nav'), names = Object.fromEntries([...links.querySelectorAll('a')].map(a => [a.hash.slice(1), a.textContent])); let was = '';
const place = () => { const y = nav.offsetHeight / 2, mid = innerHeight * .4, at = v => parts.findLast(e => e.offsetHeight && e.getBoundingClientRect().top <= v) || parts[0]; nav.dataset.on = at(y).dataset.ground === 'pine' ? 'pine' : 'light';
  let e = at(mid), i = parts.indexOf(e); while (i > 0 && !names[parts[i].id] && parts[i].id !== 'about' && parts[i].id !== 'paper') i--; const n = { about: 'About', paper: 'Paper' }[parts[i].id] || names[parts[i].id] || C.name; if (n !== was) { was = n; $('where').textContent = n; } };
addEventListener('scroll', place, { passive: true }); addEventListener('resize', place); place();
$('cv').href = `mailto:${C.email}?subject=${encodeURIComponent('Your CV')}&body=${encodeURIComponent('Hi ' + C.name.split(' ')[0] + ', could you send me your CV?')}`;

/* Contact */
$('mail').textContent = C.email; $('mail').href = 'mailto:' + C.email;
document.querySelectorAll('.links').forEach(e => e.innerHTML = C.links.filter(l => safe(l.url)).map(l => `<a href="${safe(l.url)}">${esc(l.label)}</a>`).join(''));
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(C.email); $('copied').textContent = 'Copied.'; } catch { $('copied').textContent = 'Copying is blocked here. The address is ' + C.email; } };
$('write').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target), a = document.body.appendChild(document.createElement('a')); a.href = `mailto:${C.email}?subject=${encodeURIComponent(f.get('what') + ', from ' + f.get('who'))}&body=${encodeURIComponent(f.get('note') + '\n\n' + f.get('who'))}`; a.click(); a.remove(); $('sent').textContent = 'Your email app should be open now. If it isn’t, copy my address instead.'; };
}
