/* details.js: the plain-text version of the story (for screen readers, no-WebGL, and anyone who'd rather read). */
import { PLACES, PRODUCTS, PERSON } from './content.js';
import { CHAPTERS } from './story.js';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* ---------- panel content ---------- */
export function spotHTML(place, spot, { inList = false } = {}) {
  const prod = spot.product && PRODUCTS[spot.product];
  let h = '';
  const kicker = spot.kicker || place.kicker || '';
  if (!inList) h += `<div class="phead"><span class="pico"><i data-lucide="${esc(place.icon)}" class="ic"></i></span><div><div class="pk">${esc(kicker)}</div><div class="pn">${esc(place.name)}</div></div></div>`;
  else h += `<div class="pk">${esc(place.name)}${kicker ? ' · ' + esc(kicker) : ''}</div>`;
  h += `<h2${inList ? '' : ' id="ptitle"'}>${esc(prod ? prod.name : spot.title)}</h2>`;
  if (spot.id === 'main' && place.role && !prod && place.role !== spot.title) h += `<div class="role">${esc(place.role)}</div>`;
  if (prod) {
    h += `<div class="status"><i></i>${esc(prod.status)} · ${esc(prod.kicker)}</div>`;
    h += `<p class="lead">${esc(prod.summary)}</p>`;
    h += `<div class="shot${prod.phone ? ' phone' : ''}"><img src="${esc(prod.image)}" alt="${esc(prod.name)} interface" loading="lazy" onerror="this.parentNode.remove()"></div>`;
    h += `<div class="qa"><h4>The question</h4><p>${esc(prod.problem)}</p></div><div class="qa"><h4>What I built</h4><p>${esc(prod.build)}</p></div><div class="qa"><h4>Where it stands</h4><p>${esc(prod.state)}</p></div>`;
    h += `<div class="lab">Built with</div><div class="chips">${prod.stack.map(s => `<span>${esc(s)}</span>`).join('')}</div>`;
    h += `<div class="links">${prod.links.map(([l, u], i) => `<a class="btn${i ? ' ghost' : ''}" href="${esc(u)}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${esc(l)} <i data-lucide="arrow-up-right" class="ic"></i></a>`).join('')}</div>`;
    return h;
  }
  if (spot.lead) h += `<p class="lead">${esc(spot.lead)}</p>`;
  if (spot.image) h += `<div class="shot"><img src="${esc(spot.image)}" alt="${esc(spot.title)}" loading="lazy"${spot.focus ? ` style="object-position:${esc(spot.focus)}"` : ''} onerror="this.parentNode.remove()"></div>`;
  if (spot.metrics) h += `<div class="lab">Result</div><div class="mets">${spot.metrics.map(([b, s]) => `<div class="met"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>`;
  if (spot.rows) h += `<div class="rows">${spot.rows.map(([a, b, c]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span><em>${esc(c)}</em></div>`).join('')}</div>`;
  if (spot.bullets) h += `<div class="lab">${spot.metrics ? 'How' : 'What'}</div><ul class="bl">${spot.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`;
  if (spot.skills) h += `<div class="lab">Skills</div><div class="chips">${spot.skills.map(s => `<span>${esc(s)}</span>`).join('')}</div>`;
  if (spot.contact) {
    h += `<div class="links">
      <a class="btn" href="mailto:${PERSON.email}"><i data-lucide="mail" class="ic"></i>Say hello</a>
      <a class="btn ghost" href="${PERSON.linkedin}" target="_blank" rel="noopener"><i data-lucide="linkedin" class="ic"></i>LinkedIn</a>
      <button class="btn ghost" type="button" data-copy="${PERSON.email}"><i data-lucide="copy" class="ic"></i>Copy email</button>
      <a class="btn ghost" href="${PERSON.resume}" data-resume hidden download><i data-lucide="file-down" class="ic"></i>Résumé (PDF)</a></div>`;
  }
  return h;
}

export function listHTML() {
  // the same story as the film: a hello, a chapter index, then each chapter's story with its details folded below
  const film = CHAPTERS.filter(c => c.film !== false), extra = CHAPTERS.filter(c => c.film === false);
  const place = id => PLACES.find(p => p.id === id);
  let h = `<header class="lhero">
    <img class="me" src="${esc(PERSON.portrait)}" alt="Pratham Gupta" onerror="this.remove()">
    <div class="lhtext"><div class="pk" style="--c:#FF8A4C">My story so far</div><h1>Hi, I'm Pratham.</h1>
    <p class="lead">My story so far, chapter by chapter.</p>
    <div class="links"><a class="btn" href="mailto:${PERSON.email}">Say hello</a><a class="btn ghost" href="${PERSON.linkedin}" target="_blank" rel="noopener">LinkedIn</a><a class="btn ghost" href="portfolio.html">Build log</a><a class="btn ghost" href="${PERSON.resume}" data-resume hidden download>Résumé (PDF)</a></div></div>
  </header>
  <nav class="toc" aria-label="Chapters">${film.map((c, i) => `<a href="#ch-${c.id}" style="--c:${(place(c.id) || {}).color || '#FF6A2B'}"><b>${String(i + 1).padStart(2, '0')}</b>${esc(c.title)}</a>`).join('')}</nav>`;
  const chapter = (ch, label) => {
    const pl = place(ch.id); if (!pl) return '';
    let x = `<article class="chapter" id="ch-${ch.id}" style="--c:${pl.color}"><div class="cnum" aria-hidden="true">${label}</div><div class="cbody">
      <div class="pk">${esc(ch.when)}</div><h2 class="chtitle">${esc(ch.title)}</h2><p class="story">${ch.lines.map(esc).join(' ')}</p>`;
    if (ch.id === 'team') return x + `<div class="panel-like">${spotHTML(pl, pl.spots[0], { inList: true })}</div></div></article>`;
    const spots = pl.spots.filter(sp => !sp.contact);
    if (spots.length) x += `<details class="more"><summary>The details</summary>${spots.map(sp => `<div class="panel-like">${spotHTML(pl, sp, { inList: true })}</div>`).join('')}</details>`;
    return x + '</div></article>';
  };
  film.forEach((ch, i) => { h += chapter(ch, String(i + 1).padStart(2, '0')); });
  if (extra.length) { h += `<div class="alsohead">Also</div>`; extra.forEach(ch => { h += chapter(ch, '+'); }); }
  h += `<footer class="lfoot"><div class="fl"><a href="portfolio.html">Build log</a><a href="${PERSON.linkedin}" target="_blank" rel="noopener">LinkedIn</a><button type="button" data-copy="${PERSON.email}">Copy email</button><a href="${PERSON.resume}" data-resume hidden download>Résumé (PDF)</a></div><button type="button" class="totop" data-top><i data-lucide="arrow-up" class="ic"></i>Back to top</button></footer>`;
  return h;
}
