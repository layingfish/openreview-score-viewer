// content.js — OpenReview Score Viewer

console.log('[OpenReview Score Viewer] script loaded:', location.href);

const API2 = 'https://api2.openreview.net';
const API1 = 'https://api.openreview.net';

// ── Auth token ────────────────────────────────────────────────────────────────
// OpenReview stores the user JWT in localStorage. We need it to access
// restricted notes (e.g. reviews during active rebuttal / review phase).

function getAuthToken() {
  try {
    // OpenReview v2 stores { id, token, ... } in localStorage under 'user'
    for (const key of ['user', 'openreview.user', 'openreview_user']) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const obj = JSON.parse(raw);
      if (obj?.token) {
        console.log('[OpenReview Score Viewer] auth token found in localStorage:', key);
        return obj.token;
      }
    }
  } catch (e) {
    console.log('[OpenReview Score Viewer] localStorage read error:', e);
  }
  return null;
}

function buildFetchOpts() {
  const headers = { 'Content-Type': 'application/json; charset=utf-8' };
  const token = getAuthToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return { method: 'GET', headers, credentials: 'include' };
}

// ── Entry point ───────────────────────────────────────────────────────────────

async function main() {
  const match = location.href.match(/\/forum\?id=(.[^&^#]*)/);
  if (!match) return;
  const id = match[1];
  console.log('[OpenReview Score Viewer] running for forum:', id);

  try {
    const { reviews, decision } = await fetchReviews(id);
    console.log('[OpenReview Score Viewer] reviews found:', reviews.length);

    if (document.getElementById('orv-meta-item')) return; // already injected
    if (reviews.length === 0) {
      console.log('[OpenReview Score Viewer] no reviews returned — check auth or venue');
      return;
    }

    await injectIntoMeta(reviews, decision);
  } catch (err) {
    console.error('[OpenReview Score Viewer] error:', err);
  }
}

// ── API ───────────────────────────────────────────────────────────────────────

async function fetchReviews(id) {
  let reviews = [], decision = [];

  // ── api2 (venues from ~2023 onward) ─────────────────────────────────────
  const opts = buildFetchOpts();
  const res2 = await fetch(`${API2}/notes?forum=${id}`, opts);
  console.log('[OpenReview Score Viewer] api2 status:', res2.status);
  const data2 = await res2.json();
  const notes2 = data2?.notes ?? [];
  console.log('[OpenReview Score Viewer] api2 total notes:', notes2.length);

  if (notes2.length > 0) {
    const inv = n => (n.invitations?.[0] ?? '').toLowerCase();

    // Pass 1: official_review
    reviews = notes2.filter(n =>
      n.replyto === id && inv(n).includes('official_review')
    );
    console.log('[OpenReview Score Viewer] api2 pass1 (official_review):', reviews.length);

    // Pass 2: any 'review' that isn't meta / AC
    if (reviews.length === 0) {
      reviews = notes2.filter(n =>
        n.replyto === id &&
        inv(n).includes('review') &&
        !/meta.?review|area.?chair|\bac\b|metareview/i.test(inv(n))
      );
      console.log('[OpenReview Score Viewer] api2 pass2 (review):', reviews.length);
    }

    // Pass 3: any direct reply with a numeric field
    if (reviews.length === 0) {
      reviews = notes2.filter(n =>
        n.replyto === id &&
        n.content &&
        Object.values(n.content).some(v => extractNumber(v) !== null)
      );
      console.log('[OpenReview Score Viewer] api2 pass3 (numeric):', reviews.length);
    }

    decision = notes2.filter(n =>
      n.replyto === id &&
      inv(n).includes('decision') &&
      n.content?.decision
    );
  }

  // ── api1 fallback (older venues) ─────────────────────────────────────────
  if (reviews.length === 0) {
    console.log('[OpenReview Score Viewer] trying api1…');
    const res1 = await fetch(`${API1}/notes?forum=${id}`, opts);
    const data1 = await res1.json();
    const notes1 = data1?.notes ?? [];
    console.log('[OpenReview Score Viewer] api1 total notes:', notes1.length);

    const inv1 = n => (n.invitation ?? '').toLowerCase();
    reviews = notes1.filter(n =>
      n.replyto === id && inv1(n).includes('official_review')
    );
    if (reviews.length === 0) {
      reviews = notes1.filter(n =>
        n.replyto === id &&
        inv1(n).includes('review') &&
        !/meta.?review|area.?chair|\bac\b/i.test(inv1(n))
      );
    }
    decision = notes1.filter(n =>
      n.replyto === id && inv1(n).includes('decision') && n.content?.decision
    );
  }

  reviews = reviews.sort((a, b) => b.number - a.number);
  return { reviews, decision };
}

// ── Score parsing ─────────────────────────────────────────────────────────────

// Words that suggest a field is the PRIMARY quality score
const SCORE_NAME_RE   = /rating|assessment|recommendation|overall|score/i;
// Words that disqualify a field from being the primary score
const SKIP_NAME_RE    = /confidence|ethic|broader|author|identity|reproducib|presentation|clarity|substance/i;

function parseRating(content) {
  // Collect every field that holds a numeric value in a plausible score range.
  // We don't hardcode field names — we let the semantics of the name decide priority.
  const candidates = Object.entries(content)
    .map(([key, val]) => ({ key, n: extractNumber(val) }))
    .filter(({ key, n }) => n !== null && n >= 1 && n <= 10 && !SKIP_NAME_RE.test(key));

  if (candidates.length === 0) return null;

  // Prefer fields whose name suggests an overall / primary rating
  candidates.sort((a, b) => {
    const aMain = SCORE_NAME_RE.test(a.key) ? 0 : 1;
    const bMain = SCORE_NAME_RE.test(b.key) ? 0 : 1;
    return aMain - bMain;
  });

  return String(candidates[0].n);
}

function extractNumber(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'object' && raw !== null && raw.value !== undefined)
    return extractNumber(raw.value);
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'string') {
    const m = raw.match(/^(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : null;
  }
  return null;
}

function formatRaw(raw) {
  if (raw === null || raw === undefined) return null;
  const f = typeof raw === 'object' ? (raw.value ?? '') : String(raw);
  return (f.match(/^(.*?)[:\-]/) ?? [null, f.trim()])[1].trim() || null;
}

// ── DOM injection ─────────────────────────────────────────────────────────────

async function injectIntoMeta(reviews, decision) {
  // .forum-meta is server-rendered, but wait briefly in case of SSR timing
  let forumMeta = document.querySelector('.forum-meta');
  if (!forumMeta) {
    forumMeta = await waitForElement('.forum-meta', 5000);
    if (!forumMeta) {
      console.log('[OpenReview Score Viewer] .forum-meta not found in DOM');
      return;
    }
  }

  const rows = reviews.map((rev, i) => {
    const rating    = parseRating(rev.content || {});
    const numRating = rating !== null ? parseFloat(rating) : NaN;
    return { index: i + 1, id: rev.id, rating, numRating };
  }).filter(r => r.rating !== null);

  if (rows.length === 0) {
    console.log('[OpenReview Score Viewer] reviews found but no rating fields parsed');
    return;
  }

  const isNumeric = rows.every(r => !isNaN(r.numRating));

  const item = document.createElement('span');
  item.id = 'orv-meta-item';
  item.className = 'item';

  const icon = document.createElement('span');
  icon.className = 'glyphicon glyphicon-stats';
  icon.setAttribute('aria-hidden', 'true');
  item.appendChild(icon);
  item.appendChild(document.createTextNode('\u00a0'));

  rows.forEach((r, i) => {
    const chip = document.createElement('span');
    chip.className = 'orv-chip';
    chip.title = 'Jump to this review';
    chip.textContent = `R${r.index}:\u00a0${r.rating}`;
    chip.addEventListener('click', e => {
      e.stopImmediatePropagation();
      e.stopPropagation();
      scrollToNote(r.id, i);
    }, true);
    item.appendChild(chip);
    if (i < rows.length - 1) item.appendChild(document.createTextNode('\u00a0\u00b7\u00a0'));
  });

  if (isNumeric) {
    const avg = rows.reduce((s, r) => s + r.numRating, 0) / rows.length;
    item.appendChild(document.createTextNode(`\u00a0|\u00a0avg\u00a0${avg.toFixed(2)}`));
  }

  if (decision.length > 0) {
    const d    = decision[0].content.decision;
    const dVal = typeof d === 'object' ? (d.value ?? '') : (d ?? '');
    if (dVal) item.appendChild(document.createTextNode(`\u00a0|\u00a0${dVal}`));
  }

  forumMeta.appendChild(item);
  console.log('[OpenReview Score Viewer] injected', rows.length, 'scores');
}

// ── Scroll ────────────────────────────────────────────────────────────────────

function scrollToNote(noteId, fallbackIndex) {
  const find = () =>
    document.querySelector(`[data-id='${noteId}']`) ||
    document.getElementById(`note_${noteId}`);

  const el = find();
  if (el) { smoothScrollTo(el); return; }

  waitForElement(`[data-id='${noteId}'], #note_${noteId}`, 4000).then(el => {
    if (el) { smoothScrollTo(el); return; }
    const replies = document.getElementById('forum-replies');
    if (!replies) return;
    const candidates = replies.querySelectorAll('[data-id], [id^="note_"]');
    if (candidates[fallbackIndex]) smoothScrollTo(candidates[fallbackIndex]);
  });
}

function smoothScrollTo(el) {
  window.scroll({ top: getOffsetTop(el) - 75, behavior: 'smooth' });
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function waitForElement(selector, timeout) {
  return new Promise(resolve => {
    const el = document.querySelector(selector);
    if (el) { resolve(el); return; }
    const ob = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) { ob.disconnect(); resolve(el); }
    });
    ob.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { ob.disconnect(); resolve(null); }, timeout);
  });
}

function getOffsetTop(el) {
  let top = 0;
  while (el) { top += el.offsetTop; el = el.offsetParent; }
  return top;
}

function clearInjected() {
  document.getElementById('orv-meta-item')?.remove();
}

// ── SPA navigation detection ──────────────────────────────────────────────────
// We use setInterval instead of hooking history.pushState/replaceState,
// because overriding those during Next.js hydration causes React error #418.

let lastHref = location.href;

function checkUrlChange() {
  const href = location.href;
  if (href === lastHref) return;

  // Only react when the paper ID itself changes, not just the hash fragment
  const prevId = lastHref.match(/\/forum\?id=(.[^&^#]*)/)?.[1];
  const newId  = href.match(/\/forum\?id=(.[^&^#]*)/)?.[1];
  lastHref = href;

  if (newId !== prevId) {
    console.log('[OpenReview Score Viewer] paper changed:', prevId, '→', newId);
    clearInjected();
    if (newId) main();
  }
}

setInterval(checkUrlChange, 800);

// Also catch back/forward immediately via popstate
window.addEventListener('popstate', () => {
  setTimeout(checkUrlChange, 50);
});

// ── Initial run ───────────────────────────────────────────────────────────────

if (/\/forum\?id=/.test(location.href)) {
  main();
}
