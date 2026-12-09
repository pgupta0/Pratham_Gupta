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
  if (spot.id === 'main' && place.role && !prod) h += `<div class="role">${esc(place.role)}</div>`;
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
  if (spot.image) h += `<div class="shot"><img src="${esc(spot.image)}" alt="${esc(spot.title)}" loading="lazy" onerror="this.parentNode.remove()"></div>`;
  if (spot.metrics) h += `<div class="lab">Result</div><div class="mets">${spot.metrics.map(([b, s]) => `<div class="met"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>`;
  if (spot.rows) h += `<div class="rows">${spot.rows.map(([a, b, c]) => `<div><b>${esc(a)}</b><span>${esc(b)}</span><em>${esc(c)}</em></div>`).join('')}</div>`;
  if (spot.bullets) h += `<div class="lab">${spot.metrics ? 'How' : 'What'}</div><ul class="bl">${spot.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul>`;
  if (spot.skills) h += `<div class="lab">Skills</div><div class="chips">${spot.skills.map(s => `<span>${esc(s)}</span>`).join('')}</div>`;
  if (spot.contact) {
    h += `<div class="links">
      <a class="btn" href="mailto:${PERSON.email}"><i data-lucide="mail" class="ic"></i>${PERSON.email}</a>
      <a class="btn ghost" href="tel:${PERSON.tel}"><i data-lucide="phone" class="ic"></i>${PERSON.phone}</a>
      <a class="btn ghost" href="${PERSON.linkedin}" target="_blank" rel="noopener"><i data-lucide="linkedin" class="ic"></i>LinkedIn</a>
      <button class="btn ghost" type="button" data-copy="${PERSON.email}"><i data-lucide="copy" class="ic"></i>Copy email</button></div>`;
  }
  return h;
}

export function listHTML() {
  // the same story as the film: an introduction, then each chapter's story followed by its details
  let h = `<section class="intro"><img class="me" src="${esc(PERSON.portrait)}" alt="Pratham Gupta" onerror="this.remove()"><div><div class="pk" style="--c:#FF6A2B">MBA 2027 · BITS School of Management</div><h2 style="margin-top:8px;font-size:30px;font-weight:800;letter-spacing:-.04em">Hi, I'm Pratham.</h2><p class="lead">My story so far, chapter by chapter. Here it is as text.</p>
    <div class="links"><a class="btn" href="mailto:${PERSON.email}">${PERSON.email}</a><a class="btn ghost" href="${PERSON.linkedin}" target="_blank" rel="noopener">LinkedIn</a></div></div></section>`;
  CHAPTERS.forEach((ch, n) => {
    const place = PLACES.find(p => p.id === ch.id); if (!place) return;
    const label = ch.film === false ? 'Also' : `Chapter ${String(n + 1).padStart(2, '0')}`;
    h += `<section class="chapter" style="--c:${place.color}"><div class="pk">${label} · ${esc(ch.when)}</div><h2 class="chtitle">${esc(ch.title)}</h2><p class="story">${ch.lines.map(esc).join(' ')}</p>`;
    if (ch.id === 'team') { h += `<div class="panel-like">${spotHTML(place, place.spots[0], { inList: true })}</div></section>`; return; }
    // the details (numbers, roles, skills) fold away under the story
    const spots = place.spots.filter(sp => !sp.contact);
    if (spots.length) h += `<details class="more"><summary>The details</summary>${spots.map(sp => `<div class="panel-like">${spotHTML(place, sp, { inList: true })}</div>`).join('')}</details>`;
    h += '</section>';
  });
  return h;
}
