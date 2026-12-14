/* Orblo sample. A static, scripted walk through the real product flow with sample data.
   No network requests, no storage beyond the theme choice, nothing is sent anywhere. */
(function () {
  'use strict';
  const D = window.OB;
  const PHRASES = (window.OB_PHRASES || []).map(function (p) {
    try { return Object.assign({}, p, { rx: new RegExp(p.re, 'i') }); } catch (e) { return null; }
  }).filter(Boolean);
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fast = /[?&]fast\b/.test(location.search);
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, fast ? 20 : reduced ? Math.min(ms, 150) : ms); }); };
  const WIDE = '(min-width: 1180px)';

  // ---------- state ----------
  function fresh() {
    return {
      onboarded: false,
      look: 'idle', lookStep: 0, found: [], decisions: {}, skipFor: null, open: { harbour: true }, ideas: {},
      people: 'none', wf: 0,
      lead: 'none', logStep: 0, enriched: 0, onePass: false, busy: false,
      tab: 'email', drafts: JSON.parse(JSON.stringify(D.DRAFTS)), copied: false, sent: false, menu: false, practiceOpen: false,
      practice: { mood: '', answer: '', noticed: null },
      nextConfirmed: false, dealStarted: false,
      deals: D.DEALS.map(function (d) { return Object.assign({}, d); }), won: false,
      openSteps: { research: false, brief: false },
      orbOpen: false, orb: { home: [], lead: [] }, orbThinking: false, folds: {}
    };
  }
  let S = fresh();

  // ---------- helpers ----------
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function today() { return S.sent ? D.REPLY_DAY : D.SAMPLE_DAY; }
  function ago(date) {
    const n = Math.round((Date.parse(today() + 'T12:00:00Z') - Date.parse(date + 'T12:00:00Z')) / 86400000);
    if (n <= 0) return 'today';
    if (n === 1) return 'yesterday';
    return n + ' days ago';
  }
  // Days read as the app writes them: 21 Oct.
  function niceDate(date) { return new Date(date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('Sept', 'Sep'); }
  function longDate(date) { return new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }); }
  function money(n) { return '$' + n.toLocaleString('en-US'); }
  function badge(tone, text, dot) { return '<span class="badge badge-' + tone + '">' + (dot === false ? '' : '<span class="badge-dot"></span>') + esc(text) + '</span>'; }
  function fitBadge(fit) {
    const m = { strong: ['good', 'Strong fit'], possible: ['possible', 'Possible fit'], weak: ['skip', 'Weak fit'] }[fit] || ['skip', 'Weak fit'];
    return badge(m[0], m[1]);
  }
  function cite(n) { return ' <a class="cite" href="#src-' + n + '" data-cite="' + n + '" aria-label="Source ' + n + '">[' + n + ']</a>'; }
  function src(url) { return '<span class="src">' + icon('page', 14) + esc(url) + '</span>'; }
  const ICON = {
    today: '<path d="M4 9.5h16M8 3v3M16 3v3"/><rect x="4" y="5" width="16" height="15" rx="3"/><circle cx="12" cy="14.5" r="1.6" fill="currentColor" stroke="none"/>',
    discover: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    leads: '<circle cx="9" cy="8.5" r="3.3"/><path d="M3 19.5c.6-3.3 3-5.2 6-5.2s5.4 1.9 6 5.2"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 6M17.6 14.6c1.8.6 3 2.3 3.4 4.9"/>',
    pipeline: '<rect x="3.5" y="4.5" width="4.5" height="15" rx="1.5"/><rect x="9.75" y="4.5" width="4.5" height="10" rx="1.5"/><rect x="16" y="4.5" width="4.5" height="6" rx="1.5"/>',
    week: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
    check: '<path d="M5 12.5l4.2 4L19 7"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    page: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.5 7l7.5 6 7.5-6"/>',
    phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4.5 5.5a2 2 0 0 1 2-2z"/>',
    reply: '<path d="M10 8L5 12.5 10 17"/><path d="M5.5 12.5H14a5 5 0 0 1 5 5v1"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    dot: '<circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>'
  };
  function icon(name, size) {
    return '<svg class="icon" viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + ICON[name] + '</svg>';
  }
  function rings(mode) {
    return '<svg class="rings rings-' + (mode || 'static') + '" width="22" height="16" viewBox="0 0 22 16" aria-hidden="true" focusable="false"><circle class="ring-a" cx="7.5" cy="8" r="5.6" fill="none" stroke-width="1.8"/><circle class="ring-b" cx="14.5" cy="8" r="5.6" fill="none" stroke-width="1.8"/></svg>';
  }

  // A toast can carry a link or an Undo, as the app's do. Those stay up longer so there is time to reach them.
  let toastTimer = 0;
  function toast(msg, acts) {
    const t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (acts || []).map(function (a) {
      return a.href ? '<a href="' + a.href + '">' + esc(a.label) + '</a>' : '<button type="button" data-act="' + a.act + '" data-id="' + esc(a.id || '') + '">' + esc(a.label) + '</button>';
    }).join('');
    t.classList.add('show'); t.classList.toggle('has-acts', !!(acts && acts.length));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, fast ? 800 : acts && acts.length ? 8000 : 4200);
  }
  function hideToast() { clearTimeout(toastTimer); $('#toast').classList.remove('show'); }

  // ---------- the guided path: seven steps ----------
  const STEPS = [
    { part: 'Onboarding', route: 'welcome', title: 'Tell Orb about your business', hint: 'Orb reads your site and marks what it found there, but picks nothing for you. Two answers are required. Then it builds your first companies.', done: function () { return S.onboarded; } },
    { part: 'Discover', route: 'discover', title: 'Find companies worth writing to', hint: 'Press Look now. Each company comes with dated, linked reasons and answers to your own questions. Keep Harbour Street Cafe.', done: function () { return S.decisions.harbour === 'keep'; } },
    { part: 'Research', route: 'accounts/harbour', title: 'Find the right person', hint: 'Press Find the right person. Each step of the lookup shows what ran and what it cost. Then save Maria as a lead.', done: function () { return S.lead !== 'none'; } },
    { part: 'Research', route: 'leads/maria', title: 'Research and write', hint: 'One press reads a few public pages, writes the brief only from them, then writes the note. Every line links back, and what it could not find, it says.', done: function () { return S.lead === 'drafted'; } },
    { part: 'The note', route: 'leads/maria', title: 'Check it, copy it, send it yourself', hint: 'Open From their side. Under More, try a meeting ask to see the checks catch it. Then copy the note and mark it as sent.', done: function () { return S.sent; } },
    { part: 'Customers', route: 'today', title: 'The reply lands on the record', hint: 'Maria wrote back. Orblo reads her reply and suggests a next step. Confirm it, then start a deal.', done: function () { return S.dealStarted; } },
    { part: 'Customers', route: 'pipeline', title: 'Close it', hint: 'Move Harbour Street Cafe to Won. A win teaches Discover which questions to ask first.', done: function () { return S.won; } }
  ];
  function currentStep() {
    for (let i = 0; i < STEPS.length; i++) if (!STEPS[i].done()) return i;
    return STEPS.length;
  }
  function ribbon(route) {
    const i = currentStep();
    const dots = STEPS.map(function (s, n) {
      const cls = n < i ? 'done' : n === i ? 'on' : '';
      return '<li class="' + cls + '"><span class="sr">' + esc(s.title) + (n < i ? ', done' : n === i ? ', current' : '') + '</span></li>';
    }).join('');
    const tag = '<span class="ribbon-tag">Sample</span><ol class="ribbon-dots" aria-label="Sample steps">' + dots + '</ol>';
    if (i >= STEPS.length) {
      return '<div class="ribbon-in">' + tag + '<p class="ribbon-text"><b>That is the whole loop.</b> Onboard, find, research, write, send it yourself, and track it to won. Click around, or start over.</p>' +
        '<button class="btn sm" type="button" data-act="reset">Start over</button></div>';
    }
    const s = STEPS[i];
    const here = route === s.route;
    return '<div class="ribbon-in">' + tag +
      '<p class="ribbon-text"><span class="ribbon-part">' + esc(s.part) + '</span><b>Step ' + (i + 1) + ' of ' + STEPS.length + ': ' + esc(s.title) + '.</b> ' + esc(s.hint) + '</p>' +
      (here ? '' : '<a class="btn primary sm" href="#/' + s.route + '">Go to step ' + (i + 1) + '</a>') +
      (i > 0 ? '<button class="btn quiet sm" type="button" data-act="reset">Start over</button>' : '') + '</div>';
  }

  // ---------- shell ----------
  const NAV = [
    { r: 'today', label: 'Today', icon: 'today' },
    { r: 'discover', label: 'Discover', icon: 'discover' },
    { r: 'leads', label: 'Leads', icon: 'leads' },
    { r: 'pipeline', label: 'Pipeline', icon: 'pipeline' },
    { r: 'week', label: 'This week', icon: 'week' },
    { r: 'settings', label: 'Settings', icon: 'settings', desk: true }
  ];
  function nav(route) {
    const base = route.split('/')[0];
    const map = { accounts: 'leads' };
    const on = map[base] || base;
    return NAV.map(function (n) {
      const hit = on === n.r;
      return '<a class="tab' + (hit ? ' on' : '') + (n.desk ? ' tab-desk' : '') + '" href="#/' + n.r + '"' + (hit ? ' aria-current="page"' : '') + '>' + icon(n.icon) + '<span>' + n.label + '</span></a>';
    }).join('');
  }
  // The same words as the app's status pill: Idle, Searching, Reading, Writing.
  function status() {
    if (S.look === 'running' || S.people === 'searching') return '<span class="pill busy">' + rings('drift') + 'Searching</span>';
    if (S.lead === 'enriching') return '<span class="pill busy">' + rings('spin') + 'Reading</span>';
    if (S.lead === 'briefing' || S.lead === 'drafting') return '<span class="pill busy">' + rings('spin') + 'Writing</span>';
    return '<span class="pill"><span class="pill-dot"></span>Idle</span>';
  }
  function head(title, sub, extra) {
    return '<header class="page-head"><div><h1>' + esc(title) + '</h1>' + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div>' + (extra || '') + '</header>';
  }
  function crumbs(href, label, here) { return '<nav class="crumbs" aria-label="Breadcrumb"><a href="' + href + '">' + esc(label) + '</a><span aria-hidden="true">/</span><span>' + esc(here) + '</span></nav>'; }
  function coach(text, guide) {
    return '<aside class="coach"><p><span class="coach-tag">Coach</span>' + esc(text) + '</p>' + (guide ? '<a href="#/guides/' + guide.slug + '">' + esc(guide.title) + '</a>' : '') + '</aside>';
  }
  function guide(slug) { return D.GUIDES.filter(function (g) { return g.slug === slug; })[0]; }
  // A part of a page that opens and closes, as the app's Open and Hide sections do.
  function isOpen(id, dflt) { return Object.prototype.hasOwnProperty.call(S.folds, id) ? S.folds[id] : dflt; }
  function fold(id, title, summary, body, open) {
    const key = 'fold-' + id;
    const shown = id === 'research' || id === 'brief' ? open : isOpen(key, open);
    return '<details class="card fold" id="' + key + '"' + (shown ? ' open' : '') + '><summary><span class="fold-title"><span class="h3">' + esc(title) + '</span><span class="muted sm">' + esc(summary) + '</span></span></summary><div class="fold-body">' + body + '</div></details>';
  }

  // ---------- Today ----------
  function nextUp() {
    if (S.decisions.harbour !== 'keep' || S.lead === 'drafted' || S.sent) return '';
    const lead = S.lead === 'briefed';
    const title = lead ? 'Maria Lopez' : 'Harbour Street Cafe';
    const why = lead ? 'A brief is saved, and the note is not written yet.' : 'You kept this company on ' + niceDate(D.SAMPLE_DAY) + ', and the note is not written yet.';
    const href = S.lead === 'none' ? '#/accounts/harbour' : '#/leads/maria';
    return '<section class="card next-up" aria-labelledby="next-h"><div class="card-top"><p class="eyebrow">Next up</p>' + badge('neutral', 'Note') + '</div>' +
      '<h2 class="h2" id="next-h">' + esc(title) + '</h2><p class="muted">' + esc(why) + '</p>' +
      '<div class="card-actions"><a class="btn primary" href="' + href + '">Write the note</a><button class="btn quiet" type="button" data-act="not-now">Not now ' + icon('chevron', 16) + '</button></div></section>';
  }
  function viewToday() {
    const greet = head('Good morning', longDate(today()));
    if (!S.onboarded) {
      return greet + '<section class="card hero-card"><h2 class="h2">Start here</h2><p class="muted">Tell me what you sell and who buys it. I\'ll find your first companies, with the reason for each.</p><div class="card-actions"><a class="btn primary" href="#/welcome">Get your first companies</a></div></section>';
    }
    let top = '';
    if (S.sent && !S.dealStarted) {
      const r = D.REPLY;
      top = '<p class="due-bar"><b>1 reply is waiting</b> from Maria Lopez.</p>' +
        '<section class="card hero-card reveal" aria-labelledby="reply-h"><div class="card-top"><h2 class="h2" id="reply-h">Maria Lopez wrote back</h2>' + badge('good', 'Read: ' + r.read) + '</div>' +
        '<div class="reply"><p class="reply-from">' + icon('reply', 16) + '<span><b>' + esc(r.from) + '</b>, ' + esc(r.company) + '</span><span class="faint sm">A day after you sent it</span></p><blockquote>' + esc(r.body) + '</blockquote></div>' +
        '<p class="muted sm"><b>Orblo\'s read:</b> ' + esc(r.note) + '</p>' +
        '<div class="next-step"><p class="label">Next step</p><p class="next-text">' + esc(r.next) + ', by ' + niceDate(r.nextDue) + '</p>' +
        '<p class="faint sm">' + (S.nextConfirmed ? 'Confirmed by you. It is on Maria\'s record.' : 'Suggested from her reply. You can change it.') + '</p>' +
        (S.nextConfirmed ? '' : '<div class="row-actions"><button class="btn sm" type="button" data-act="confirm-next">Confirm next step</button><button class="btn quiet sm" type="button" data-act="change-next">Change it</button></div>') + '</div>' +
        '<div class="card-actions"><button class="btn primary" type="button" data-act="deal">Start a deal</button><a class="btn" href="#/accounts/harbour">Open the record</a></div></section>' +
        coach('A reply of any kind is good news: they read it. Answer what they asked before you ask anything of your own, and keep it as short as theirs.', guide('first-line'));
    } else if (S.dealStarted) {
      top = '<section class="card hero-card"><h2 class="h2">You are caught up</h2><p class="muted">Harbour Street Cafe is on your pipeline. The first week check is on the 26th.</p><div class="card-actions"><a class="btn primary" href="#/pipeline">Open pipeline</a></div></section>';
    }
    const left = S.look === 'done' ? D.FOUND.filter(function (f) { return f.fit && !S.decisions[f.id]; }).length : D.FOUND.filter(function (f) { return f.fit; }).length;
    const accounts = '<section class="card row-card"><p><b>' + left + ' new ' + (left === 1 ? 'account' : 'accounts') + '</b> <span class="muted">' +
      (left ? 'Each with a dated reason. Keep the ones worth a note.' : 'You have decided on every new account from today\'s look.') + '</span></p><a class="link-a" href="#/discover">Open Discover</a></section>';
    const tasks = '<h2 class="section-title">Also today</h2><div class="cgrid">' + D.TASKS.map(function (x) {
      return '<section class="card task"><div class="card-top"><h3 class="h3">' + esc(x.t) + '</h3>' + badge('neutral', x.b, false) + '</div><p class="muted sm">' + esc(x.d) + '</p></section>';
    }).join('') + '</div>';
    return greet + top + nextUp() + accounts + tasks + '<p class="note"><a href="#/guides">Short guides for each step</a></p>';
  }

  // ---------- Discover ----------
  function signalLine(s, n) {
    return '<li><span class="kind">' + esc(s.kind) + '</span><span class="sig-text">' + esc(s.text) + (n ? ' <span class="cite">[' + n + ']</span>' : '') + '</span><span class="age">' + ago(s.date) + '</span></li>';
  }
  function candidateCard(c, i) {
    const open = !!S.open[c.id];
    let actions;
    if (S.skipFor === c.id) {
      actions = '<div class="skip-why"><p class="sm">What was off? This helps us look better tomorrow.</p><div class="chips">' + D.SKIP_REASONS.map(function (r) {
        return '<button type="button" class="chip-btn" data-act="skip-why" data-id="' + c.id + '">' + esc(r) + '</button>';
      }).join('') + '<button class="btn quiet" type="button" data-act="skip-cancel">Never mind</button></div></div>';
    } else {
      actions = '<div class="cand-actions"><button class="btn tonal" type="button" data-act="keep" data-id="' + c.id + '">Keep</button>' +
        '<button class="btn quiet" type="button" data-act="skip" data-id="' + c.id + '">Skip</button>' +
        '<button class="btn quiet more" type="button" data-act="more" data-id="' + c.id + '" aria-expanded="' + open + '">' + (open ? 'Show less' : 'Show more') + ' ' + icon('chevron', 16) + '</button></div>';
    }
    const qs = '<ul class="answers" aria-label="Your questions">' + D.QUESTIONS.map(function (q, n) {
      const yes = c.answers[n];
      return '<li class="' + (yes ? 'yes' : 'no') + '"><span class="answer-mark">' + (yes ? 'Yes' : 'Not seen') + '</span>' + esc(q.q) + '</li>';
    }).join('') + '</ul>';
    const more = open && S.skipFor !== c.id ? '<div class="cand-more">' +
      '<div class="why-now"><p class="label">Why now</p><p>' + esc(c.whyNow) + '</p><p class="faint sm">Built only from the dated reasons below.</p></div>' +
      '<div><p class="label">Your questions</p>' + qs + '</div>' +
      '<div class="wide"><p class="label">Every reason, with its source</p><ol class="sig-full">' + c.signals.map(function (s, n) {
        return '<li><p><span class="kind">' + esc(s.kind) + '</span> ' + esc(s.text) + ' <span class="cite">[' + (n + 1) + ']</span></p><blockquote>"' + esc(s.quote) + '"</blockquote><p class="faint sm">' + src(s.src) + ' · ' + niceDate(s.date) + ', ' + ago(s.date) + '</p></li>';
      }).join('') + '</ol></div></div>' : '';
    return '<article class="card cand reveal" style="--i:' + i + '" aria-labelledby="cand-' + c.id + '"><div class="cand-head"><span class="mono-mark fit-' + c.fit + '" aria-hidden="true">' + esc(c.name.charAt(0)) + '</span>' +
      '<div class="cand-title"><h3 id="cand-' + c.id + '">' + esc(c.name) + '</h3><p class="muted sm">' + esc(c.summary) + ' <span class="faint">' + esc(c.place) + '</span></p></div>' + fitBadge(c.fit) + '</div>' +
      '<p class="faint sm">' + c.signals.length + (c.signals.length === 1 ? ' reason' : ' reasons') + ', newest ' + ago(c.signals.map(function (s) { return s.date; }).sort().pop()) + '</p>' +
      '<ul class="reasons">' + c.signals.map(function (s, n) { return signalLine(s, n + 1); }).join('') + '</ul>' + more + actions + '</article>';
  }
  function finished() {
    const kept = D.FOUND.filter(function (f) { return S.decisions[f.id] === 'keep'; });
    const first = kept[0];
    return '<section class="card done-card reveal">' + rings('meet') + '<h2 class="h2">That is everything for today</h2>' +
      '<p class="muted">' + (first ? esc(first.name) + (kept.length > 1 ? ' and ' + (kept.length - 1) + ' more are' : ' is') + ' waiting for a note. We will look again tomorrow.' : 'Nothing kept today. We will look again tomorrow.') + '</p>' +
      '<div class="card-actions">' + (first ? (first.id === 'harbour' ? '<a class="btn primary" href="#/accounts/harbour">Start with ' + esc(first.name) + '</a>' : '<button class="btn primary" type="button" data-act="sample-only">Start with ' + esc(first.name) + '</button>') : '') +
      '<button class="btn quiet" type="button" data-act="change-who">Change who I am looking for</button></div></section>';
  }
  function ideasCard() {
    const shown = D.IDEAS.filter(function (x) { return S.ideas[x.id] !== 'gone'; });
    return '<section class="card ideas" aria-labelledby="ideas-h"><h2 class="h2" id="ideas-h">Ideas for finding buyers</h2>' +
      '<p class="muted">Each idea comes from your own answers, and says which one. Nothing changes until you choose.</p>' +
      '<p class="faint sm">Use as my search changes your own search. Save this idea keeps it below as a second search and changes nothing now.</p>' +
      shown.map(function (x) {
        const saved = S.ideas[x.id] === 'saved';
        return '<article class="idea"><p class="faint sm">' + esc(x.kind) + '</p><h3 class="h3">' + esc(x.title) + '</h3><p>' + esc(x.why) + '</p><p class="faint sm">' + esc(x.ground) + '</p>' +
          (saved ? '<p class="sm">' + badge('good', 'Saved as a second search') + '</p>' : '<div class="row-actions"><button class="btn tonal sm" type="button" data-act="idea-save" data-id="' + x.id + '">Save this idea</button><button class="btn quiet sm" type="button" data-act="idea-use" data-id="' + x.id + '">Use as my search</button><button class="btn quiet sm" type="button" data-act="idea-gone" data-id="' + x.id + '">Not for me</button></div>') + '</article>';
      }).join('') +
      '<p class="faint sm">Orblo only suggests ideas it can trace to your answers.</p></section>';
  }
  function viewDiscover() {
    const byId = {};
    D.FOUND.forEach(function (f) { byId[f.id] = f; });
    const found = S.found.map(function (id) { return byId[id]; });
    const fits = found.filter(function (f) { return !f.left; });
    const open = fits.filter(function (f) { return !S.decisions[f.id]; });
    const left = found.filter(function (f) { return f.left; });
    const questions = '<section class="card ask"><div class="card-top"><h2 class="h3">Your questions</h2><span class="faint sm">Asked of every company</span></div>' +
      '<ol class="qlist">' + D.QUESTIONS.map(function (q) { return '<li><span>' + esc(q.q) + '</span><span class="faint sm">' + esc(q.from) + '</span></li>'; }).join('') + '</ol>' +
      '<p class="note">Who to look for: ' + (S.onboarded ? 'restaurants and cafes near Vancouver that are opening a new location, from your answers.' : 'the sample answers. <a href="#/welcome">Do the onboarding first</a> to see where they come from.') + '</p>' +
      (S.look === 'idle' ? '<div class="card-actions"><button class="btn primary" type="button" data-act="look">Look now</button><button class="btn quiet" type="button" data-act="add-q">Add a question</button><span class="note">Takes about a minute in the real app. Faster here.</span></div>' : '') + '</section>';
    let progress = '';
    if (S.look !== 'idle') {
      const steps = D.LOOK_STEPS.map(function (s, i) {
        const st = i < S.lookStep ? 'done' : (i === S.lookStep && S.look === 'running') ? 'now' : '';
        return '<li class="' + st + '">' + (st === 'done' ? icon('check', 16) : st === 'now' ? rings('spin') : '<span class="dot"></span>') + '<span>' + esc(s) + '</span></li>';
      }).join('');
      const so = found.map(function (f) {
        return '<li class="reveal">' + (f.left ? badge('skip', 'Left out') : fitBadge(f.fit)) + '<span class="fs-name">' + esc(f.name) + '</span>' + (f.left ? '<span class="faint sm">' + esc(f.left) + '</span>' : '') + '</li>';
      }).join('');
      progress = '<div class="split"><section class="card"><div class="card-top"><h2 class="h3">' + (S.look === 'running' ? 'Looking now' : 'Done looking') + '</h2>' + (S.look === 'running' ? rings('drift') : '') + '</div><ul class="read-list">' + steps + '</ul></section>' +
        '<section class="card" aria-live="polite"><div class="card-top"><h2 class="h3">Found so far</h2><span class="faint sm">' + found.length + ' checked</span></div>' + (so ? '<ul class="found-list">' + so + '</ul>' : '<p class="muted">Nothing yet. Each company shows up here as soon as it is found.</p>') + '</section></div>';
    }
    let results = '';
    if (open.length) {
      results = '<h2 class="section-title">' + open.length + ' new ' + (open.length === 1 ? 'account' : 'accounts') + ' for you</h2><p class="note">These are good reasons to reach out, not a promise they\'ll buy.</p><div class="cand-grid">' + open.map(candidateCard).join('') + '</div>' +
        (S.look === 'done' ? '<p class="note">Left out ' + left.length + ', each with a reason above. Orblo shows only what it can cite.</p>' : '');
    } else if (S.look === 'done') {
      results = finished();
    }
    return head('Discover', 'New accounts for you today, and why each one fits.') + questions + progress + results + (S.look === 'done' ? ideasCard() : '');
  }

  // ---------- Company page: why now, the right person, the record ----------
  function whyList(signals) {
    return '<ul class="why-list">' + signals.map(function (s, n) {
      return '<li><p>' + esc(s.text) + '</p><p class="why-meta"><span>' + niceDate(s.date) + '</span><span>' + esc(s.kind) + '</span>' + src(s.src) + '</p></li>';
    }).join('') + '</ul>';
  }
  function waterfall() {
    const rows = D.WATERFALL.slice(0, S.wf).map(function (w, i) {
      const res = w.results.map(function (r) {
        return '<li class="q-' + r.quality + '">' + (r.icon ? icon(r.icon, 14) : '<span class="wf-bullet" aria-hidden="true"></span>') + '<span>' + esc(r.value) + '</span></li>';
      }).join('');
      return '<li class="wf-step reveal ' + w.status + '" style="--i:' + i + '"><span class="wf-dot"></span>' +
        '<div class="wf-body"><p class="wf-head"><b>' + esc(w.step) + '</b></p><p class="faint sm">' + esc(w.source) + '</p>' + (res ? '<ul class="wf-results">' + res + '</ul>' : '') + '</div></li>';
    }).join('');
    const running = S.people === 'searching' && S.wf < D.WATERFALL.length;
    return '<ol class="wf">' + rows + (running ? '<li class="wf-step now"><span class="wf-dot">' + rings('spin') + '</span><div class="wf-body"><p class="muted sm">' + esc(D.WATERFALL[S.wf].step) + '</p></div></li>' : '') + '</ol>';
  }
  function peopleCard() {
    const E = D.ENRICH_SUMMARY;
    const tag = S.people === 'found' ? badge('good', 'Finished', false) : S.people === 'searching' ? '<span class="pill busy">' + rings('spin') + 'Looking up</span>' : badge('neutral', 'Ready', false);
    let body = '<div class="who-co"><b>Harbour Street Cafe</b><span class="muted sm">harbourstreetcafe.example</span>' + (S.people === 'found' ? '<span class="person-email">maria@harbourstreetcafe.example ' + badge('good', 'Deliverable', false) + '</span>' : '') + '</div>';
    if (S.people === 'none') {
      body += '<p class="sm">This looks up who works there. It may use up to ' + E.most + ' credits.</p><p class="muted sm">' + E.perDay + ' of ' + E.perDay + ' lookups left today.</p>' +
        '<p class="faint sm">Orblo reads their about and team pages for the people they name, with each title and the page it came from. Work emails are looked up only when you ask.</p>' +
        '<div class="card-actions"><button class="btn tonal" type="button" data-act="people">Find the right person</button></div>';
    } else {
      body += waterfall();
      if (S.people === 'found') {
        body += '<p class="sm">Used ' + E.credits + ' credits.</p><p class="muted sm">' + E.left + ' of ' + E.perDay + ' lookups left today. Work email only: no personal email, no personal phone.</p>' +
          '<ol class="people">' + D.PEOPLE.map(function (p) {
            const main = p.id === 'maria';
            const act = main ? (S.lead === 'none' ? '<button class="btn primary sm" type="button" data-act="add-lead">Save as lead</button>' : '<a class="btn sm" href="#/leads/maria">Open Maria Lopez</a>')
              : '<button class="btn sm" type="button" data-act="email-other">Get work email</button><span class="faint sm">Uses 1 credit if an email is found.</span>';
            return '<li class="person' + (main ? ' main' : '') + '"><div class="person-who"><b>' + esc(p.name) + '</b><span class="muted sm">' + esc(p.role) + '</span>' + (main ? '<span class="sm">maria@harbourstreetcafe.example</span>' : '') + '<span class="faint sm">' + esc(p.why) + '</span></div><div class="person-act">' + act + '</div></li>';
          }).join('') + '</ol>';
      }
    }
    return '<section class="card" id="people" aria-labelledby="people-h"><div class="card-top"><h2 class="h3" id="people-h">Who to talk to</h2>' + tag + '</div>' + body + '</section>';
  }
  function recordRows() {
    const rows = [];
    rows.push({ k: 'Contact', v: S.people === 'found' ? 'Maria Lopez, owner' : 'Not found yet', from: S.people === 'found' ? 'From Find the right person' : 'Find the right person fills this in' });
    rows.push({ k: 'You wrote', v: S.sent ? niceDate(D.SAMPLE_DAY) + ': Main Street opening' : 'Not yet', from: S.sent ? 'Sent by you from your own email' : 'Orblo moves this forward when you send' });
    rows.push({ k: 'Last heard', v: S.sent ? '"' + D.REPLY.body.split('. ')[1] + '."' : 'Nothing yet', from: S.sent ? 'From her reply, ' + niceDate(D.REPLY_DAY) : 'Silence is never counted as a reply' });
    rows.push({ k: 'Next step', v: S.sent ? D.REPLY.next : 'None yet', from: S.sent ? (S.nextConfirmed ? 'Confirmed by you' : 'Suggested from her reply. You can change it') : 'Read from replies when they come' });
    rows.push({ k: 'Deal', v: S.dealStarted ? money(D.NEW_DEAL.amount) + ' a year, ' + (S.won ? 'Won' : 'First talk') : 'No deal yet', from: S.dealStarted ? 'You set this' : 'Start one when they want to talk about buying' });
    return '<dl class="record">' + rows.map(function (r) { return '<div><dt>' + esc(r.k) + '</dt><dd><span class="rec-v">' + esc(r.v) + '</span><span class="rec-from">' + esc(r.from) + '</span></dd></div>'; }).join('') + '</dl>';
  }
  function timeline() {
    if (!S.sent) return '<p class="muted sm">No messages yet. Notes you send and replies you get land here on their own. No data entry.</p>';
    return '<ol class="timeline"><li class="me"><p class="tl-head">' + icon('mail', 16) + '<b>You</b><span class="faint sm">' + niceDate(D.SAMPLE_DAY) + ', from your own email</span></p><p class="tl-subj">Main Street opening</p><p class="sm muted">' + esc(S.drafts.email.body.split('\n\n')[1] || '') + '</p></li>' +
      '<li class="them"><p class="tl-head">' + icon('reply', 16) + '<b>Maria Lopez</b><span class="faint sm">' + niceDate(D.REPLY_DAY) + '</span></p><p class="sm">' + esc(D.REPLY.body) + '</p></li></ol>';
  }
  function viewAccount() {
    const c = D.FOUND[0];
    if (S.decisions.harbour !== 'keep') {
      return crumbs('#/leads', 'Companies', c.name) + head(c.name, c.place) +
        '<section class="card empty"><h2 class="h3">Not kept yet</h2><p class="muted">In this sample, Harbour Street Cafe comes from Discover. Keep it there and its page opens here.</p><div class="card-actions"><a class="btn primary" href="#/discover">Go to Discover</a></div></section>';
    }
    const statusText = S.won ? 'Customer' : S.dealStarted ? 'Deal open' : S.sent ? 'Contacted' : 'New';
    const found = S.people === 'found';
    let noteLine;
    if (S.sent) noteLine = '<p class="banner good">You sent this on ' + niceDate(D.SAMPLE_DAY) + '.</p><p class="sm"><a href="#/leads/maria">Open the note on Maria Lopez\'s page</a></p>';
    else if (S.lead === 'drafted') noteLine = '<p class="sm">The note is ready on Maria Lopez\'s page, for you to check, copy and send yourself.</p><div class="card-actions"><a class="btn primary" href="#/leads/maria">Open the note</a></div>';
    else if (S.lead !== 'none') noteLine = '<p class="sm">Orblo researches Maria first, then writes the note on her page, for you to edit and send yourself.</p><div class="card-actions"><a class="btn primary" href="#/leads/maria">Write the note</a></div>';
    else noteLine = '<p class="muted sm">There is no note yet. ' + (found ? 'Save Maria as a lead below, and Orblo researches her and writes it' : 'Find the right person below first. Orblo writes the note for them') + ', for you to edit and send yourself.</p>';
    const overview = '<section class="card note-card" aria-labelledby="why-h"><h2 class="h3" id="why-h">Why now</h2><p class="muted sm">This is what we found when you kept it.</p>' + whyList(c.signals) +
      '<div class="note-row"><p class="label">What we noticed</p><p>"' + esc(c.signals[0].quote) + '"</p></div>' +
      '<div class="note-row"><p class="label">What you offer that fits</p><p>' + esc(D.ME.offer) + '</p></div><hr>' +
      '<h2 class="h3">The note</h2>' +
      '<div class="note-row"><p class="label">Who to write to</p><p>' + (found ? 'Maria Lopez, owner. Their about page names her, and the contact lookup agrees.' : 'We did not find a name yet. Find the right person below, or ask for the owner.') + '</p></div>' +
      '<div class="note-row"><p class="label">How to reach them</p><p>' + (found ? 'Work email, deliverable: maria@harbourstreetcafe.example' : 'Call 604 555 0143, the number on their contact page, and ask for the owner. A published business line is more certain than a guessed email.') + '</p></div>' +
      noteLine + '</section>';
    const leads = '<section class="card"><h2 class="h3">Leads at this company</h2>' + (S.lead === 'none' ? '<p class="muted sm">No leads are linked here yet.</p>' : '<p><a href="#/leads/maria"><b>Maria Lopez</b></a> <span class="muted sm">Owner</span></p>') + '</section>';
    const activity = fold('activity', 'Activity', 'Deals, tasks, history, and public signals.', '<div class="two-up"><div><h3 class="label">The record</h3>' + recordRows() + '</div><div><h3 class="label">What was sent and received</h3>' + timeline() + '</div></div>' +
      '<p class="muted sm">' + (S.dealStarted ? 'Deal on your pipeline: ' + money(D.NEW_DEAL.amount) + ' a year. <a href="#/pipeline">Open pipeline</a>' : 'When they want to talk about buying, start a deal. It goes on your pipeline.') + '</p>' + (S.sent && !S.dealStarted ? '<div class="row-actions"><button class="btn sm" type="button" data-act="deal">Start a deal</button></div>' : ''), S.sent);
    const details = fold('details', 'Details', 'Domain, website, industry, size and notes.', '<dl class="facts"><dt>Domain</dt><dd>harbourstreetcafe.example</dd><dt>Industry</dt><dd>Restaurants and cafes</dd><dt>Size</dt><dd>Not saved yet</dd><dt>Phone</dt><dd>604 555 0143, from their contact page</dd></dl>', false);
    return crumbs('#/leads', 'Companies', c.name) + head(c.name, 'harbourstreetcafe.example · ' + statusText) +
      '<div class="one-col"><h2 class="section-title">Overview</h2>' + overview + '<h2 class="section-title">People</h2>' + peopleCard() + leads + activity + details + '</div>';
  }

  // ---------- Lead page: research, brief, the note ----------
  function sourceList() {
    return '<ol class="source-list">' + D.SOURCES.slice(0, Math.max(S.enriched, 0)).map(function (s) {
      return '<li id="src-' + s.n + '" class="reveal" tabindex="-1"><span class="src-n">' + s.n + '</span><div><p class="src-title">' + esc(s.title) + '</p><p class="faint sm">' + src(s.url) + ' · ' + niceDate(s.date) + ', ' + ago(s.date) + '</p><p class="sm">' + esc(s.excerpt) + '</p></div></li>';
    }).join('') + '</ol>';
  }
  function researchLog() {
    return '<ul class="read-list log" role="log" aria-live="polite">' + D.RESEARCH_LOG.slice(0, S.logStep).map(function (l, i) {
      const done = i < S.logStep - 1 || S.lead !== 'enriching';
      return '<li class="' + (done ? 'done' : 'now') + '">' + (done ? icon('check', 16) : rings('spin')) + '<span>' + esc(l) + '</span></li>';
    }).join('') + '</ul>';
  }
  const ORDER = ['none', 'added', 'enriching', 'enriched', 'briefing', 'briefed', 'drafting', 'drafted'];
  function stepState(name) {
    const at = ORDER.indexOf(S.lead);
    if (name === 'add') return at >= 1 ? 'done' : 'todo';
    if (name === 'research') return at >= 3 ? 'done' : at === 2 ? 'now' : 'todo';
    if (name === 'brief') return at >= 5 ? 'done' : at === 4 ? 'now' : 'todo';
    return at >= 7 ? 'done' : at === 6 ? 'now' : 'todo';
  }

  // The note checks. Phrases and an I heavy note are advice. A meeting ask, a dash or a placeholder must be fixed
  // before Copy note works, as in the real app.
  function phraseHits(text) {
    const hits = [];
    PHRASES.forEach(function (p) { const m = p.rx.exec(text); if (m) hits.push({ found: m[0], alt: p.alt, cat: p.cat }); });
    return hits;
  }
  function words(t) { return (t.trim().match(/\S+/g) || []).length; }
  function lint(d, kind) {
    const text = (d.subject ? d.subject + '\n' : '') + d.body;
    const flags = [];
    phraseHits(text).forEach(function (h) { flags.push({ kind: 'phrase', hard: false, text: '"' + h.found + '" is a worn phrase. Try: ' + h.alt + '.' }); });
    if (/[\u2013\u2014]/.test(text)) flags.push({ kind: 'dash', hard: true, text: 'Take out the long dash. Use a full stop or a comma.' });
    if (/\[[^\]]*\]|\{\{/.test(text)) flags.push({ kind: 'placeholder', hard: true, text: 'Fill in the blank in brackets, or take it out.' });
    if (/\b(call|meeting|zoom|demo|calendar|hop on|jump on|catch up|sync)\b/i.test(d.body)) flags.push({ kind: 'meeting', hard: true, text: 'A first note asks one small question, not for a meeting. Leave the call for later.' });
    const n = words(d.body);
    if ((kind === 'email' && n > 120) || (kind === 'dm' && n > 60)) flags.push({ kind: 'length', hard: false, text: n + ' words. Cut it until it fits on one phone screen.' });
    if (d.subject && words(d.subject) > 6) flags.push({ kind: 'subject', hard: false, text: 'Keep the subject to a few words.' });
    const me = (d.body.match(/\b(I|I'm|I've|we|our|my|us)\b/g) || []).length;
    if (me > 8) flags.push({ kind: 'iwe', hard: false, text: 'Most of it is about you. Say more about what you noticed.' });
    const cited = d.body.toLowerCase().indexOf(d.fact.toLowerCase()) >= 0;
    if (!cited) flags.push({ kind: 'template', hard: false, text: 'The fact about them is gone. Put back one thing only true of them.' });
    return { flags: flags, cited: cited };
  }
  const BUYER = [
    { id: 'specific', q: 'Does it mention something only true of them?', kinds: ['template', 'placeholder'], good: 'It quotes a fact from their own pages or news.', fix: 'Add one thing from their own site or news that would not fit anyone else.' },
    { id: 'reason', q: 'Is there a reason to write now?', kinds: ['template'], good: 'It opens with what happened on their side.', fix: 'Open with what changed for them lately, with its date.' },
    { id: 'ask', q: 'Is the ask small and easy to answer?', kinds: ['meeting'], good: 'It asks one small question and no meeting.', fix: 'Ask one question they can answer in a line. Leave the meeting for later.' },
    { id: 'about_them', q: 'Is it about them, not about you?', kinds: ['iwe'], good: 'Most of it is about their business.', fix: 'Say less about what you do and more about what you noticed.' },
    { id: 'short', q: 'Is it short enough to read on a phone?', kinds: ['length', 'subject'], good: 'It fits on one phone screen.', fix: 'Cut it down until it fits on one phone screen.' },
    { id: 'plain', q: 'Does it sound like a person wrote it?', kinds: ['phrase', 'dash'], good: 'No worn out sales phrases.', fix: 'Swap the worn out phrase for how you would say it out loud.' }
  ];
  function checksHtml() {
    const d = S.drafts[S.tab];
    const r = lint(d, S.tab);
    const hard = r.flags.filter(function (f) { return f.hard; });
    const soft = r.flags.filter(function (f) { return !f.hard; });
    const answers = BUYER.map(function (b) { return { b: b, pass: !r.flags.some(function (f) { return b.kinds.indexOf(f.kind) >= 0; }) }; });
    const misses = answers.filter(function (a) { return !a.pass; }).length;
    const list = function (items, tag, cls) { return '<ul class="flags">' + items.map(function (f) { return '<li class="' + cls + '"><span class="flag-tag">' + tag + '</span>' + esc(f.text) + '</li>'; }).join('') + '</ul>'; };
    const flagList = r.flags.length ? (hard.length ? '<p class="flag-head">Fix before you copy</p>' + list(hard, 'Fix', 'hard') : '') + (soft.length ? '<p class="flag-head">Check these</p>' + list(soft, 'Check', 'soft') : '') : '<p class="check ok">' + icon('check', 16) + 'Checks passed.</p>';
    const buyer = '<details class="buyer-check" id="buyer-check"' + (isOpen('buyer-check', false) ? ' open' : '') + '><summary>From their side: ' + (misses ? misses + ' ' + (misses === 1 ? 'thing' : 'things') + ' to look at.' : 'reads well.') + '</summary><ul>' + answers.map(function (a) {
      return '<li class="' + (a.pass ? 'is-pass' : 'is-miss') + '"><span class="buyer-mark">' + (a.pass ? 'Yes' : 'Not yet') + '</span><span><b>' + esc(a.b.q) + '</b> ' + esc(a.pass ? a.b.good : a.b.fix) + '</span></li>';
    }).join('') + '</ul></details>';
    return { html: flagList + buyer, blocked: hard.length > 0, cited: r.cited };
  }
  function practiceHtml() {
    const P = S.practice;
    const mood = D.PRACTICE.filter(function (m) { return m.id === P.mood; })[0];
    const moods = '<div class="chips" role="group" aria-label="What should they say?">' + D.PRACTICE.map(function (m) {
      return '<button type="button" class="chip-btn" data-act="mood" data-mood="' + m.id + '" aria-pressed="' + (m.id === P.mood) + '">' + esc(m.label) + '</button>';
    }).join('') + '</div>';
    let body = '';
    if (mood) {
      body = '<div class="practice-reply"><p class="label">Maria, in practice</p><blockquote>' + esc(mood.reply) + '</blockquote></div>' +
        '<label class="field"><span class="label">Your second note</span><textarea id="practice-answer" rows="4">' + esc(P.answer) + '</textarea></label>' +
        '<div class="row-actions"><button class="btn sm" type="button" data-act="practice-check">Look at my answer</button></div>' +
        (P.noticed ? '<div class="noticed"><p class="label">What Orblo noticed</p><ul>' + P.noticed.map(function (n) { return '<li class="' + (n.ok ? 'is-pass' : 'is-miss') + '"><span class="buyer-mark">' + (n.ok ? 'Good' : 'Try') + '</span>' + esc(n.text) + '</li>'; }).join('') + '</ul></div>' : '');
    }
    return '<details class="practice" id="practice"' + (isOpen('practice', !!P.mood) ? ' open' : '') + '><summary>Practice a reply</summary><p class="faint sm">Practice only. Orblo plays the person you are writing to. Nothing here is saved, and nothing is sent to anyone.</p><p class="label">What should they say?</p>' + moods + body + '</details>';
  }
  function lookAtAnswer() {
    const P = S.practice;
    const mood = D.PRACTICE.filter(function (m) { return m.id === P.mood; })[0];
    const a = P.answer.trim();
    const out = [];
    if (!a) return [{ ok: false, text: 'Write a short answer first. A line or two is plenty.' }];
    const theirs = words(mood.reply);
    const mine = words(a);
    const answered = {
      interested: /\b(mon|tue|wed|thu|fri|sat|sun|week|\d{1,2}(st|nd|rd|th)?|check|visit|come by)\b/i,
      question: /\b(small|size|team|one machine|two|how it works|we would|it takes|hour)\b/i,
      price: /(\$\s?\d|\bfree\b|\bcost|\bprice|\bdollars?\b)/i,
      not_now: /\b(thanks|understood|of course|no problem|good luck)\b/i
    }[mood.id];
    out.push(answered.test(a) ? { ok: true, text: 'You answered what they asked before asking anything of your own.' } : { ok: false, text: mood.id === 'price' ? 'They asked about price. Give a number or a range first.' : mood.id === 'not_now' ? 'Thank them and leave the door open. No new ask.' : 'Answer their question first, in their words.' });
    out.push(mine <= theirs * 2 + 15 ? { ok: true, text: 'About as short as theirs.' } : { ok: false, text: 'Theirs was ' + theirs + ' words and yours is ' + mine + '. Cut it closer to theirs.' });
    const q = (a.match(/\?/g) || []).length;
    out.push(mood.id === 'not_now' ? (q === 0 ? { ok: true, text: 'No new question. Good for a not now.' } : { ok: false, text: 'They said not now. Leave the question out this time.' }) : (q <= 1 ? { ok: true, text: 'At most one question.' } : { ok: false, text: 'Ask one question, not ' + q + '.' }));
    const hits = phraseHits(a);
    out.push(hits.length ? { ok: false, text: '"' + hits[0].found + '" is a worn phrase. Try: ' + hits[0].alt + '.' } : { ok: true, text: 'Sounds like a person.' });
    return out;
  }
  function opensLine(cited) { return cited ? 'Opens with a cited fact' + cite(1) + ': "' + esc(D.SOURCES[0].excerpt.split('. ')[0]) + '."' : 'No cited fact left in this version.'; }
  function wordLine(d) { return words(d.body) + ' words. You copy it and send it yourself. Say who you are, and include a way to opt out.'; }
  function draftPanel() {
    const d = S.drafts[S.tab];
    const c = checksHtml();
    const menu = '<div class="menu"><button class="btn quiet" type="button" data-act="menu" aria-expanded="' + S.menu + '" aria-controls="note-menu">More ' + icon('chevron', 16) + '</button>' +
      '<ul class="menu-list" id="note-menu"' + (S.menu ? '' : ' hidden') + '>' +
      '<li><button type="button" data-act="redraft">Rewrite the note</button></li>' +
      '<li><button type="button" data-act="switch">' + esc(d.switchTo) + '</button></li>' +
      '<li><button type="button" data-act="practice-open">Practice a reply</button></li>' +
      '<li><button type="button" data-act="try-line">Add a meeting ask, to see the checks</button></li></ul></div>';
    const copy = '<button class="btn ' + (S.sent ? '' : 'primary') + '" type="button" data-act="copy" id="copy-btn"' + (c.blocked ? ' disabled aria-describedby="blocked-why"' : '') + '>' + icon('copy', 16) + (S.copied ? 'Copied.' : 'Copy note') + '</button>';
    return '<div class="draft">' +
      (S.sent ? '<p class="banner good">Marked as contacted on ' + niceDate(D.SAMPLE_DAY) + '.</p>' : '') +
      '<p class="faint sm">' + esc(d.label) + ', version 1, saved ' + niceDate(D.SAMPLE_DAY) + '</p>' +
      (S.tab === 'email' ? '<label class="field"><span class="field-label">Subject</span><input id="subj" class="input" value="' + esc(d.subject) + '" autocomplete="off"></label>' : '') +
      '<label class="field"><span class="field-label">Your note</span><textarea id="body" rows="' + (S.tab === 'email' ? 12 : 5) + '">' + esc(d.body) + '</textarea></label>' +
      '<p class="sm opens" id="opens">' + opensLine(c.cited) + '</p>' +
      '<div id="checks" class="checks">' + c.html + '</div>' + (S.practiceOpen ? practiceHtml() : '') +
      '<p class="faint sm" id="wc">' + wordLine(d) + '</p>' +
      '<div class="note-actions">' + copy + menu + '</div>' +
      '<p class="sm blocked-why" id="blocked-why"' + (c.blocked ? '' : ' hidden') + '>Copy note is off until the lines marked Fix are changed. Edit the note and it turns back on.</p>' +
      '<p class="note">Orblo never sends on its own, never in bulk, and never on a schedule. In the real app you can also connect your own email and send this from Orblo after you read it. You still press Send.</p>' +
      (S.sent ? '' : '<div class="sent-ask"><span>Did you send it?</span><button class="btn sm" type="button" data-act="sent">Mark as sent</button></div>') + '</div>';
  }
  function noteCard() {
    const c = D.FOUND[0];
    const more = D.BRIEF.whyNow.length + D.BRIEF.fit.reasons.length;
    let body;
    if (S.lead === 'drafted') body = draftPanel();
    else if (S.lead === 'drafting') body = '<p class="busy-line">' + rings('spin') + 'Writing the note from the brief</p>';
    else body = '<p class="muted sm">There is no note yet. Research comes first, then the brief. Orblo writes the note from those.</p>';
    return '<section class="card note-card" id="note" aria-labelledby="note-why"><h2 class="h3" id="note-why">Why now</h2><p class="muted sm">This is what we found when you kept this company.</p>' + whyList(c.signals) +
      (S.lead === 'drafted' || S.lead === 'briefed' ? '<p class="faint sm">' + more + ' more in the brief below.</p>' : '') + '<hr><h2 class="h3">The note</h2>' + body + '</section>';
  }
  function flowStrip() {
    const at = stepState;
    const marks = [['add', 'Add'], ['research', 'Research'], ['brief', 'Brief'], ['note', 'Note']].map(function (p, n) {
      const st = at(p[0]);
      return '<li class="' + st + '"' + (st === 'now' ? ' aria-current="step"' : '') + '><span class="sm-mark">' + (st === 'done' ? icon('check', 12) : n + 1) + '</span>' + p[1] + '</li>';
    }).join('');
    let hint = '', btn = '';
    if (S.busy) hint = 'Working. Each step shows here as it runs.';
    else if (S.lead === 'added') { hint = 'Research reads a few public pages about Maria and Harbour Street. Never a page behind a sign in.'; btn = '<button class="btn primary sm" type="button" data-act="research">Research</button>'; }
    else if (S.lead === 'enriched') { hint = 'A brief uses this lead, the saved sources, Your company, and the Voice profile.'; btn = '<button class="btn primary sm" type="button" data-act="brief">Generate brief</button>'; }
    else if (S.lead === 'briefed') { hint = 'The note is written from the brief, for you to edit and send yourself.'; btn = '<button class="btn primary sm" type="button" data-act="draft">Write the note</button>'; }
    else if (S.lead === 'drafted') hint = 'Caught up. Copy the note and send it yourself.';
    return '<nav class="lead-flow card" aria-label="Next steps"><ol>' + marks + '</ol><p class="sm muted">' + hint + '</p>' + btn + '</nav>';
  }
  function onePass() {
    const lines = [];
    if (S.onePass) {
      D.RESEARCH_LOG.slice(0, S.logStep).forEach(function (l) { lines.push(l); });
      if (ORDER.indexOf(S.lead) >= 4) lines.push('Writing the brief, only from the ' + D.SOURCES.length + ' saved pages');
      if (ORDER.indexOf(S.lead) >= 5) lines.push('Brief saved. Strong fit, every line cited or marked inferred');
      if (ORDER.indexOf(S.lead) >= 6) lines.push('Writing the note from the brief');
    }
    return '<section class="card one-pass" aria-labelledby="one-h"><h2 class="h3" id="one-h">One pass</h2>' +
      '<p class="sm muted">Research, then the brief, then a note you copy yourself. Orblo stops if the person is uncertain or the evidence is thin. Research uses your credits each time it runs.</p>' +
      '<div class="card-actions"><button class="btn tonal" type="button" data-act="one-pass"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? rings('spin') + 'Working' : 'Research and write') + '</button></div>' +
      '<div class="run-log" role="log" aria-live="polite">' + (lines.length ? lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') : '<p>Nothing has run yet.</p>') + '</div></section>';
  }
  function afterSend() {
    let body;
    if (!S.sent) body = '<p class="muted sm">Nothing yet. When they write back, save their reply here, plan the next step, or start a deal.</p>';
    else {
      body = '<div class="reply"><p class="reply-from">' + icon('reply', 16) + '<span><b>Maria Lopez</b> wrote back</span><span class="faint sm">' + niceDate(D.REPLY_DAY) + '</span></p><blockquote>' + esc(D.REPLY.body) + '</blockquote></div>' +
        '<p class="sm"><b>Next step:</b> ' + esc(D.REPLY.next) + (S.nextConfirmed ? '. Confirmed by you.' : '. Suggested from her reply.') + '</p>' +
        '<div class="row-actions">' + (S.dealStarted ? '<a class="btn sm" href="#/pipeline">Open pipeline</a>' : '<button class="btn primary sm" type="button" data-act="deal">Start a deal</button>') + '</div>';
    }
    return fold('after', 'After you send', 'Save their reply, plan the next step, or start a deal.', body, S.sent);
  }
  function briefSummary() {
    const st = stepState('brief');
    return st === 'done' ? 'Version 1. Strong fit, every line cited or marked inferred.' : st === 'now' ? 'Writing, only from the saved pages.' : 'Fit, why now, who they are, what might stop them, what is missing.';
  }
  function viewLead() {
    if (S.lead === 'none') {
      return crumbs('#/leads', 'Leads', 'Maria Lopez') + head('Maria Lopez', 'Owner at Harbour Street Cafe') +
        '<section class="card empty"><h2 class="h3">Not added yet</h2><p class="muted">In this sample, Maria comes from Find the right person on Harbour Street Cafe\'s page.</p><div class="card-actions"><a class="btn primary" href="#/accounts/harbour">Go to Harbour Street Cafe</a></div></section>';
    }
    const drafted = S.lead === 'drafted';
    const researchSum = S.enriched ? S.enriched + ' public pages saved, each with its date.' : 'Reads public pages: their site, the city record, job posts, news.';
    const research = fold('research', 'Research', researchSum, (S.logStep ? researchLog() : '') + (S.enriched ? sourceList() : '<p class="muted sm">Not researched yet.</p>'), S.openSteps.research);
    const brief = fold('brief', 'Brief', briefSummary(), stepState('brief') === 'done' ? briefBody() : stepState('brief') === 'now' ? '<p class="busy-line">' + rings('spin') + 'Writing only from the ' + D.SOURCES.length + ' saved pages</p>' : '<p class="muted sm">No brief yet.</p>', S.openSteps.brief);
    const main = flowStrip() + (drafted ? noteCard() + research + brief : onePass() + research + brief + noteCard()) + afterSend();
    const status = S.won ? 'Won' : S.dealStarted ? 'Deal open' : S.sent ? 'Contacted' : 'New';
    const side = '<aside class="side-col"><section class="card"><div class="card-top"><h2 class="h3">Outbound</h2>' + badge(S.sent ? 'good' : 'possible', status, false) + '</div>' +
      '<p class="muted sm">' + (S.sent ? 'You sent the note. Orblo moved her forward when you marked it.' : 'Not written to yet. Orblo moves this forward when you send, or when they reply.') + '</p>' +
      '<dl class="facts"><dt>Name</dt><dd>Maria Lopez</dd><dt>Role</dt><dd>Owner</dd><dt>Email</dt><dd>maria@harbourstreetcafe.example<span class="rec-from">Found by Orblo</span></dd>' +
      '<dt>Company</dt><dd><a href="#/accounts/harbour">Harbour Street Cafe</a></dd><dt>Company phone</dt><dd>604 555 0143<span class="rec-from">From their contact page</span></dd><dt>How they came in</dt><dd>Kept from Discover</dd></dl></section>' +
      '<section class="card"><h2 class="h3">Ask Orb</h2><p class="muted sm">Answers from this lead\'s brief and your company profile.</p><button class="btn sm" type="button" data-act="orb">Ask Orb</button></section></aside>';
    return crumbs('#/leads', 'Leads', 'Maria Lopez') + head('Maria Lopez', 'Owner at Harbour Street Cafe') +
      '<div class="two-col"><div class="main-col">' + main + '</div>' + side + '</div>';
  }
  function briefBody() {
    const b = D.BRIEF;
    const list = function (items) { return '<ul class="bl">' + items.map(function (x) { return '<li>' + esc(x.text) + (x.cite ? cite(x.cite) : '') + (x.kind ? ' ' + badge('neutral', x.kind, false) : '') + '</li>'; }).join('') + '</ul>'; };
    return '<div class="brief"><div class="brief-fit">' + fitBadge(b.fit.rating) + '<span class="muted sm">Three kinds of dated reason, all from public pages.</span></div>' +
      '<div class="bgrid"><div><h4>Why it fits</h4>' + list(b.fit.reasons) + '</div><div><h4>Why now</h4>' + list(b.whyNow) + '</div>' +
      '<div><h4>Who they are</h4>' + list(b.who) + '</div><div><h4>What might stop them</h4>' + list(b.objections) + '</div></div>' +
      '<div class="gaps"><h4>Still missing</h4><ul>' + b.gaps.map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul><p class="faint sm">Orblo does not guess these. They make good questions if she writes back.</p></div>' +
      '<div class="approach"><h4>Approach</h4><p><b>' + esc(b.approach.channel) + '</b>, ' + esc(b.approach.timing.toLowerCase()) + '. ' + esc(b.approach.note) + '</p></div>' +
      '<h4>Sources</h4>' + sourceList() + '</div>';
  }

  function viewLeads() {
    const rows = [];
    if (S.lead !== 'none') rows.push({ name: 'Maria Lopez', role: 'Owner', company: 'Harbour Street Cafe', status: S.dealStarted ? 'Deal open' : S.sent ? 'Replied' : S.lead === 'drafted' ? 'Note ready' : S.lead === 'briefed' ? 'Brief ready' : 'New', fit: 'strong', when: D.SAMPLE_DAY, link: true });
    D.LEADS.forEach(function (l) { rows.push(l); });
    const kept = D.FOUND.filter(function (c) { return S.decisions[c.id] === 'keep'; });
    const company = kept.length ? '<section class="card"><div class="card-top"><h2 class="h3">Companies you kept</h2></div>' + kept.map(function (c) {
      const name = c.id === 'harbour' ? '<a href="#/accounts/harbour"><b>' + esc(c.name) + '</b></a>' : '<b>' + esc(c.name) + '</b>';
      const leads = c.id === 'harbour' && S.lead !== 'none' ? '1 lead.' : 'No one saved as a lead yet.';
      return '<p>' + name + ' <span class="muted sm">Kept ' + niceDate(D.SAMPLE_DAY) + '. ' + leads + '</span></p>';
    }).join('') + '</section>' : '';
    return head('Leads', 'Everyone you are working, newest first.') +
      '<section class="card table-card"><table class="table"><thead><tr><th scope="col">Person</th><th scope="col">Company</th><th scope="col">Fit</th><th scope="col">Status</th><th scope="col">Added</th></tr></thead><tbody>' + rows.map(function (r) {
        const name = r.link ? '<a href="#/leads/maria">' + esc(r.name) + '</a>' : esc(r.name);
        return '<tr><td><b>' + name + '</b><span class="faint sm block">' + esc(r.role) + '</span></td><td>' + esc(r.company) + '</td><td>' + fitBadge(r.fit) + '</td><td>' + esc(r.status) + '</td><td class="faint">' + ago(r.when) + '</td></tr>';
      }).join('') + '</tbody></table></section>' + company +
      (S.lead === 'none' ? '<p class="note">Maria Lopez joins this list from <a href="#/accounts/harbour">Harbour Street Cafe</a>, once Orblo finds her.</p>' : '') +
      '<p class="note">Your list is yours. Export it as a file any time.</p>';
  }

  function viewPipeline() {
    const open = S.deals.filter(function (d) { return D.STAGES.filter(function (s) { return s.id === d.stage; })[0].kind === 'open'; });
    const total = open.reduce(function (a, d) { return a + d.amount; }, 0);
    const cols = D.STAGES.map(function (st) {
      const ds = S.deals.filter(function (d) { return d.stage === st.id; });
      const sum = ds.reduce(function (a, d) { return a + d.amount; }, 0);
      return '<section class="col col-' + st.kind + '" aria-label="' + esc(st.name) + '"><div class="col-head"><h2 class="h3">' + esc(st.name) + '</h2><span class="faint sm">' + ds.length + (sum ? ' · ' + money(sum) : '') + '</span></div>' + ds.map(function (d) {
        const opts = D.STAGES.map(function (o) { return '<option value="' + o.id + '"' + (o.id === d.stage ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('');
        return '<article class="deal' + (d.id === 'd-harbour' ? ' hl' : '') + '"><h3>' + esc(d.name) + '</h3><p class="muted sm">' + esc(d.contact) + '</p>' +
          '<p class="deal-meta"><b>' + money(d.amount) + '</b><span class="faint">a year</span><span class="faint">· ' + (d.days === 0 ? 'today' : d.days + 'd here') + '</span></p>' +
          (d.next ? '<p class="next sm">Next: ' + esc(d.next) + '</p>' : '') + (d.lost ? '<p class="faint sm">Lost: ' + esc(d.lost) + '</p>' : '') +
          '<label class="move"><span class="sr">Move ' + esc(d.name) + ' to</span><select data-act="move" data-id="' + d.id + '">' + opts + '</select></label></article>';
      }).join('') + (ds.length ? '' : '<p class="faint sm col-empty">Nothing here</p>') + '</section>';
    }).join('');
    const learn = S.won ? '<section class="card learn reveal">' + rings('meet') + '<div><h2 class="h3">Won. Discover learned from it.</h2><p class="muted">' + esc(D.WIN_LEARN) + '</p><a class="link-a" href="#/week">See which questions win</a></div></section>' : '';
    return head('Pipeline', 'Every deal you are working, from first talk to won.') + learn +
      '<p class="note">Open: <b>' + money(total) + '</b> a year across ' + open.length + ' deals. Cards move with a Move to menu, so it works with a keyboard and on a phone.</p><div class="board">' + cols + '</div>';
  }

  function viewWeek() {
    const w = D.WEEK;
    const max = Math.max.apply(null, w.questions.map(function (q) { return q.sent; }));
    const bars = w.questions.slice().sort(function (a, b) { return b.replies / b.sent - a.replies / a.sent; }).map(function (q, i) {
      return '<li><span class="bar-label">' + esc(q.q) + '</span><span class="bar-track" aria-hidden="true"><span class="bar sent" style="width:' + (q.sent / max * 100) + '%"></span><span class="bar got' + (i === 0 ? ' top' : '') + '" style="width:' + (q.replies / max * 100) + '%"></span></span><span class="bar-num">' + q.replies + ' of ' + q.sent + '</span></li>';
    }).join('');
    return head('This week', 'What you did, what came back, and what worked.') +
      '<div class="week-top"><section class="card lead-num"><p class="label">' + esc(w.lead.k) + '</p><p class="big">' + w.lead.v + '</p><p class="muted sm">' + esc(w.lead.change) + '</p></section>' +
      w.tiles.map(function (t) { return '<section class="card tile"><p class="label">' + esc(t.k) + '</p><p class="tile-v">' + esc(t.v) + '</p><p class="faint sm">' + esc(t.d) + '</p></section>'; }).join('') + '</div>' +
      '<section class="card"><div class="card-top"><h2 class="h3">Which of your questions win</h2><span class="faint sm">Replies from notes sent, this month</span></div><ul class="bars">' + bars + '</ul>' +
      '<p class="legend-row"><span class="key sent"></span>Notes sent<span class="key got"></span>Replies</p>' +
      '<p class="note">Small numbers. Orblo says so until a question has at least 5 notes behind it, and never counts silence as a reply.</p></section>';
  }

  function viewGuides(slug) {
    if (slug) {
      const g = guide(slug);
      if (!g) return viewGuides();
      return '<nav class="crumbs"><a href="#/guides">Guides</a><span>/</span><span>' + esc(g.title) + '</span></nav>' + head(g.title, g.lede) +
        '<section class="card read"><ol class="guide-steps">' + g.steps.map(function (s) { return '<li><h2 class="h3">' + esc(s[0]) + '</h2><p>' + esc(s[1]) + '</p></li>'; }).join('') + '</ol><p class="keep"><b>Keep in mind:</b> ' + esc(g.keep) + '</p></section>';
    }
    return head('Guides', 'Five short guides for people who have never sold. About a minute each.') +
      '<div class="cgrid">' + D.GUIDES.map(function (g) { return '<a class="card guide-card" href="#/guides/' + g.slug + '"><h2 class="h3">' + esc(g.title) + '</h2><p class="muted sm">' + esc(g.lede) + '</p></a>'; }).join('') +
      '<section class="card guide-card dim"><h2 class="h3">Handling "not now" and "how much?"</h2><p class="muted sm">In the real app.</p></section><section class="card guide-card dim"><h2 class="h3">When to let it go</h2><p class="muted sm">In the real app.</p></section></div>';
  }

  function viewSettings() {
    const rows = S.onboarded ? D.ONBOARD.learned.map(function (r) {
      return '<div class="lf-row"><p class="label">' + esc(r.k) + '</p><p class="lf-v">' + esc(r.v) + '</p><p class="lf-why">' + esc(r.from) + '</p></div>';
    }).join('') : '<p class="muted">Nothing yet. <a href="#/welcome">Do the onboarding</a> to fill this in.</p>';
    return '<nav class="subnav" aria-label="Settings"><a class="on" href="#/settings" aria-current="page">About you</a><span>Your materials</span><span>Email</span><span>Stages</span><span>Team</span><span>Billing</span><span>Security</span></nav>' +
      head('About you', 'What Orb learned during onboarding. Every line says where it came from, and you can change any of them.') +
      '<section class="card">' + rows + '</section>' +
      '<p class="note">Only what you told Orblo, or what your own site says. Nothing is filled in for you.</p>';
  }

  // ---------- Ask Orb ----------
  // A panel that stays open beside the page on a wide screen, and opens over it on a phone, as in the app.
  function orbScope() { return route().indexOf('leads/') === 0 ? 'lead' : 'home'; }
  // An answer about what to do first changes once the note is sent, so it never points at done work.
  function orbItem(scope, i) {
    const o = D.ORB[scope][i];
    const alt = S.sent ? (S.dealStarted ? o.later : o.replied) : null;
    return alt ? { q: o.q, a: alt.a, links: alt.links } : o;
  }
  function orbHtml() {
    const scope = orbScope();
    const list = D.ORB[scope];
    const asked = S.orb[scope];
    const turns = asked.map(function (i) {
      const o = orbItem(scope, i);
      return '<div class="orb-turn"><p class="turn-who">You</p><p class="turn-you">' + esc(o.q) + '</p><p class="turn-who">Orb</p><div class="turn-orb"><p>' + esc(o.a) + '</p>' +
        (o.links.length ? '<ul class="orb-links">' + o.links.map(function (l, n) {
          return '<li>' + (l.src ? '<button type="button" class="link-btn" data-act="orb-src" data-n="' + l.src + '">[' + (n + 1) + '] ' + esc(l.label) + '</button>' : '<a class="link-btn" href="' + l.href + '">[' + (n + 1) + '] ' + esc(l.label) + '</a>') + '</li>';
        }).join('') + '</ul>' : '<p class="faint sm">Nothing to link: this is what is missing.</p>') +
        '<button type="button" class="btn quiet sm" data-act="orb-copy" data-i="' + i + '">' + icon('copy', 14) + 'Copy</button></div></div>';
    }).join('');
    const starters = list.map(function (o, i) { return asked.indexOf(i) >= 0 ? '' : '<button type="button" class="chip-btn" data-act="orb-ask" data-i="' + i + '">' + esc(o.q) + '</button>'; }).join('');
    return '<div class="drawer-in"><div class="drawer-head"><div class="orb-title">' + rings('static') + '<div><h2 class="h3" id="orb-title">Ask Orb</h2><p class="faint sm">' + (scope === 'lead' ? 'Answers from this lead\'s brief and your company profile.' : 'Answers from Today and your company profile.') + '</p></div></div>' +
      '<div class="row-actions">' + (asked.length ? '<button type="button" class="btn quiet sm" data-act="orb-clear">Clear</button>' : '') + '<button type="button" class="btn quiet sm" data-act="orb-close">Close</button></div></div>' +
      '<div class="drawer-body" id="orb-body">' + (asked.length ? '' : '<p class="muted sm">Ask about a lead, what to do next, or how to word a message. Orb reads your saved work and never sends anything.</p>') + turns +
      (S.orbThinking ? '<p class="busy-line sm">' + rings('spin') + 'Orb is thinking.</p>' : '') +
      (starters ? '<div class="chips orb-starters">' + starters + '</div>' : '') + '</div>' +
      '<form class="drawer-foot" data-form="orb"><label class="sr" for="orb-input">Ask a question</label><textarea id="orb-input" rows="2" placeholder="Ask a question"></textarea>' +
      '<div class="orb-send"><p class="faint sm">Enter to ask. Shift and Enter for a new line.</p><button class="btn primary sm" type="submit">Ask</button></div></form></div>';
  }
  function paintOrb() {
    const el = $('#orb');
    const wide = window.matchMedia(WIDE).matches;
    document.body.classList.toggle('orb-docked', S.orbOpen && wide);
    if (!S.orbOpen) { el.classList.remove('open'); el.hidden = true; return; }
    el.setAttribute('role', wide ? 'complementary' : 'dialog');
    if (wide) el.removeAttribute('aria-modal'); else el.setAttribute('aria-modal', 'false');
    const keepText = $('#orb-input') ? $('#orb-input').value : '';
    el.innerHTML = orbHtml(); el.hidden = false;
    if (keepText) $('#orb-input').value = keepText;
    requestAnimationFrame(function () { el.classList.add('open'); const body = $('#orb-body'); if (body) body.scrollTop = body.scrollHeight; });
  }
  function openOrb() {
    S.orbOpen = true; paintOrb();
    const b = $('#orb [data-act="orb-ask"]') || $('#orb-input'); if (b) b.focus();
  }
  function closeOrb() { S.orbOpen = false; paintOrb(); const b = $('.ask-orb'); if (b) b.focus(); }
  async function askOrb(i) {
    const scope = orbScope();
    if (S.orb[scope].indexOf(i) >= 0 || S.orbThinking) return;
    S.orbThinking = true; paintOrb();
    await wait(700);
    S.orbThinking = false; S.orb[scope].push(i); paintOrb();
  }

  // ---------- render ----------
  const VIEWS = { today: viewToday, discover: viewDiscover, leads: viewLeads, 'leads/maria': viewLead, 'accounts/harbour': viewAccount, pipeline: viewPipeline, week: viewWeek, guides: function () { return viewGuides(); }, settings: viewSettings };
  function route() {
    const r = (location.hash || '').replace(/^#\/?/, '') || (S.onboarded ? 'today' : 'welcome');
    if (r === 'welcome') return r;
    if (/^guides\/[a-z-]+$/.test(r)) return r;
    return VIEWS[r] ? r : 'today';
  }
  let lastRoute = '';
  function render() {
    const r = route();
    const changed = r !== lastRoute;
    lastRoute = r;
    const stage = $('#stage'); const app = $('#app');
    if (r === 'welcome') {
      if (stage.hidden) { stage.hidden = false; app.hidden = true; document.body.classList.add('on-stage'); S.orbOpen = false; paintOrb(); window.OrbitStage.open(); }
      document.title = 'Welcome to Orblo · Orblo sample';
      return;
    }
    if (!stage.hidden) { stage.hidden = true; app.hidden = false; document.body.classList.remove('on-stage'); window.OrbitStage.close(); }
    const active = document.activeElement;
    const keep = active && (active.id === 'body' || active.id === 'subj' || active.id === 'practice-answer') ? { id: active.id, s: active.selectionStart, e: active.selectionEnd } : null;
    $('#nav').innerHTML = nav(r);
    $('#status').innerHTML = status();
    $('#ribbon').innerHTML = ribbon(r);
    const html = r.indexOf('guides/') === 0 ? viewGuides(r.split('/')[1]) : VIEWS[r]();
    $('#view').innerHTML = html;
    document.title = ($('#view h1') ? $('#view h1').textContent + ' · ' : '') + 'Orblo sample';
    if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch (e) { /* ignore */ } } }
    if (changed) { window.scrollTo(0, 0); if (!keep) $('#view').focus({ preventScroll: true }); if (S.orbOpen) paintOrb(); }
    paintTheme();
  }

  // ---------- actions ----------
  async function runLook() {
    if (S.look !== 'idle') return;
    S.look = 'running'; S.lookStep = 0; S.found = []; render();
    const order = D.FOUND.map(function (f) { return f.id; });
    for (let i = 0; i < D.LOOK_STEPS.length; i++) {
      await wait(900);
      S.lookStep = i + 1;
      if (i >= 1 && order.length) S.found.push(order.shift());
      if (i >= 3 && order.length) S.found.push(order.shift());
      render();
    }
    while (order.length) S.found.push(order.shift());
    S.look = 'done'; render();
    toast('Done looking. 3 worth your time, 3 left out with a reason.');
  }
  async function findPeople() {
    if (S.people !== 'none') return;
    S.people = 'searching'; S.wf = 0; render();
    for (let i = 0; i < D.WATERFALL.length; i++) { await wait(900); S.wf = i + 1; render(); }
    S.people = 'found'; render();
    toast('Found Maria Lopez, the owner. Work email deliverable. Used ' + D.ENRICH_SUMMARY.credits + ' credits.');
  }
  async function research() {
    S.lead = 'enriching'; S.openSteps.research = true; S.logStep = 0; S.enriched = 0; render();
    for (let i = 0; i < D.RESEARCH_LOG.length; i++) { await wait(700); S.logStep = i + 1; if (i === D.RESEARCH_LOG.length - 1) S.enriched = D.SOURCES.length; render(); }
    S.lead = 'enriched'; render();
  }
  async function brief() { S.lead = 'briefing'; S.openSteps.research = false; S.openSteps.brief = true; render(); await wait(1800); S.lead = 'briefed'; render(); }
  async function draft() { S.lead = 'drafting'; S.openSteps.brief = false; render(); await wait(1600); S.lead = 'drafted'; render(); }
  async function run(steps) {
    if (S.busy) return;
    S.busy = true;
    try { for (let i = 0; i < steps.length; i++) await steps[i](); } finally { S.busy = false; render(); }
  }
  async function researchAndWrite() {
    S.onePass = true;
    const steps = [];
    if (S.lead === 'added') steps.push(research);
    if (ORDER.indexOf(S.lead) <= 3) steps.push(brief);
    steps.push(draft);
    await run(steps);
    S.openSteps.research = false; S.openSteps.brief = false; render();
    toast('The note is written. Check it, then copy it and send it yourself.');
  }
  function copyNote() {
    const d = S.drafts[S.tab];
    const text = (d.subject && S.tab === 'email' ? 'Subject: ' + d.subject + '\n\n' : '') + d.body;
    const done = function () { S.copied = true; render(); toast('Copied. Paste it into your own email and send it from there.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else done();
  }
  function moveDeal(id, stage) {
    const d = S.deals.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    d.stage = stage; d.days = 0;
    if (id === 'd-harbour' && stage === 'won') { S.won = true; toast('Won. Discover will look for more cafes like Harbour Street.'); }
    render();
  }
  function startDeal() {
    if (S.dealStarted) return;
    S.dealStarted = true; S.nextConfirmed = true;
    S.deals.unshift(Object.assign({}, D.NEW_DEAL));
    location.hash = '#/pipeline';
    toast('Deal started from Maria\'s reply. It is on your pipeline.');
  }
  function onboarded() {
    S.onboarded = true;
    location.hash = '#/today';
    toast('Your first companies are saved. Next: Discover.');
  }
  function goToSource(n) {
    S.openSteps.research = true;
    if (route() !== 'leads/maria') location.hash = '#/leads/maria'; else render();
    setTimeout(function () { const el = document.getElementById('src-' + n); if (el) { el.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); } }, 60);
  }

  // Jump to the start of a step, for deep links and screenshots: ?step=3
  function jump(n) {
    S = fresh();
    if (n > 1) S.onboarded = true;
    if (n > 2) { S.look = 'done'; S.lookStep = D.LOOK_STEPS.length; S.found = D.FOUND.map(function (f) { return f.id; }); S.decisions.harbour = 'keep'; S.open = {}; }
    if (n > 3) { S.people = 'found'; S.wf = D.WATERFALL.length; S.lead = 'added'; }
    if (n > 4) { S.lead = 'drafted'; S.logStep = D.RESEARCH_LOG.length; S.enriched = D.SOURCES.length; S.onePass = true; }
    if (n > 5) { S.copied = true; S.sent = true; }
    if (n > 6) { S.dealStarted = true; S.nextConfirmed = true; S.deals.unshift(Object.assign({}, D.NEW_DEAL)); }
    if (n > 7) { S.won = true; S.deals[0].stage = 'won'; }
  }

  document.addEventListener('click', function (e) {
    const c = e.target.closest('[data-cite]');
    if (c) { e.preventDefault(); goToSource(c.getAttribute('data-cite')); return; }
    const t = e.target.closest('[data-act]');
    if (S.menu && !(t && /^(menu|redraft|switch|practice-open|try-line)$/.test(t.getAttribute('data-act')))) { S.menu = false; const m = $('#note-menu'); if (m) { m.hidden = true; const b = $('[data-act="menu"]'); if (b) b.setAttribute('aria-expanded', 'false'); } }
    if (!t) return;
    const act = t.getAttribute('data-act');
    const id = t.getAttribute('data-id');
    const name = id && D.FOUND.filter(function (f) { return f.id === id; })[0] ? D.FOUND.filter(function (f) { return f.id === id; })[0].name : '';
    switch (act) {
      case 'skip-content': e.preventDefault(); $('#view').focus(); break;
      case 'look': runLook(); break;
      case 'add-q': toast('In the real app you can write your own questions. Orblo asks them of every company.'); break;
      case 'keep':
        S.decisions[id] = 'keep'; S.open[id] = false; render();
        toast('Kept ' + name + '.', [id === 'harbour' ? { label: 'Write the note', href: '#/accounts/harbour' } : { label: 'Write the note', act: 'sample-only' }, { label: 'Undo', act: 'undo', id: id }]);
        break;
      case 'skip': S.skipFor = id; render(); break;
      case 'skip-cancel': S.skipFor = null; render(); break;
      case 'skip-why': S.decisions[id] = 'skip'; S.skipFor = null; render(); toast('Skipped ' + name + '. We will not show them again.', [{ label: 'Undo', act: 'undo', id: id }]); break;
      case 'undo': delete S.decisions[id]; hideToast(); render(); break;
      case 'more': S.open[id] = !S.open[id]; render(); break;
      case 'sample-only': toast('In the sample, only Harbour Street Cafe has its own page.'); break;
      case 'change-who': toast('In the real app this opens Who you\'re looking for. The sample keeps your answers.'); break;
      case 'idea-save': S.ideas[id] = 'saved'; render(); toast('Saved as a second search. Nothing changed now.'); break;
      case 'idea-use': toast('In the real app this becomes your search, and you can change it back. The sample keeps your answers.'); break;
      case 'idea-gone': S.ideas[id] = 'gone'; render(); toast('Noted. Orblo will not suggest it again.'); break;
      case 'not-now': toast('In the real app, Not now hides this until a day you pick.'); break;
      case 'people': findPeople(); break;
      case 'email-other': toast('In the sample, only Maria is looked up. Each lookup can use a credit, so Orblo asks before it runs one.'); break;
      case 'add-lead': S.lead = 'added'; location.hash = '#/leads/maria'; toast('Saved Maria Lopez as a lead.'); break;
      case 'one-pass': researchAndWrite(); break;
      case 'research': run([research]); break;
      case 'brief': run([brief]); break;
      case 'draft': run([draft]); break;
      case 'menu': S.menu = !S.menu; { const m = $('#note-menu'); m.hidden = !S.menu; t.setAttribute('aria-expanded', String(S.menu)); if (S.menu) m.querySelector('button').focus(); } break;
      case 'redraft': S.menu = false; S.drafts[S.tab] = JSON.parse(JSON.stringify(D.DRAFTS[S.tab])); S.copied = false; render(); toast('Written again from the brief.'); break;
      case 'switch': S.menu = false; S.tab = S.tab === 'email' ? 'dm' : 'email'; S.copied = false; render(); toast(S.tab === 'dm' ? 'Now a direct message. You paste it into the app you use to message them.' : 'Back to email.'); break;
      case 'practice-open': S.menu = false; S.practiceOpen = true; S.folds.practice = true; render(); { const p = $('#practice'); if (p) p.querySelector('summary').focus(); } break;
      case 'try-line': {
        S.menu = false;
        const d = S.drafts[S.tab];
        if (d.body.indexOf(D.TRY_LINE) < 0) d.body = d.body.replace('first week be useful?', 'first week be useful? ' + D.TRY_LINE);
        S.copied = false; render(); toast('Added a meeting ask. See what the checks say.'); break;
      }
      case 'copy': copyNote(); break;
      case 'sent': S.sent = true; S.lead = 'drafted'; render(); toast('Marked Contacted. In the sample, Maria replies the next morning.', [{ label: 'Go to Today', href: '#/today' }]); break;
      case 'mood': S.practice = { mood: t.getAttribute('data-mood'), answer: '', noticed: null }; render(); break;
      case 'practice-check': S.practice.noticed = lookAtAnswer(); render(); break;
      case 'confirm-next': S.nextConfirmed = true; render(); toast('Next step saved on Maria\'s record, due ' + niceDate(D.REPLY.nextDue) + '.'); break;
      case 'change-next': toast('In the real app you can edit the step and its day. The sample keeps the suggestion.'); break;
      case 'deal': startDeal(); break;
      case 'orb': if (S.orbOpen) { const b = $('#orb [data-act="orb-ask"]') || $('#orb-input'); if (b) b.focus(); } else openOrb(); break;
      case 'orb-close': closeOrb(); break;
      case 'orb-ask': askOrb(Number(t.getAttribute('data-i'))); break;
      case 'orb-clear': S.orb[orbScope()] = []; paintOrb(); $('#orb-input').focus(); break;
      case 'orb-src': goToSource(t.getAttribute('data-n')); if (!window.matchMedia(WIDE).matches) closeOrb(); break;
      case 'orb-copy': {
        const o = orbItem(orbScope(), Number(t.getAttribute('data-i')));
        const done = function () { toast('Copied.'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(o.a).then(done, done); else done();
        break;
      }
      case 'theme': setTheme(t.getAttribute('data-theme')); break;
      case 'reset': S = fresh(); paintOrb(); hideToast(); window.OrbitStage.restart(); location.hash = '#/welcome'; render(); break;
    }
  });
  document.addEventListener('submit', function (e) {
    if (!e.target.matches('[data-form="orb"]')) return;
    e.preventDefault();
    const input = $('#orb-input'); const q = input.value.trim();
    if (!q) return;
    const list = D.ORB[orbScope()];
    const hit = list.findIndex(function (o) { return o.q.toLowerCase().replace(/[?.]/g, '') === q.toLowerCase().replace(/[?.]/g, ''); });
    input.value = '';
    if (hit >= 0) askOrb(hit); else toast('In the sample, Orb answers the starter questions. The real Orb reads your saved work and answers any question.');
  });
  document.addEventListener('change', function (e) {
    const t = e.target;
    if (t.matches('select[data-act="move"]')) moveDeal(t.getAttribute('data-id'), t.value);
  });
  document.addEventListener('input', function (e) {
    const t = e.target;
    if (t.id === 'body' || t.id === 'subj') {
      const d = S.drafts[S.tab];
      if (t.id === 'body') d.body = t.value; else d.subject = t.value;
      S.copied = false;
      const c = checksHtml();
      $('#checks').innerHTML = c.html;
      $('#wc').textContent = wordLine(d);
      $('#opens').innerHTML = opensLine(c.cited);
      const btn = $('#copy-btn');
      if (btn) { btn.disabled = c.blocked; btn.lastChild.textContent = 'Copy note'; }
      const why = $('#blocked-why'); if (why) why.hidden = !c.blocked;
    }
    if (t.id === 'practice-answer') S.practice.answer = t.value;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'orb-input') { e.preventDefault(); e.target.form.requestSubmit(); return; }
    if (e.key !== 'Escape') return;
    if (S.menu) { S.menu = false; const m = $('#note-menu'); if (m) m.hidden = true; const b = $('[data-act="menu"]'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } return; }
    if (S.orbOpen && !window.matchMedia(WIDE).matches) closeOrb();
  });
  // A part the person opens or closes by hand stays that way when the page redraws.
  document.addEventListener('toggle', function (e) {
    const d = e.target;
    if (!d.id || !d.isConnected || d.tagName !== 'DETAILS') return;
    if (d.id === 'fold-research') S.openSteps.research = d.open;
    else if (d.id === 'fold-brief') S.openSteps.brief = d.open;
    else S.folds[d.id] = d.open;
  }, true);
  if (window.matchMedia) window.matchMedia(WIDE).addEventListener('change', function () { if (S.orbOpen) paintOrb(); });

  // ---------- theme ----------
  function effective() {
    const set = document.documentElement.getAttribute('data-theme');
    if (set) return set;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function setTheme(name) {
    if (name !== 'light' && name !== 'dark') name = effective() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', name);
    try { localStorage.setItem('ob-theme', name); } catch (e) { /* ignore */ }
    paintTheme(); window.OrbitStage.recolour();
  }
  function paintTheme() {
    const now = effective();
    document.querySelectorAll('.theme-switch [data-theme]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme') === now)); });
  }
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { paintTheme(); window.OrbitStage.recolour(); });

  // ---------- start ----------
  window.OrbitStage.mount($('#stage'), function (kind) { if (kind === 'trial') toast('Checkout is not part of the sample. Opening Today.'); onboarded(); });
  const stepParam = Number(new URLSearchParams(location.search).get('step'));
  if (stepParam >= 1 && stepParam <= 8) {
    jump(stepParam);
    const target = stepParam <= STEPS.length ? STEPS[stepParam - 1].route : 'pipeline';
    if (!location.hash) location.hash = '#/' + target;
  }
  window.addEventListener('hashchange', render);
  render();
})();
