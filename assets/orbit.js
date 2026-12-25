/* Orblo sample: the onboarding. One question to a screen, the answers said back, a review, the build and the first
   good fits, as the real welcome shows them. Everything Orb "finds" here is sample data and nothing is sent anywhere.
   The map behind the questions is in map.js. */
window.OrbitStage = (function () {
  'use strict';
  const D = window.OB; const O = D.ONBOARD; const Orbit = window.OrbitMap;
  const fast = /[?&]fast\b/.test(location.search);
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lower = (text) => text.charAt(0).toLowerCase() + text.slice(1);
  const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);
  const readable = (list) => (list.length <= 1 ? list[0] || '' : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]);

  // ---------- the questions ----------
  // The sample asks 7 of them. The real welcome asks a few more, all optional, in the same three parts.
  const PARTS = ['What you sell', 'Who buys it', 'Timing and focus'];
  const Q = {
    site: { part: 0, title: 'What\'s your website?', why: 'I\'ll read it first, so you type less and I never guess.' },
    offer: { part: 0, req: true, title: 'What do you sell?' },
    buyers: { part: 0, req: true, title: 'Who usually buys from you?', why: 'This decides where I look.' },
    industries: { part: 1, max: 3, title: 'What types of businesses buy from you?', why: 'The next questions follow what you pick here.' },
    pains: { part: 1, max: 3, title: 'What\'s going wrong when they need you?', why: 'Businesses with this problem right now are the likeliest to reply.' },
    where: { part: 1, title: 'Where are they?', why: 'I look in the United States and Canada for now.' },
    signals: { part: 2, max: 4, title: 'What change tells you a business needs you soon?', why: 'Every note opens with a real, dated change like this.' }
  };
  const ASKED = Object.keys(Q);
  const FLOW = ASKED.concat('review', 'build', 'ready');
  const ANY = 'Not sure, show me any recent change';
  const CAP = 8;
  const fresh = () => ({ read: false, noSite: false, kind: '', offer: '', buyers: '', industries: new Set(), pains: new Set(), where: '', place: O.town, km: O.km, signals: new Set(), interval: 'month', plan: 'solo', built: 0 });
  let answers = fresh();
  let step = 0;

  function answered(id) {
    if (id === 'site') return answers.read || answers.noSite;
    if (id === 'offer') return answers.offer.trim().length > 2;
    return answers[id] instanceof Set ? answers[id].size > 0 : answers[id] !== '';
  }
  const canGo = (id) => !Q[id].req || answered(id);

  // The choices for problems and timing come from the types of business picked, taking turns, as the app does it.
  const picked = () => O.industries.filter((kind) => answers.industries.has(kind.label));
  function merged(list, order) {
    const kinds = picked(); const lists = (kinds.length ? kinds.map((kind) => O.banks[kind.id]) : [O.banks.general]).map((bank) => (order ? order(bank[list]) : bank[list]));
    const out = [];
    for (let at = 0; out.length < CAP && lists.some((own) => at < own.length); at += 1) {
      for (const own of lists) if (own[at] && out.length < CAP && !out.some((o) => o.label === own[at].label)) out.push(own[at]);
    }
    return out;
  }
  const FILLER = new Set(['with', 'from', 'that', 'than', 'them', 'they', 'this', 'when', 'what', 'their', 'more', 'your', 'before', 'they\'re']);
  const words = (text) => new Set((text.toLowerCase().match(/[a-z']{4,}/g) || []).filter((word) => !FILLER.has(word)).map((word) => word.replace(/(ing|s)$/, '')));
  /** Whether a problem shares a word with what the person sells. That is all it takes to come first. */
  function related(option) { const sold = words(answers.offer); return Array.from(words(option.label + ' ' + (option.about || ''))).some((word) => sold.has(word)); }
  function painOptions() {
    const list = merged('pains', (own) => own.filter(related).concat(own.filter((o) => !related(o))));
    const mine = list.filter((o) => answers.read && o.label === O.painSite.label);
    return mine.map((o) => Object.assign({ site: O.painSite }, o)).concat(list.filter((o) => mine.indexOf(o) < 0));
  }
  function optionsFor(id) {
    if (id === 'pains') return painOptions();
    if (id === 'signals') return merged('signals').map((o) => ({ label: o.label, detail: 'Seen in ' + o.seen })).concat({ label: ANY });
    return O[id] || [];
  }

  // ---------- the markup ----------
  const mark = '<span class="pick-mark" aria-hidden="true"></span>';
  const tag = (text) => '<span class="flow-tag">' + text + '</span>';
  const isOn = (id, v) => (answers[id] instanceof Set ? answers[id].has(v) : answers[id] === v);
  function choice(id, o, kind, extra) {
    const v = id === 'industries' ? o.label : o.id || o.label;
    return '<button type="button" class="flow-' + kind + '" data-q="' + id + '" data-v="' + esc(v) + '" aria-pressed="' + isOn(id, v) + '">' + mark + '<span class="flow-' + kind + '-label">' + esc(o.label) + '</span>' +
      (o.detail ? '<span class="flow-' + kind + '-detail">' + esc(o.detail) + '</span>' : '') + (extra ? tag(extra) : o.site && answers.read ? tag('From your site') : '') + '</button>';
  }
  const chips = (html, many, label, detail) => '<div class="flow-chips' + (detail ? ' has-detail' : '') + '" data-pick="' + (many ? 'many' : 'one') + '" role="group" aria-label="' + esc(label) + '">' + html + '</div>';
  function siteBox(list) {
    return list.length ? '<div class="flow-site"><p>Your site mentions these, so they\'re first. Pick them only if they\'re true.</p>' + list.map((o) => '<p><b>' + esc(o.label) + '</b>"' + esc(o.site.quote) + '" <cite>' + esc(o.site.from) + '</cite></p>').join('') + '</div>' : '';
  }
  function trail(id) {
    const at = ASKED.indexOf(id); const now = Q[id].part;
    return '<div class="flow-trail"><span class="flow-trail-line" aria-hidden="true"></span><span class="flow-orb" aria-hidden="true"></span><ol class="flow-parts" aria-label="Part ' + (now + 1) + ' of ' + PARTS.length + '">' + PARTS.map((name, part) => {
      const own = ASKED.filter((k) => Q[k].part === part);
      return '<li class="flow-part" style="flex-grow:' + Math.max(2, own.length) + '"' + (part === now ? ' aria-current="step"' : '') + '><span class="flow-part-orbs" aria-hidden="true">' +
        own.map((k) => { const here = ASKED.indexOf(k); return '<span class="flow-dot" data-state="' + (here === at ? 'current' : here > at ? 'later' : answered(k) ? 'answered' : 'skipped') + '"></span>'; }).join('') + '</span>' +
        '<span class="flow-part-name">' + name + (part === now && own.length > 1 ? '<span class="flow-part-count"> ' + (own.indexOf(id) + 1) + ' of ' + own.length + '</span>' : part < now ? '<span class="sr">, done</span>' : '') + '</span></li>';
    }).join('') + '</ol></div>';
  }
  function whereSays() {
    const o = O.where.find((x) => x.id === answers.where); const place = answers.place.trim();
    if (!o || o.id === 'all') return '';
    if (o.id === 'near') return place ? 'Near ' + place + ', within ' + answers.km + ' km' : '';
    if (o.id === 'places') return place ? 'In ' + readable(place.split(/\s*,\s*/).filter(Boolean)) : '';
    return o.says;
  }
  function sheet() {
    const buyers = O.buyers.find((o) => o.id === answers.buyers);
    const rows = [
      ['You sell', [answers.offer.trim()]],
      ['Who buys', (answers.industries.size ? Array.from(answers.industries) : buyers ? [buyers.label] : []).concat(whereSays() || (answers.where === 'all' ? 'Across the United States and Canada' : ''))],
      ['Their problem', Array.from(answers.pains)],
      ['Good timing', Array.from(answers.signals)]
    ].map((row) => [row[0], row[1].filter(Boolean)]).filter((row) => row[1].length);
    if (!rows.length) return '';
    return '<aside class="card flow-sheet" aria-labelledby="flow-sheet-h"><h3 id="flow-sheet-h">What I have so far</h3><dl>' + rows.map((row) => '<div><dt>' + row[0] + '</dt><dd>' + row[1].map((v) => '<span>' + esc(upper(v)) + '</span>').join('') + '</dd></div>').join('') + '</dl>' +
      '<p>Only what you\'ve told me. I never fill in the gaps.</p></aside>';
  }
  const kindOf = () => O.kinds.find((kind) => kind.id === answers.kind) || O.kinds[O.kinds.length - 1];
  const field = (id, label, value, more) => '<div class="flow-field' + (more || '') + '"><label for="' + id + '">' + label + '</label><input class="cin" id="' + id + '" type="text" autocomplete="off" spellcheck="false" value="' + esc(value) + '"></div>';
  /** What a question asks, between its title and its buttons. */
  function body(id) {
    const q = Q[id]; const options = optionsFor(id);
    if (id === 'site') return field('st-site', 'Your website', D.ME.site) + chips('<button type="button" class="flow-chip" data-nosite aria-pressed="' + answers.noSite + '">' + mark + '<span class="flow-chip-label">I don\'t have one yet</span></button>', false, 'No website') +
      '<p class="flow-note">In the sample, Orb reads a made up site. Nothing is sent to anyone.</p>';
    if (id === 'offer') return '<div class="flow-field"><p class="flow-label" id="flow-kind">Which is closest?</p><div class="flow-kinds" role="group" aria-labelledby="flow-kind">' + O.kinds.map((o) => choice('kind', o, 'row')).join('') + '</div></div>' +
      '<div class="flow-field"><label for="st-offer">In a few words, what is it?</label><textarea class="cin" id="st-offer" aria-describedby="st-offer-help" maxlength="200">' + esc(answers.offer) + '</textarea><p class="flow-help" id="st-offer-help">For example: ' + esc(kindOf().example) + '</p></div>' +
      (answers.read ? chips('<button type="button" class="flow-chip" data-fill aria-pressed="' + (answers.offer === O.offer) + '">' + mark + '<span class="flow-chip-label">From your site: ' + esc(O.offer) + '</span></button>', true, 'From your site') : '');
    if (id === 'buyers') return '<div class="flow-rows" role="group" aria-labelledby="flow-q">' + options.map((o) => choice(id, o, 'row')).join('') + '</div><p class="flow-note" id="st-people"' + (answers.buyers === 'people' ? '' : ' hidden') + '>The sample goes on with businesses, so you see every step. With people, I ask about the moments they need you.</p>';
    if (id === 'where') return chips(options.map((o) => choice(id, o, 'chip')).join(''), false, q.title) +
      (answers.where === 'near' ? field('st-place', 'Which town or area?', answers.place, ' flow-where') + '<div class="flow-field flow-range"><label for="st-km">How far?</label><div class="flow-range-row"><input id="st-km" type="range" min="5" max="200" step="5" value="' + answers.km + '"><output for="st-km">' + answers.km + ' km</output></div></div>'
        : answers.where === 'places' ? field('st-place', 'Which places? Separate them with commas', answers.place, ' flow-where') : '');
    const kinds = id === 'industries' ? [] : picked().map((kind) => lower(kind.label));
    const from = [kinds.length ? 'Choices for ' + readable(kinds) + '.' : '', id === 'pains' && options.some(related) ? 'Closest to what you sell first.' : '', 'Pick up to ' + q.max + '.'].filter(Boolean).join(' ');
    // Lines written for what the sample sells, so they only show when that is what was typed.
    const suggested = id === 'pains' && /espresso/i.test(answers.offer) ? O.suggested : [];
    return '<p class="flow-from" id="st-pick" role="status" data-say="' + esc(from) + '">' + esc(from) + '</p>' + chips(options.map((o) => choice(id, o, 'chip')).join(''), true, q.title, id === 'signals') + (answers.read ? siteBox(options.filter((o) => o.site)) : '') +
      (suggested.length ? '<div class="flow-suggest"><p class="flow-from">Written for what you sell. Pick one only if it\'s true, and change it as you like.</p>' + chips(suggested.map((label) => choice(id, { label: label }, 'chip', 'Suggested')).join(''), true, 'Suggested for you') + '</div>' : '') +
      (id === 'signals' ? '<p class="flow-note">Nothing goes out on its own. Every note waits for you to press Send.</p>' : '');
  }
  function question(id) {
    const q = Q[id]; const last = ASKED[ASKED.length - 1] === id;
    return trail(id) + '<section class="card flow-step" aria-labelledby="flow-q"><div class="flow-body" data-dir="' + (Orbit.still() ? '' : way) + '"><div class="flow-q-head"><p class="flow-need' + (q.req ? ' is-required">Required' : '">Optional') + '</p><h2 id="flow-q" tabindex="-1">' + esc(q.title) + '</h2>' + (q.why ? '<p class="flow-why">' + esc(q.why) + '</p>' : '') + '</div>' + body(id) + '</div>' +
      '<div class="flow-actions"><button type="button" class="btn primary flow-next" data-next="next"' + (canGo(id) ? '' : ' disabled') + '>' + (last ? 'Review my answers' : 'Next') + '</button>' +
      (step > 0 ? '<button type="button" class="btn quiet flow-back" data-next="back">Back</button>' : '') + (q.req ? '' : '<button type="button" class="btn quiet flow-skip" data-next="skip">Skip</button>') + '</div></section>' + sheet();
  }

  // ---------- the review, the build and the ready screen ----------
  const WANTS = { hiring: 'are hiring', launched: 'recently launched something', new_location: 'recently opened a new location' };
  function wanted() {
    const all = merged('signals').filter((o) => o.want && answers.signals.has(o.label)).map((o) => o.want);
    return Object.keys(WANTS).filter((want) => all.indexOf(want) >= 0).map((want) => WANTS[want]);
  }
  /** Who to look for, one line for each thing the answers said. A thing nobody said gets no line. */
  function lines() {
    const types = picked().map((kind) => kind.says); const offer = lower(answers.offer.trim()); const pains = Array.from(answers.pains); const wants = wanted(); const where = whereSays();
    const who = types.length > 1 ? types.slice(0, -1).join(', ') + ', or ' + types[types.length - 1] : types[0] || 'small businesses';
    const out = [{ k: 'Who', v: upper(who) + ' who could use ' + offer, why: types.length ? 'These are the types of business you told me buy from you.' : 'This is what you sell, so it\'s the first thing a good match needs.' }];
    if (pains.length) out.push({ k: 'What they need', v: pains.length > 1 ? pains[0] + ', and ' + lower(pains[1]) : pains[0], why: 'Your customers come to you with ' + (pains.length > 1 ? 'these, so businesses that have them' : 'this, so businesses that have it') + ' now are the likeliest to reply.' });
    out.push(where ? { k: 'Where', v: where, why: answers.where === 'near' ? 'You sell near you, so I only look close to home.' : 'You told me where your customers are, so I only look there.' } : { k: 'Where', v: 'Anywhere in the United States and Canada', why: 'You can serve people anywhere. I look in the United States and Canada for now.' });
    if (wants.length) out.push({ k: 'Good timing', v: 'That ' + (wants.length > 1 ? wants.slice(0, -1).join(', ') + ' or ' + wants[wants.length - 1] : wants[0]), why: wants.length === 1 && wants[0] === WANTS.new_location ? 'A business that recently opened somewhere new is still choosing who it works with, so a note now arrives at a good time.' : 'You told me a change like this means a business may need you soon.' });
    return out;
  }
  function review() {
    const looks = (picked().length ? picked().map((kind) => kind.says) : ['small businesses']).concat(whereSays() ? answers.place.trim() && answers.where === 'near' ? answers.place.trim() : lower(whereSays()) : 'the United States and Canada', wanted());
    return '<p>Here\'s what I understood' + (answers.read ? ' from your site' : '') + '. Change anything that\'s off. Nothing is sent, and no search starts, until you say so.</p>' +
      '<section class="card review-card"><h2 id="flow-q" tabindex="-1">Who you\'re looking for</h2><dl>' + lines().map((r) => '<div><dt>' + r.k + '</dt><dd>' + esc(r.v) + '</dd><dd class="review-why">Why: ' + esc(r.why) + '</dd></div>').join('') + '</dl><p class="flow-note">A search from this looks for: ' + esc(looks.join(', ')) + '.</p></section>' +
      (answers.read ? '<section class="card review-card"><h2>About your business</h2><p class="flow-note">Quoted from your site. Check each line.</p><dl>' + O.quoted.map((r) => '<div><dt>' + esc(r.k) + '</dt><dd>' + esc(r.v) + '</dd><dd class="review-why">From ' + esc(r.from) + ': "' + esc(r.quote) + '"</dd></div>').join('') + '</dl></section>' : '') +
      '<div class="ready-actions"><button type="button" class="btn primary" data-next="find">Looks right, find companies</button><button type="button" class="btn quiet" data-next="back">Back</button></div>';
  }
  /** The word a part of the build carries, and its tone. */
  function partNow(part) {
    if (part.waits) return ['wait', part.waits];
    if (answers.built >= part.at) return ['done', part.live ? 'Done' : 'Ready'];
    return part.live && answers.built >= part.live ? ['live', 'Looking'] : ['next', 'Up next'];
  }
  function build() {
    return '<section class="card flow-step" aria-labelledby="flow-q"><div class="flow-body"><h2 id="flow-q" tabindex="-1">Finding where your circle and theirs overlap</h2><p class="build-step" role="status">' + O.buildSteps[0] + '</p>' +
      '<ul class="build-list">' + O.built.map((part, n) => { const now = partNow(part); return '<li class="build-part" data-tone="' + now[0] + '" style="--n:' + n + '"><b>' + esc(part.name) + '</b><em>' + now[1] + '</em><small>' + esc(part.sub) + '</small></li>'; }).join('') + '</ul>' +
      '<p class="flow-note">Most of it\'s ready at once, from your answers. Nothing is sent. Every email and DM waits for you to send it.</p></div><div class="flow-actions"><button type="button" class="btn primary" data-next="results">Show results</button></div></section>';
  }
  function paintBuild() {
    const says = stepEl.querySelector('.build-step'); if (!says) return;
    says.textContent = O.buildSteps[answers.built];
    stepEl.querySelectorAll('.build-part').forEach((li, n) => { const now = partNow(O.built[n]); li.dataset.tone = now[0]; li.querySelector('em').textContent = now[1]; });
  }
  const PLANS = [
    { id: 'solo', name: 'Solo', month: 49, year: 490, points: ['Ten new local accounts every morning', 'One new search a day', 'Ten email lookups a day'] },
    { id: 'pro', name: 'Pro', month: 99, year: 990, points: ['Up to twenty new accounts a day', 'Three new searches a day', 'Thirty email lookups a day'] },
    { id: 'team', name: 'Team', month: 199, year: 1990, seats: 'Up to 5 seats', points: ['One shared pipeline for up to five people', 'Up to twenty new accounts a day', 'Three new searches a day'] }
  ];
  const SHARED = ['People who fit what you sell, and why each one fits', 'A plan for each person: an email, and a DM you copy'];
  const SEEN = { 'Their site': 'their own news', 'City licence': 'a city licence', 'Job post': 'a job post' };
  // The logo's two rings, closing to the way they sit in the mark. The left one crosses back over at the bottom.
  const RINGS = '<svg class="ready-rings" viewBox="0 0 160 60" aria-hidden="true" focusable="false"><defs><clipPath id="ready-lower"><rect x="72.1" y="39.4" width="15.7" height="15.7"/></clipPath></defs><g><circle class="ring-a" cx="66.25" cy="30" r="22" fill="none" stroke-width="7.07"/></g>' +
    '<circle class="ring-b" cx="93.75" cy="30" r="22" fill="none" stroke-width="7.07"/><g><circle class="ring-a" cx="66.25" cy="30" r="22" fill="none" stroke-width="7.07" clip-path="url(#ready-lower)"/></g></svg>';
  function builtFrom() {
    const types = picked().map((kind) => lower(kind.label)); const offer = lower(answers.offer.trim()).replace(/[.,;\s]+$/, ''); const where = whereSays();
    return 'Built from what you told me: ' + offer + (types.length ? (/\b(for|to)\s+\S{2,}/i.test(offer) ? ', looking at ' : ' for ') + readable(types) : '') + (answers.where === 'near' && where ? ', near ' + answers.place.trim() : where ? ', ' + lower(where) : answers.where === 'all' ? ', across the United States and Canada' : '') + '.';
  }
  const thenLine = () => { const plan = PLANS.find((p) => p.id === answers.plan); return '7 days free, then $' + plan[answers.interval] + ' a ' + answers.interval + '.'; };
  function readyScreen() {
    const fits = D.FOUND.filter((f) => f.fit); const year = answers.interval === 'year';
    return '<div class="ready"><div class="ready-hero">' + RINGS + '<h2 id="flow-q" tabindex="-1">Bringing people into your circle</h2><p>' + esc(builtFrom()) + '</p><p>Each one comes with the reason it fits, and a note for you to review. Nothing goes out until you send it.</p></div>' +
      '<ul class="ready-built" aria-label="What was built">' + O.built.map((part, n) => { const now = partNow(part); return '<li data-tone="' + now[0] + '" style="--n:' + n + '">' + esc(part.name) + ' <small>' + now[1] + '</small></li>'; }).join('') + '</ul>' +
      '<div class="ready-grid"><section class="card ready-trial" aria-labelledby="ready-trial-h"><h3 id="ready-trial-h">Start your 7 day free trial</h3><p>Every plan includes a home for your customers and your coach.</p><ul class="ready-shared">' + SHARED.map((p) => '<li>' + p + '</li>').join('') + '</ul>' +
      '<div class="st-toggle" role="group" aria-label="Billing"><button type="button" data-interval="month" aria-pressed="' + !year + '">Monthly</button><button type="button" data-interval="year" aria-pressed="' + year + '">Yearly, save 17%</button></div>' +
      '<div class="ready-plans" role="group" aria-label="Plan">' + PLANS.map((p) => '<button type="button" class="ready-plan" data-plan="' + p.id + '" aria-pressed="' + (p.id === answers.plan) + '">' + mark + '<span class="ready-plan-top"><b>' + p.name + '</b>' + (p.id === 'pro' ? '<span class="ready-popular">Most popular</span>' : '') + '<span>$' + p[answers.interval] + ' USD a ' + answers.interval + '</span></span>' +
        (year ? '<span>about $' + Math.round(p.year / 12) + ' a month, billed yearly</span>' : '') + (p.seats ? '<span>' + p.seats + '</span>' : '') + '<span>' + p.points.map((point) => '<span class="ready-point">' + point + '</span>').join('') + '</span></button>').join('') + '</div>' +
      '<p class="st-then">' + thenLine() + '</p><div class="ready-actions"><button type="button" class="btn primary" data-next="trial">Start my 7 day free trial</button><button type="button" class="btn quiet" data-next="look">Look around first</button></div>' +
      '<p class="note">Card required. Cancel before your trial ends and you won\'t be charged. Checkout is not part of the sample.</p></section>' +
      '<section class="card ready-first" aria-labelledby="ready-first-h"><h3 id="ready-first-h">Your first customers</h3><p>I found ' + fits.length + ' companies worth a note.</p><ul class="ready-leads">' + fits.map((f) => '<li class="ready-lead"><span class="ready-lead-head"><b>' + esc(f.name) + '</b>' + (f.fit === 'strong' ? '<span class="badge badge-good"><span class="badge-dot"></span>Strong fit</span>' : '<span class="badge badge-possible"><span class="badge-dot"></span>Possible fit</span>') + '</span>' +
        '<span>' + esc(f.place) + '</span><p>' + esc(f.signals[0].text) + '. Seen in ' + (SEEN[f.signals[0].kind] || 'local news') + '.</p></li>').join('') + '</ul><p class="note">Only you can see these. In the sample, the same three made up companies show whatever you answer.</p></section></div></div>';
  }

  // ---------- Orb's log ----------
  // Each line types itself out, and only names a step the real product takes. A repeat of the line before it is left out.
  let queue = Promise.resolve(); let run = 0; let lastLine = ''; let lastPart = '';
  function say(list) {
    const mine = run;
    list.forEach((text) => {
      if (text === lastLine) return;
      lastLine = text;
      queue = queue.then(() => new Promise((done) => {
        if (mine !== run) return done();
        const p = document.createElement('p'); logEl.appendChild(p);
        while (logEl.children.length > 5) logEl.removeChild(logEl.firstChild);
        if (Orbit.still() || fast) { p.textContent = text; return done(); }
        let at = 0; const tick = () => { if (mine !== run) return done(); p.textContent = text.slice(0, (at += 1)); if (at < text.length) setTimeout(tick, 28); else setTimeout(done, 260); }; tick();
      }));
    });
  }

  // ---------- what the map is told ----------
  const told = { sell: [], buys: [] };
  /** The answers as names for the map's orbs, newest last. An answer keeps its place while others come and go. */
  function tellNames() {
    const now = { sell: [answers.read ? D.ME.site : '', answers.offer.trim()], buys: Array.from(answers.industries).concat(Array.from(answers.pains), whereSays(), Array.from(answers.signals)) };
    Object.keys(told).forEach((side) => { const list = now[side].filter(Boolean); told[side] = told[side].filter((name) => list.indexOf(name) >= 0).concat(list.filter((name) => told[side].indexOf(name) < 0)); });
    Orbit.set({ names: { sell: told.sell.slice(), buys: told.buys.slice() } });
  }
  /** How full each cluster is: a third when Orb reaches it, and all of it when every answer in it is in. */
  function tellShares() {
    const id = FLOW[step]; if (!Q[id]) return;
    const share = (reached, part) => { const own = ASKED.filter((k) => k !== 'site' && (Q[k].part > 0) === part); return reached ? 0.35 + 0.65 * (own.filter(answered).length / own.length) : 0; };
    Orbit.set({ shares: { site: answers.read ? 1 : 0, sell: share(step > 0, false), buys: share(Q[id].part > 0, true) }, orb: id === 'site' ? (answers.read ? 'site' : 'centre') : Q[id].part ? 'buys' : 'sell', part: { name: PARTS[Q[id].part], at: Q[id].part + 1, of: PARTS.length } });
  }
  /**
   * Sends a small light from a choice that was just picked to its cluster on the map, or to Orb on the trail when the
   * cluster is not in view, then tells the map it arrived. With reduced motion the map is simply told.
   */
  function sendLight(from, cluster) {
    const to = Orbit.spot(cluster); const orbEl = stepEl.querySelector('.flow-orb'); const bar = stepEl.querySelector('.flow-trail');
    if (Orbit.still() || !orbEl) return Orbit.pulse(cluster);
    const cover = getComputedStyle(bar).position === 'sticky' ? bar.getBoundingClientRect().bottom : 0;
    const seen = to && to.x >= 0 && to.x <= innerWidth && to.y >= cover && to.y <= innerHeight;
    const box = orbEl.getBoundingClientRect(); const aim = seen ? to : { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const start = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
    // The path bows upward, like the arcs Orb travels on the map.
    const bend = { x: (start.x + aim.x) / 2, y: Math.min(start.y, aim.y) - Math.min(140, Math.abs(aim.x - start.x) * 0.22 + 40) };
    const frames = [];
    for (let n = 0; n <= 14; n += 1) {
      const k = n / 14; const u = 1 - k; const x = u * u * start.x + 2 * u * k * bend.x + k * k * aim.x; const y = u * u * start.y + 2 * u * k * bend.y + k * k * aim.y;
      frames.push({ transform: 'translate(' + x + 'px, ' + y + 'px) scale(' + (0.6 + Math.sin(k * Math.PI) * 0.9) + ')', opacity: k < 0.08 ? k / 0.08 : k > 0.9 ? (1 - k) / 0.1 : 1 });
    }
    const spark = document.createElement('span'); spark.className = 'flow-spark'; spark.setAttribute('aria-hidden', 'true'); root.appendChild(spark);
    const duration = Math.round(Math.min(720, Math.max(380, 300 + Math.hypot(aim.x - start.x, aim.y - start.y) * 0.6)));
    if (seen) Orbit.fly(cluster);
    // It has all but arrived by seven tenths of its time, so what answers it starts then.
    setTimeout(() => { Orbit.pulse(cluster); bar.dataset.lit = 'true'; setTimeout(() => { delete bar.dataset.lit; }, 640); }, duration * 0.7);
    spark.animate(frames, { duration: duration, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)', fill: 'both' }).onfinish = () => spark.remove();
  }

  // ---------- moving between screens ----------
  let root, logEl, stepEl, headEl, onDone = function () {};
  let way = ''; let timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const quick = () => Orbit.still() || fast;
  function placeOrb() {
    const bar = stepEl.querySelector('.flow-trail'); const dot = bar && bar.querySelector('[data-state="current"]'); if (!dot) return;
    const from = bar.getBoundingClientRect(); const to = dot.getBoundingClientRect();
    bar.style.setProperty('--orb-x', Math.round(to.left - from.left + to.width / 2) + 'px');
  }
  function paint() {
    const id = FLOW[step]; const old = stepEl.querySelector('.flow-trail'); const was = old && old.style.getPropertyValue('--orb-x');
    stepEl.className = id === 'ready' ? '' : 'flow-stage';
    stepEl.innerHTML = Q[id] ? question(id) : id === 'review' ? review() : id === 'build' ? build() : readyScreen();
    headEl.textContent = id === 'ready' ? 'You\'re set up' : O.title;
    root.dataset.screen = id === 'site' ? 'first' : Q[id] ? 'on' : id;
    // Orb glides on from where it was: the new trail starts there, and then moves.
    const bar = stepEl.querySelector('.flow-trail');
    if (bar && was) { bar.style.setProperty('--orb-x', was); bar.getBoundingClientRect(); }
    placeOrb();
  }
  /** On a phone the trail stays under the sample's bar, so a new question goes just under it. Elsewhere it starts at the top. */
  function settle(id) {
    const bar = Q[id] && way ? stepEl.querySelector('.flow-trail') : null;
    if (!bar || getComputedStyle(bar).position !== 'sticky') { root.scrollTop = 0; return; }
    const top = stepEl.querySelector('.flow-step').getBoundingClientRect().top; const under = bar.getBoundingClientRect().bottom;
    if (top < under) root.scrollTop += top - under - 8;
  }
  function show(at) {
    stop(); way = at > step ? 'forward' : at < step ? 'back' : ''; step = at;
    const id = FLOW[at]; const moved = way !== '';
    if (id === 'build') answers.built = 0;
    if (id === 'ready') answers.built = 3;
    tellNames(); tellShares(); paint();
    Orbit.set({ ready: id === 'ready' });
    settle(id);
    if (moved) { const h = stepEl.querySelector('h2'); h.focus({ preventScroll: true }); }
    if (Q[id]) {
      Orbit.set({ gather: false });
      const doing = id === 'site' ? '> waiting for your website' : ['> working out what you sell', '> narrowing who buys', '> noting timing and focus'][Q[id].part];
      if (doing !== lastPart) say([doing]);
      lastPart = doing;
      const marked = answers.read && (id === 'industries' || id === 'pains') ? optionsFor(id).filter((o) => o.site).length : 0;
      if (marked) say(['marked: ' + marked + (marked === 1 ? ' choice' : ' choices') + ' from your site']);
    }
    if (id === 'review') Orbit.set({ part: null, gather: false });
    if (id === 'build' || id === 'ready') Orbit.set({ shares: { sell: 1, buys: 1, fits: 1 }, orb: 'fits', gather: true, part: null });
    if (id === 'build') {
      say(['> saving who to look for', '> looking for good fits']);
      [1, 2, 3].forEach((n) => later(() => { answers.built = n; paintBuild(); }, (quick() ? 120 : 1500) * n));
      later(() => show(FLOW.indexOf('ready')), quick() ? 800 : 7000);
    }
    if (id === 'ready') say(['> ready. nothing goes out without you']);
  }
  /** Everything an answer touches, without drawing the question again. */
  function sync() {
    const id = FLOW[step]; const go = stepEl.querySelector('[data-next="next"]');
    if (go) go.disabled = !canGo(id);
    const old = stepEl.querySelector('.flow-sheet'); const html = sheet();
    if (old) old.remove();
    if (html) stepEl.insertAdjacentHTML('beforeend', html);
    tellNames(); tellShares();
  }
  function press(opt) {
    const id = opt.dataset.q; const v = opt.dataset.v; const q = Q[id];
    if (answers[id] instanceof Set) {
      const pick = stepEl.querySelector('#st-pick'); const full = !answers[id].has(v) && answers[id].size >= q.max && v !== ANY;
      if (!full) {
        if (answers[id].has(v)) answers[id].delete(v);
        else { if (v === ANY) answers[id].clear(); else answers[id].delete(ANY); answers[id].add(v); }
        stepEl.querySelectorAll('[data-q="' + id + '"]').forEach((b) => b.setAttribute('aria-pressed', String(answers[id].has(b.dataset.v))));
      }
      if (pick) pick.textContent = full ? 'Pick up to ' + q.max + '. Press one you picked to take it off.' : pick.dataset.say;
    } else {
      answers[id] = answers[id] === v && !(q && q.req) ? '' : v;
      if (id === 'where') { way = ''; if (v === 'places') answers.place = ''; else if (!answers.place) answers.place = O.town; paint(); const again = stepEl.querySelector('[data-q="where"][data-v="' + v + '"]'); again.focus({ preventScroll: true }); opt = again; }
      else stepEl.querySelectorAll('[data-q="' + id + '"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === answers[id])));
      if (id === 'kind') stepEl.querySelector('#st-offer-help').textContent = 'For example: ' + kindOf().example;
      if (id === 'buyers') stepEl.querySelector('#st-people').hidden = answers.buyers !== 'people';
    }
    // What sort of thing it is and who buys it shape the search. They are not named on the map, so they send no light.
    if (opt.getAttribute('aria-pressed') === 'true' && id !== 'kind' && id !== 'buyers') sendLight(opt.querySelector('.pick-mark').getBoundingClientRect(), 'buys');
    sync();
  }
  function readSite(go) {
    // The sample can only read its own made up site, whatever was typed.
    stepEl.querySelector('#st-site').value = D.ME.site; answers.noSite = false; answers.read = true;
    go.disabled = true; go.textContent = 'Reading your site...';
    tellShares(); say(O.readLog);
    later(() => show(1), quick() ? 500 : 3600);
  }
  function go(kind, button) {
    const id = FLOW[step];
    if (kind === 'back') return show(step - 1);
    if (kind === 'find') return show(FLOW.indexOf('build'));
    if (kind === 'results') return show(FLOW.indexOf('ready'));
    if (kind === 'trial' || kind === 'look') return onDone(kind);
    if (kind === 'skip') {
      if (id === 'site') { answers.read = false; answers.noSite = false; } else answers[id] = answers[id] instanceof Set ? new Set() : '';
      return show(step + 1);
    }
    if (!canGo(id)) return undefined;
    if (id === 'site' && !answers.noSite && !answers.read && stepEl.querySelector('#st-site').value.trim()) return readSite(button);
    return show(step + 1);
  }
  function onClick(event) {
    const at = (sel) => event.target.closest(sel); let el;
    if ((el = at('[data-next]'))) return go(el.dataset.next, el);
    if ((el = at('[data-q]'))) return press(el);
    if ((el = at('[data-nosite]'))) { answers.noSite = !answers.noSite; answers.read = false; el.setAttribute('aria-pressed', String(answers.noSite)); return sync(); }
    if ((el = at('[data-fill]'))) {
      answers.offer = answers.offer === O.offer ? '' : O.offer; stepEl.querySelector('#st-offer').value = answers.offer; el.setAttribute('aria-pressed', String(answers.offer !== ''));
      if (answers.offer) sendLight(el.querySelector('.pick-mark').getBoundingClientRect(), 'sell');
      return sync();
    }
    if ((el = at('[data-plan]'))) { answers.plan = el.dataset.plan; stepEl.querySelectorAll('[data-plan]').forEach((b) => b.setAttribute('aria-pressed', String(b === el))); stepEl.querySelector('.st-then').textContent = thenLine(); return undefined; }
    if ((el = at('[data-interval]'))) {
      // Only the plan card changes, so the first customers beside it stay as they are.
      answers.interval = el.dataset.interval; const next = document.createElement('div'); next.innerHTML = readyScreen(); const card = next.querySelector('.ready-trial'); card.style.animation = 'none'; stepEl.querySelector('.ready-trial').replaceWith(card);
      stepEl.querySelector('[data-interval="' + answers.interval + '"]').focus({ preventScroll: true });
    }
    return undefined;
  }
  function onInput(event) {
    const el = event.target;
    if (el.id === 'st-offer') { answers.offer = el.value; const fill = stepEl.querySelector('[data-fill]'); if (fill) fill.setAttribute('aria-pressed', String(answers.offer === O.offer)); const next = stepEl.querySelector('[data-next="next"]'); next.disabled = !canGo('offer'); }
    if (el.id === 'st-place') answers.place = el.value;
    if (el.id === 'st-km') { answers.km = Number(el.value); stepEl.querySelector('output').textContent = answers.km + ' km'; }
  }
  // The sheet and the map hear typed words when the person moves on, not at every letter.
  function onChange(event) { if (/^st-(offer|place|km)$/.test(event.target.id)) sync(); }
  function onKey(event) {
    if (event.key !== 'Enter' || event.isComposing || !/^(INPUT|TEXTAREA)$/.test(event.target.tagName)) return;
    if (event.target.tagName === 'TEXTAREA' && !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault(); go('next', stepEl.querySelector('[data-next="next"]'));
  }

  function mount(el, done) {
    root = el; onDone = done || onDone;
    root.innerHTML = '<div class="st-page"><div class="st-map" aria-hidden="true"><div class="st-view"><canvas></canvas><div class="st-log"><p class="st-log-head">Orb, working</p><div class="st-lines"></div></div></div></div>' +
      '<header class="st-top"><span class="st-brand"><svg class="rings" width="22" height="16" viewBox="0 0 22 16" aria-hidden="true" focusable="false"><circle class="ring-a" cx="7.5" cy="8" r="5.6" fill="none" stroke-width="1.8"/><circle class="ring-b" cx="14.5" cy="8" r="5.6" fill="none" stroke-width="1.8"/></svg><span>orbl<i>o</i></span></span>' +
      '<div class="st-bar" role="group" aria-label="Sample controls"><span class="st-tag">Sample</span><span class="st-step">Step 1 of 7: Onboarding</span><button type="button" class="st-theme" data-act="theme">Light or dark</button></div></header>' +
      '<main class="st-panel" id="stage-main"><div class="st-head"><div><h1></h1><p class="st-sub">' + esc(O.sub) + '</p></div><a class="btn quiet" href="#/today">Skip for now</a></div><div class="st-gap" aria-hidden="true"></div><div class="flow-stage"></div></main></div>';
    logEl = root.querySelector('.st-lines'); stepEl = root.querySelector('.flow-stage'); headEl = root.querySelector('h1');
    stepEl.addEventListener('click', onClick); stepEl.addEventListener('input', onInput); stepEl.addEventListener('change', onChange); stepEl.addEventListener('keydown', onKey);
    new ResizeObserver(placeOrb).observe(stepEl);
    Orbit.mount(root, root.querySelector('.st-view'), root.querySelector('canvas'));
  }
  function open() {
    if (!stepEl.children.length) show(0);
    Orbit.open();
    // Left halfway through the build, it picks up where it can: at the results.
    if (FLOW[step] === 'build') show(FLOW.indexOf('ready'));
  }
  function close() { stop(); Orbit.close(); }
  function restart() {
    stop(); run += 1; queue = Promise.resolve(); lastLine = ''; lastPart = ''; logEl.innerHTML = ''; told.sell = []; told.buys = [];
    const open = !root.hidden; Orbit.reset(); answers = fresh(); step = 0; stepEl.innerHTML = '';
    if (open) { show(0); Orbit.open(); }
  }
  return { mount: mount, open: open, close: close, restart: restart, recolour: Orbit.recolour };
})();
