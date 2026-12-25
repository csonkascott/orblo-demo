// Orblo sample: the orbital map behind the onboarding, as the app draws it. One canvas, the same scene every time.
// All of it is decoration: it takes no clicks, is hidden from screen readers, and holds still with reduced motion or
// ?still. The points stand for nothing, except the few that carry a name: those are the answers given on this page.
window.OrbitMap = (function () {
'use strict';
const TAU = Math.PI * 2;
const ORBIT_CLUSTERS = [
  { id: 'site', label: 'your site/', tint: 'teal' },
  { id: 'sell', label: 'what you sell/', tint: 'ocean' },
  { id: 'buys', label: 'who buys/', tint: 'dusk' },
  { id: 'fits', label: 'good fits/', tint: 'teal' },
];
/** Every duration the map uses, in one place. */
const M = { orbitSeconds: 90, hubSeconds: 220, travelMs: 1800, trailMs: 900, breathMs: 4000, swellMs: 900, ringLightMs: 1400, growMs: 900, gatherMs: 2600, typeMs: 28 };
const ORIGIN = { x: 0, y: 0, z: 0 };
const SATELLITES = 6;
const PER_CLUSTER = 110;
const CAMERA = 2.5;
const PITCH = 0.3;
function clamp01(t) {
  return Math.min(1, Math.max(0, t));
}
/** Fast at first, then settling. */
function easeOut(t) {
  return 1 - Math.pow(1 - clamp01(t), 4);
}
function easeInOut(t) {
  const k = clamp01(t);
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}
function lerp3(a, b, k) {
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
}
/** A point on a ring: a circle of radius r around a centre, tipped about the x axis and then the z axis. */
function ringPoint(ring, angle, centre, scale = 1) {
  const x = Math.cos(angle) * ring.r * scale;
  const z = Math.sin(angle) * ring.r * scale;
  const y1 = -z * Math.sin(ring.tiltX);
  const z1 = z * Math.cos(ring.tiltX);
  return { x: centre.x + x * Math.cos(ring.tiltZ) - y1 * Math.sin(ring.tiltZ), y: centre.y + x * Math.sin(ring.tiltZ) + y1 * Math.cos(ring.tiltZ), z: centre.z + z1 };
}
/**
* The whole scene, the same every time for a seed. Two large rings, a cluster orb a quarter turn apart on them, six
* satellites on each cluster's own ring, a cloud of small points around each on orbits tipped every which way, and a
* few still stars for depth.
*/
function makeScene(seed = 7) {
  let state = seed;
  const rand = () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296;
  const rings = [
    { r: 0.62, tiltX: 0.9, tiltZ: 0.14 },
    { r: 0.95, tiltX: -0.72, tiltZ: -0.2 },
  ];
  const hubs = [];
  const nodes = [];
  ORBIT_CLUSTERS.forEach((cluster, at) => {
    hubs.push({
      cluster: cluster.id,
      tint: cluster.tint,
      label: cluster.label,
      ring: rings[at % 2],
      phase: 0.5 + (at / ORBIT_CLUSTERS.length) * TAU,
      size: 3.6 + at * 0.25,
      own: { r: 0.25 + rand() * 0.05, tiltX: 0.95 + (rand() - 0.5) * 0.5, tiltZ: (rand() - 0.5) * 0.9 },
    });
    for (let n = 0; n < PER_CLUSTER; n += 1) {
      const sat = n < SATELLITES;
      nodes.push({
        cluster: cluster.id,
        order: n,
        phase: sat ? (n / SATELLITES) * TAU + rand() * 0.5 : rand() * TAU,
        period: sat ? 16 + rand() * 11 : 40 + rand() * 70,
        reach: sat ? 0.88 + rand() * 0.26 : 1,
        spec: sat ? null : { r: 0.05 + Math.pow(rand(), 0.8) * 0.4, tiltX: rand() * Math.PI, tiltZ: (rand() - 0.5) * Math.PI },
        size: sat ? 1.6 + rand() * 1.1 : 0.5 + Math.pow(rand(), 2.2) * 1.5,
        tinted: sat || rand() < 0.3,
      });
    }
  });
  const stars = [];
  for (let n = 0; n < 40; n += 1)
    stars.push({ x: (rand() - 0.5) * 3.4, y: (rand() - 0.5) * 2.2, z: (rand() - 0.5) * 3.4, size: 0.35 + rand() * 0.4, alpha: 0.1 + rand() * 0.18 });
  return { rings, hubs, nodes, stars };
}
/** Where a cluster orb is at a time (in seconds of scene time). All four turn at one pace, so each keeps its own space. */
function hubAt(hub, seconds) {
  return ringPoint(hub.ring, hub.phase + (seconds / M.hubSeconds) * TAU, ORIGIN);
}
/**
* Where good fits comes to rest once everything gathers: in front of the middle of the map, toward the viewer, however
* far the view has turned. So it is always the same size when the ready screen shows.
*/
function gatherPoint(angle) {
  return { x: -0.6 * Math.sin(angle), y: 0, z: -0.6 * Math.cos(angle) };
}
/** How many of a cluster's points show for a share of its answers, from 0 to 1. The satellites always do. */
function shownPoints(share) {
  return share <= 0 ? 0 : Math.max(SATELLITES, Math.round(PER_CLUSTER * clamp01(share)));
}
/**
* A point in the scene, on the screen. The camera sits close and looks a little down, so near points loom and far ones
* fall away. On a wide screen the system fills the right half. On a narrow one it sits in the band at centreY. Zoom
* spreads it from that anchor, for the ready screen where good fits fills the middle of the stage.
*/
function project(point, view) {
  const cos = Math.cos(view.angle);
  const sin = Math.sin(view.angle);
  const x = point.x * cos - point.z * sin;
  const z0 = point.x * sin + point.z * cos;
  const y = point.y * Math.cos(PITCH) - z0 * Math.sin(PITCH);
  const z = point.y * Math.sin(PITCH) + z0 * Math.cos(PITCH);
  const scale = (view.compact ? Math.min(view.w * 0.3, 132) : Math.min(view.w * 0.2, view.h * 0.34)) * (view.zoom ?? 1);
  const depth = CAMERA / (CAMERA + z);
  return { x: (view.compact ? view.w * 0.5 : view.w * 0.715) + x * scale * depth + view.shiftX, y: view.centreY + y * scale * depth + view.shiftY, depth, z };
}
/** How full a cluster is: nothing before Orb reaches it, about a third when it does, and all of it when every answer is in. */
function clusterShare(reached, answered, total) {
  if (!reached)
    return 0;
  return 0.35 + 0.65 * (total > 0 ? clamp01(answered / total) : 0);
}
/**
* The deep field behind everything: small motes spread over the whole stage, the same every time for a seed. x and y
* are shares of the stage, depth says how far a mote moves when the view shifts (near ones move most), and phase and
* pace make each one glimmer in its own time. They stand for nothing.
*/
function makeField(count = 220, seed = 19) {
  let state = seed;
  const rand = () => (state = (state * 1664525 + 1013904223) >>> 0) / 4294967296;
  const motes = [];
  for (let n = 0; n < count; n += 1) {
    const depth = 0.15 + Math.pow(rand(), 1.6) * 0.85;
    motes.push({ x: rand(), y: rand(), depth, size: 0.5 + depth * 1.5, alpha: 0.12 + depth * 0.4, phase: rand() * TAU, pace: 0.3 + rand() * 0.9 });
  }
  return motes;
}
/** A name short enough to sit beside an orb: whole when it fits, else cut at a word with three dots. */
function orbName(text, max = 28) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max)
    return clean;
  const cut = clean.slice(0, max - 3);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).trimEnd()}...`;
}

/** The band the phone layout leaves for the map at its tallest. A shorter band draws the map smaller, so it stays in it. */
const BAND_FULL = 176;
/** On the ready screen good fits fills the middle of the stage, behind the words: this much larger than while building. */
const READY_ZOOM = 1.6;
/** On a phone good fits is the one cluster left in the band once everything gathers, so it grows into the room. */
const BAND_GATHER_ZOOM = 1.35;
/** While a part is in hand the view leans in on its cluster: this much closer, and this share of the way to the middle. */
const LEAN_ZOOM = 1.34;
const LEAN_PULL = 0.68;
/** How many of a cluster's orbs carry one of the person's answers as a name. */
const NAMED = 3;
/** The opening: the field, the rings and Orb arrive over this long. */
const OPEN_MS = 1800;
const RIPPLE_MS = 1300;
/** A pick also throws a few sparks from its cluster orb: this many, for this long. */
const SPARKS = 16;
const SPARK_LIFE_MS = 1100;
/** A new part is named once, large and faint, low on the open side of the stage, for this long. */
const PART_MS = 2600;
function rgbOf(value, fallback) {
  const hex = value.trim().replace('#', '');
  if (hex.length !== 6)
    return fallback;
  const parts = [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return parts.some((part) => Number.isNaN(part)) ? fallback : parts;
}
const rgba = (rgb, a) => `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp01(a)})`;
const mix = (rgb, to, k) => [0, 1, 2].map((i) => Math.round(rgb[i] + (to[i] - rgb[i]) * k));
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// What the onboarding tells the map: how full each cluster is, where Orb goes, the answers to name, the part in hand.
const zero = () => ({ site: 0, sell: 0, buys: 0, fits: 0 });
const fresh = () => ({ shares: zero(), orb: 'centre', gather: false, pulse: zero(), names: { sell: [], buys: [] }, part: null, ready: false });
let state = fresh();
// Where the map last drew each cluster orb, inside its own box, so a light can fly from a choice to its cluster.
const spots = new Map();
// A light on its way to a cluster, by when it set off. The map holds that cluster's new orb and name back until it
// lands, so the answer arrives with its light and not before it. A light that never lands lets go on its own.
const flights = new Map();
const FLIGHT_LIMIT_MS = 1600;
const signal = {
  get: () => state,
  mark(id, x, y) { spots.set(id, { x, y }); },
  fly(id) { flights.set(id, performance.now()); },
  inFlight(id, now) { const since = flights.get(id); return since !== undefined && now - since < FLIGHT_LIMIT_MS; },
};
const held = /[?&]still\b/.test(location.search);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const still = () => held || reduced.matches;

function makeStage(root, box, el) {
  const ctx = el.getContext('2d');
  const scene = makeScene();
  const field = makeField();
  const size = { w: 0, h: 0, compact: false, centreY: 0, band: BAND_FULL, clearX: 0, hero: null, readyShown: false };
  let colours = null;
  // What is on stage: when each cluster orb and point appeared, where Orb is going, and the gather.
  const born = new Map();
  const from = new Map();
  const hubPos = new Map();
  const lit = new Map();
  const swell = new Map();
  const light = new Map();
  const glow = new Map();
  const seen = { pulse: { ...signal.get().pulse }, orb: 'centre', gather: false };
  const orb = { from: ORIGIN, ctrl: ORIGIN, to: 'centre', start: 0, dur: 1, at: ORIGIN, trail: [] };
  let gatherAt = null;
  // The view leans toward the part in hand and follows the pointer a little, so the map is a place and not a picture.
  const cam = { x: 0, y: 0, zoom: 1 };
  const rest = { x: 0, y: 0, set: false };
  const pointer = { x: 0, y: 0, wantX: 0, wantY: 0 };
  const ripples = [];
  const title = { name: '', line: '', at: -1 };
  let nova = false;
  const sparks = [];
  const named = new Map();
  // Each name's side of its orb and how far it shows, so a name that loses its room fades instead of blinking.
  const tagLook = new Map();
  const names = { sell: signal.get().names.sell, buys: signal.get().names.buys };
  let openedAt = null;
  let angle = 0.6;
  let seconds = 0;
  let last = performance.now();
  let ringGlow = 0;
  // 0 while the answers are built, 1 once the ready screen holds good fits in the middle. Eased, so a stage change glides.
  let focus = state.ready ? 1 : 0;
  let frame = 0;
  function readColours() {
    const style = getComputedStyle(root);
    const light = style.getPropertyValue('--orbit-light').trim() === '1';
    colours = {
      ocean: rgbOf(style.getPropertyValue('--orbit-ocean'), [14, 106, 148]),
      teal: rgbOf(style.getPropertyValue('--orbit-teal'), [23, 117, 90]),
      slate: rgbOf(style.getPropertyValue('--orbit-slate'), [93, 107, 119]),
      dusk: rgbOf(style.getPropertyValue('--orbit-dusk'), [90, 95, 199]),
      orb: rgbOf(style.getPropertyValue('--orbit-orb'), [14, 106, 148]),
      white: rgbOf(style.getPropertyValue('--orbit-ink'), [17, 26, 34]),
      ground: rgbOf(style.getPropertyValue('--tide-bg'), [238, 245, 249]),
      muted: style.getPropertyValue('--muted').trim() || '#51606c',
      ink: style.getPropertyValue('--head').trim() || '#111a22',
      light,
      font: getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif',
    };
  }
  function fit() {
    const rect = box.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    size.w = rect.width;
    size.h = rect.height;
    // Setting a canvas's size clears it, so it is only set when it has changed.
    const wide = Math.max(1, Math.round(rect.width * ratio));
    const tall = Math.max(1, Math.round(rect.height * ratio));
    if (el.width !== wide)
      el.width = wide;
    if (el.height !== tall)
      el.height = tall;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    // On a narrow screen the map sits in the gap the page leaves under its title.
    const gap = root.querySelector('.st-gap')?.getBoundingClientRect();
    // The page says which it is by showing the gap or not, so the two never disagree about what counts as narrow.
    size.compact = Boolean(gap && gap.height > 0);
    size.centreY = size.compact && gap ? gap.top - rect.top + gap.height / 2 + 8 : rect.height * 0.52;
    size.band = gap && gap.height > 0 ? gap.height : BAND_FULL;
    // Names are only written where the question card does not cover them.
    const card = root.querySelector('.flow-step')?.getBoundingClientRect();
    size.clearX = card && !size.compact ? card.right - rect.left + 8 : 0;
    // Names keep clear of Orb's log as well.
    const log = root.querySelector('.st-log')?.getBoundingClientRect();
    size.log = log && log.height > 0 ? { x: log.left - rect.left - 6, y: log.top - rect.top, w: Math.min(log.width, 270), h: log.height } : null;
    // On the ready screen good fits has a place of its own: the open space beside the heading, above the cards.
    // Where there is no such space (a narrower screen) it stays the backdrop behind the words.
    const hero = root.querySelector('.ready-hero')?.getBoundingClientRect();
    const grid = root.querySelector('.ready-grid')?.getBoundingClientRect();
    // The stage is what scrolls here, so the grid is measured from the top of what it holds.
    const stageTop = root.getBoundingClientRect().top - root.scrollTop;
    const room = hero && grid ? { left: hero.right - rect.left + 32, right: rect.width - 24, top: 56, bottom: grid.top - stageTop - 16 } : null;
    size.hero = null;
    size.readyShown = Boolean(hero);
    if (room && !size.compact && room.right - room.left >= 320 && room.bottom - room.top >= 220) {
      const reach = Math.min((room.right - room.left) / 2, (room.bottom - room.top) / 2) * 0.8;
      size.hero = { x: (room.left + room.right) / 2, y: (room.top + room.bottom) / 2, zoom: Math.max(0.9, Math.min(READY_ZOOM, reach / (Math.min(rect.width * 0.2, rect.height * 0.34) * 0.6))) };
    }
    if (gap)
      box.style.setProperty('--orbit-gap-top', `${Math.round(gap.top - rect.top)}px`);
  }
  function dock(id) {
    if (id === 'centre')
      return ORIGIN;
    const at = hubPos.get(id) ?? ORIGIN;
    const out = Math.hypot(at.x, at.z) || 1;
    return { x: at.x + (at.x / out) * 0.1, y: at.y - 0.1, z: at.z + (at.z / out) * 0.1 };
  }
  /** What the screens said since the last frame: clusters to grow, a pick to mark, somewhere for Orb to go, the gather. */
  function follow(now, quiet) {
    const want = signal.get();
    for (const hub of scene.hubs) {
      const count = shownPoints(want.shares[hub.cluster]);
      if (count === 0)
        continue;
      // A light is still on its way here: what it brings grows once it lands.
      if (signal.inFlight(hub.cluster, now))
        continue;
      if (!born.has(hub.cluster)) {
        born.set(hub.cluster, now);
        from.set(hub.cluster, { ...orb.at });
      }
      const start = Math.max(now, born.get(hub.cluster) + M.growMs * 0.55);
      for (const node of scene.nodes) {
        if (node.cluster !== hub.cluster || node.order >= count)
          continue;
        const key = `${node.cluster}:${node.order}`;
        if (!born.has(key))
          born.set(key, start + (node.order < 6 ? node.order * 90 : 300 + node.order * 10));
      }
      if (want.pulse[hub.cluster] !== seen.pulse[hub.cluster]) {
        seen.pulse[hub.cluster] = want.pulse[hub.cluster];
        if (!quiet) {
          swell.set(hub.cluster, now);
          light.set(hub.cluster, now);
          ripples.push({ cluster: hub.cluster, at: now, scale: 1 });
          for (let n = 0; n < SPARKS; n += 1)
            sparks.push({ cluster: hub.cluster, at: now, turn: (n / SPARKS) * TAU + Math.random() * 0.5, reach: 38 + Math.random() * 74, size: 1.1 + Math.random() * 1.5 });
        }
      }
    }
    if (want.orb !== seen.orb) {
      seen.orb = want.orb;
      const to = dock(want.orb);
      const mid = lerp3(orb.at, to, 0.5);
      const out = Math.hypot(mid.x, mid.z) || 1;
      // The arc: a control point pushed outward from the centre and upward, so the path bows like a transfer orbit.
      orb.from = orb.at;
      orb.ctrl = { x: mid.x + (mid.x / out) * 0.34, y: mid.y - 0.3, z: mid.z + (mid.z / out) * 0.34 };
      orb.to = want.orb;
      orb.start = now;
      orb.dur = quiet ? 1 : M.travelMs;
    }
    if (want.gather !== seen.gather) {
      seen.gather = want.gather;
      gatherAt = want.gather ? now : null;
      nova = false;
    }
    // A new part is named once as Orb sets off for it. The first part is not: the page has just said it.
    const partName = want.part?.name ?? '';
    if (partName !== title.name) {
      const first = title.name === '';
      title.name = partName;
      title.line = want.part ? `Part ${want.part.at} of ${want.part.of}` : '';
      title.at = partName && !first && !quiet ? now : -1;
    }
  }
  function star(p, radius, rgb, alpha, bloom) {
    if (!colours || alpha <= 0.01 || radius <= 0.05)
      return;
    if (radius > 0.9) {
      const halo = ctx.createRadialGradient(p.x, p.y, radius * 0.6, p.x, p.y, radius * 3);
      halo.addColorStop(0, rgba(rgb, (colours.light ? 0.26 : 0.34) * alpha * bloom));
      halo.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius * 3, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = rgba(colours.light ? rgb : mix(rgb, [255, 255, 255], 0.55), alpha);
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, TAU);
    ctx.fill();
    // On the pale stage a larger orb is a bead of coloured glass: a small light off centre, so it reads as lit and not as a dark dot.
    if (colours.light && radius > 2) {
      ctx.fillStyle = rgba([255, 255, 255], 0.55 * alpha);
      ctx.beginPath();
      ctx.arc(p.x - radius * 0.3, p.y - radius * 0.32, radius * 0.34, 0, TAU);
      ctx.fill();
    }
  }
  /** A thin tilted ring, fainter toward the back, a little brighter where glow or a travelling light says so. */
  function ring(spec, centre, at, base, show, warm, lightAt, rgb) {
    if (!colours || show <= 0.02)
      return;
    const steps = 72;
    let before = project(ringPoint(spec, 0, centre), at);
    for (let i = 1; i <= steps; i += 1) {
      const turn = (i / steps) * TAU;
      const next = project(ringPoint(spec, turn, centre), at);
      const front = clamp01((next.depth - 0.72) / 0.5);
      ctx.strokeStyle = rgba(rgb ?? colours.slate, (base * (0.25 + 0.75 * front) + warm * 0.3 * (0.4 + 0.6 * front)) * show);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(before.x, before.y);
      ctx.lineTo(next.x, next.y);
      ctx.stroke();
      if (lightAt >= 0) {
        const away = Math.abs(((turn - lightAt + Math.PI * 3) % TAU) - Math.PI);
        const near = Math.max(0, 1 - away / 0.7);
        if (near > 0) {
          ctx.strokeStyle = rgba(rgb ?? colours.ocean, 0.9 * near * show);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(before.x, before.y);
          ctx.lineTo(next.x, next.y);
          ctx.stroke();
        }
      }
      before = next;
    }
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (document.hidden || size.w < 2 || !colours) {
      last = now;
      return;
    }
    const quiet = still();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const compact = size.compact;
    const pace = quiet ? 0 : compact ? 0.7 : 1;
    angle += (TAU / M.orbitSeconds) * dt * pace;
    seconds += dt * pace;
    const gather = gatherAt === null ? 0 : quiet ? 1 : easeInOut((now - gatherAt) / M.gatherMs);
    const grown = (key) => {
      const at = born.get(key);
      if (at === undefined)
        return 0;
      // Under reduced motion a point is simply there: no growing, and no waiting for its turn.
      if (quiet)
        return 1;
      return now < at ? 0 : easeOut((now - at) / M.growMs);
    };
    // The server says ready as soon as the answers are saved, while the build is still on screen. Good fits only
    // moves to its place beside the heading once the ready screen is there, and glides to it, slowing as it arrives.
    const wantFocus = !compact && state.ready && size.readyShown ? 1 : 0;
    focus = quiet ? wantFocus : focus + Math.max(-dt / 0.45, Math.min(dt / 0.45, wantFocus - focus));
    const centred = gather * easeOut(focus);
    if (openedAt === null)
      openedAt = now;
    const open = quiet ? 1 : easeOut((now - openedAt) / OPEN_MS);
    const ease = quiet ? 1 : 1 - Math.exp(-dt * 4.5);
    pointer.x = quiet || compact ? 0 : pointer.x + (pointer.wantX - pointer.x) * (1 - Math.exp(-dt * 4));
    pointer.y = quiet || compact ? 0 : pointer.y + (pointer.wantY - pointer.y) * (1 - Math.exp(-dt * 4));
    const leaning = gatherAt === null && seen.orb !== 'centre' && born.has(seen.orb);
    cam.zoom += ((leaning && !compact ? LEAN_ZOOM : 1) - cam.zoom) * ease;
    const zoom = (1 + ((size.hero?.zoom ?? READY_ZOOM) - 1) * centred) * (compact ? Math.min(1, size.band / BAND_FULL) * (1 + (BAND_GATHER_ZOOM - 1) * gather) : cam.zoom);
    const at = { w: size.w, h: size.h, compact, angle: angle + pointer.x * 0.1, centreY: size.centreY, shiftX: 0, shiftY: 0, zoom };
    // Orb first: on its arc, or resting beside the orb it travelled to. Cluster orbs are born from where it is.
    const shows = new Map();
    for (const hub of scene.hubs) {
      const show = grown(hub.cluster);
      shows.set(hub.cluster, show);
      // Good fits comes to the near side of the map as everything gathers. Left on its orbit it would end up large
      // or small depending on how long the person took to answer.
      const home = hub.cluster === 'fits' ? lerp3(hubAt(hub, seconds), gatherPoint(at.angle), gather) : hubAt(hub, seconds);
      hubPos.set(hub.cluster, lerp3(from.get(hub.cluster) ?? ORIGIN, home, show));
    }
    follow(now, quiet);
    // Lean in: the cluster in hand is drawn part of the way to the middle of the open side of the stage.
    // The view aims at where the cluster of the part in hand will be, not where it is while it grows into place,
    // so a part change settles in about a second.
    const handHub = leaning && seen.orb !== 'centre' ? scene.hubs.find((hub) => hub.cluster === seen.orb) : undefined;
    const inHand = handHub ? project(hubAt(handHub, seconds), at) : null;
    // On a narrow screen the band is short, so the cluster in hand is brought almost all the way to its middle.
    const pull = compact ? 0.88 : LEAN_PULL;
    cam.x += ((inHand ? (size.w * (compact ? 0.5 : 0.715) - inHand.x) * pull : 0) - cam.x) * ease;
    cam.y += ((inHand ? (size.centreY - (compact ? 8 : 0) - inHand.y) * (compact ? pull : LEAN_PULL) : 0) - cam.y) * ease;
    at.shiftX = cam.x - pointer.x * 10;
    at.shiftY = cam.y - pointer.y * 8;
    const fitsHub = scene.hubs[3];
    const fitsAt = hubPos.get('fits') ?? ORIGIN;
    // The view follows the gather, so the good fits cluster ends where there is room for it and not wherever its
    // orbit left it: the middle of the band on a narrow screen, the middle of the right half while the results are
    // built, and on the ready screen the middle of the stage, larger, as the backdrop the words sit in front of.
    if (gather > 0) {
      const raw = project(fitsAt, at);
      const side = { x: size.w * 0.715, y: size.h * 0.46 };
      const place = size.hero ?? { x: size.w * 0.5, y: size.h * 0.5 };
      // While a solid card is on the stage (the build), good fits stays in the open side and never slides behind it.
      if (size.clearX > 0)
        side.x = Math.max(side.x, (size.clearX + size.w) / 2);
      const goal = compact ? { x: size.w * 0.5, y: size.centreY } : wantFocus ? place : side;
      // Where good fits rests follows that goal, so when the screen under it changes (the build card for the ready
      // cards) it glides straight there and never steps.
      const chase = quiet || !rest.set ? 1 : 1 - Math.exp(-dt * 6);
      rest.x += (goal.x - rest.x) * chase;
      rest.y += (goal.y - rest.y) * chase;
      rest.set = true;
      at.shiftX += (rest.x - raw.x) * gather;
      at.shiftY += (rest.y - raw.y) * gather;
    }
    else
      rest.set = false;
    const others = compact ? 1 - gather : 1;
    // Under reduced motion a trip, a swell or a ring light already under way ends at once.
    const travel = quiet ? 1 : clamp01((now - orb.start) / orb.dur);
    if (quiet) {
      orb.trail = [];
      swell.clear();
      light.clear();
    }
    const k = easeInOut(travel);
    const u = 1 - k;
    const to = dock(orb.to);
    orb.at = { x: u * u * orb.from.x + 2 * u * k * orb.ctrl.x + k * k * to.x, y: u * u * orb.from.y + 2 * u * k * orb.ctrl.y + k * k * to.y, z: u * u * orb.from.z + 2 * u * k * orb.ctrl.z + k * k * to.z };
    const o = project(orb.at, at);
    const breath = quiet ? 0 : Math.sin((now / M.breathMs) * TAU);
    if (!quiet && travel < 1)
      orb.trail.push({ ...orb.at, born: now });
    orb.trail = orb.trail.filter((dot) => now - dot.born < M.trailMs);
    ctx.clearRect(0, 0, size.w, size.h);
    // The deep field: motes over the whole stage. Near ones slide further than far ones when the view moves, and
    // each glimmers in its own time. On a narrow screen the map is a short band, so there is no field.
    // On a narrow screen the field is thinner, and it lags behind the page as it scrolls, so it reads as far away.
    const scrolled = compact && !quiet ? root.scrollTop : 0;
    {
      for (let n = 0; n < field.length; n += compact ? 2 : 1) {
        const mote = field[n];
        const slide = mote.depth * 26;
        const x = (((mote.x * size.w + (cam.x * 0.18 - pointer.x * slide)) % size.w) + size.w) % size.w;
        const y = (((mote.y * size.h + (cam.y * 0.18 - pointer.y * slide) - seconds * mote.depth * 1.4 + scrolled * (1 - mote.depth) * 0.35) % size.h) + size.h) % size.h;
        const glim = 0.7 + 0.3 * Math.sin(seconds * mote.pace + mote.phase);
        ctx.fillStyle = rgba(mote.depth > 0.7 ? colours.ocean : colours.white, mote.alpha * glim * open * (colours.light ? 0.8 : 1));
        ctx.beginPath();
        ctx.arc(x, y, mote.size, 0, TAU);
        ctx.fill();
      }
    }
    // A wide soft pool of light under the system, so the orbs sit in water and not on a flat page.
    if (!compact) {
      const pool = project(ORIGIN, at);
      const reach = Math.min(size.w * 0.34, size.h * 0.62);
      const water = ctx.createRadialGradient(pool.x, pool.y, 0, pool.x, pool.y, reach);
      water.addColorStop(0, rgba(colours.ocean, colours.light ? 0.1 : 0.13));
      water.addColorStop(0.5, rgba(colours.teal, colours.light ? 0.035 : 0.05));
      water.addColorStop(1, rgba(colours.ocean, 0));
      ctx.fillStyle = water;
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, reach, 0, TAU);
      ctx.fill();
    }
    for (const dot of scene.stars) {
      const p = project(dot, at);
      ctx.fillStyle = rgba(colours.white, dot.alpha * Math.min(1, p.depth));
      ctx.beginPath();
      ctx.arc(p.x, p.y, dot.size, 0, TAU);
      ctx.fill();
    }
    // Rings: a quiet layer. They warm up near Orb and where a choice was just made.
    ringGlow = quiet ? 0 : travel < 1 ? Math.min(1, ringGlow + dt * 1.6) : Math.max(0, ringGlow - dt * 0.6);
    for (const spec of scene.rings)
      ring(spec, ORIGIN, at, colours.light ? 0.18 : 0.14, others * open, ringGlow, -1);
    for (const hub of scene.hubs) {
      const centre = hubPos.get(hub.cluster) ?? ORIGIN;
      const p = project(centre, at);
      const close = Math.max(0, 1 - Math.hypot(p.x - o.x, p.y - o.y) / 150);
      const warm = quiet ? close : Math.max((glow.get(hub.cluster) ?? 0) - dt * 0.5, close);
      glow.set(hub.cluster, warm);
      const since = light.has(hub.cluster) ? (now - light.get(hub.cluster)) / M.ringLightMs : -1;
      const show = (shows.get(hub.cluster) ?? 0) * (hub.cluster === 'fits' ? 1 : (1 - 0.8 * gather) * others);
      const hue = colours[hub.tint];
      // Each cluster sits in a soft cloud of its own colour, brighter for the part in hand: the stage has more than one light.
      if (show > 0.02) {
        const inHandNow = seen.orb === hub.cluster ? 1 : 0.55;
        const reach = (compact ? 54 : 150) * p.depth * zoom;
        const cloud = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, reach);
        cloud.addColorStop(0, rgba(hue, (colours.light ? 0.2 : 0.3) * show * inHandNow * (1 + warm * 0.5)));
        cloud.addColorStop(0.5, rgba(hue, (colours.light ? 0.07 : 0.1) * show * inHandNow));
        cloud.addColorStop(1, rgba(hue, 0));
        ctx.fillStyle = cloud;
        ctx.beginPath();
        ctx.arc(p.x, p.y, reach, 0, TAU);
        ctx.fill();
      }
      ring(hub.own, centre, at, (colours.light ? 0.3 : 0.24) * (compact ? 0.5 : 1), show, warm, since >= 0 && since < 1 ? easeOut(since) * TAU + hub.phase : -1, hue);
    }
    // The finale: when everything has gathered on good fits, one wide burst leaves it. Once per gather.
    if (!nova && !quiet && gatherAt !== null && gather > 0.97) {
      nova = true;
      for (const scale of [1.6, 2.6, 3.8])
        ripples.push({ cluster: 'fits', at: now + (scale - 1.6) * 90, scale: compact ? scale * 0.4 : scale });
      const burst = compact ? 22 : 44;
      for (let n = 0; n < burst; n += 1)
        sparks.push({ cluster: 'fits', at: now, turn: (n / burst) * TAU + Math.random() * 0.4, reach: compact ? 26 + Math.random() * 60 : 90 + Math.random() * 240, size: 1.2 + Math.random() * (compact ? 1.2 : 2) });
    }
    // The name of a new part, behind everything that moves: it rises a little, holds, and fades.
    if (quiet)
      title.at = -1;
    if (!compact && title.at >= 0 && now - title.at < PART_MS) {
      const age = (now - title.at) / PART_MS;
      const shown = Math.min(1, age / 0.14) * (age > 0.62 ? 1 - (age - 0.62) / 0.38 : 1);
      const x = size.w * 0.715;
      const y = size.h * 0.86 - easeOut(age) * 12;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = colours.ink;
      ctx.globalAlpha = shown * (colours.light ? 0.2 : 0.26);
      ctx.font = `600 ${Math.round(Math.min(56, Math.max(34, size.w * 0.034)))}px ${colours.font}`;
      ctx.fillText(title.name, x, y);
      ctx.globalAlpha = shown * 0.7;
      ctx.fillStyle = colours.muted;
      ctx.font = `600 12px ${colours.font}`;
      ctx.fillText(title.line, x, y - Math.min(56, Math.max(34, size.w * 0.034)) - 6);
      ctx.globalAlpha = 1;
      ctx.textAlign = 'start';
    }
    // A pick lands like a drop on water: two rings spread from the cluster orb, lying flat on the tide, and fade.
    for (let n = ripples.length - 1; n >= 0; n -= 1)
      if (quiet || now - ripples[n].at > RIPPLE_MS + 220)
        ripples.splice(n, 1);
    for (const drop of ripples) {
      const c = project(hubPos.get(drop.cluster) ?? ORIGIN, at);
      for (const wait of [0, 220]) {
        const age = (now - drop.at - wait) / RIPPLE_MS;
        if (age <= 0 || age >= 1)
          continue;
        const reach = (10 + easeOut(age) * 84) * c.depth * drop.scale;
        ctx.strokeStyle = rgba(colours.orb, 0.8 * (1 - age) ** 2);
        ctx.lineWidth = 2 * (1 - age) + 0.4;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, reach, reach * 0.42, -0.12, 0, TAU);
        ctx.stroke();
      }
    }
    for (let n = sparks.length - 1; n >= 0; n -= 1)
      if (quiet || now - sparks[n].at > SPARK_LIFE_MS)
        sparks.splice(n, 1);
    for (const spark of sparks) {
      const c = project(hubPos.get(spark.cluster) ?? ORIGIN, at);
      const age = (now - spark.at) / SPARK_LIFE_MS;
      const out = easeOut(age) * spark.reach * c.depth;
      const hue = colours[ORBIT_CLUSTERS.find((entry) => entry.id === spark.cluster).tint];
      ctx.fillStyle = rgba(colours.light ? hue : mix(hue, [255, 255, 255], 0.5), (1 - age) ** 1.5);
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(spark.turn) * out, c.y + Math.sin(spark.turn) * out * 0.7 + age * age * 14, spark.size * (1 - age * 0.6), 0, TAU);
      ctx.fill();
    }
    // The opening: one wide ring leaves Orb as the stage wakes.
    if (open < 1) {
      ctx.strokeStyle = rgba(colours.orb, 0.4 * (1 - open));
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 12 + open * Math.min(size.w, size.h) * (compact ? 0.3 : 0.36), 0, TAU);
      ctx.stroke();
    }
    // On the ready screen a wide soft light sits behind good fits, so the bundle reads as the centre of the stage.
    if (centred > 0.01) {
      const c = project(fitsAt, at);
      const reach = Math.min(size.w, size.h) * 0.42;
      const wash = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, reach);
      wash.addColorStop(0, rgba(colours.teal, (colours.light ? 0.12 : 0.16) * centred));
      wash.addColorStop(0.45, rgba(colours.ocean, (colours.light ? 0.05 : 0.07) * centred));
      wash.addColorStop(1, rgba(colours.ocean, 0));
      ctx.fillStyle = wash;
      ctx.beginPath();
      ctx.arc(c.x, c.y, reach, 0, TAU);
      ctx.fill();
    }
    for (const dot of orb.trail) {
      const p = project(dot, at);
      const age = (now - dot.born) / M.trailMs;
      ctx.fillStyle = rgba(colours.orb, 0.75 * (1 - age) ** 2);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.8 * (1 - age * 0.7) * p.depth, 0, TAU);
      ctx.fill();
    }
    const drawn = [];
    for (const hub of scene.hubs) {
      const show = shows.get(hub.cluster) ?? 0;
      if (show > 0.02)
        drawn.push({ key: hub.cluster, cluster: hub.cluster, hub: true, order: -1, size: hub.size, tinted: true, show, p: project(hubPos.get(hub.cluster) ?? ORIGIN, at) });
    }
    for (const node of scene.nodes) {
      if (compact && node.order >= 6 && node.order % 2 === 1)
        continue;
      const key = `${node.cluster}:${node.order}`;
      const show = grown(key);
      if (show <= 0.02)
        continue;
      const hub = scene.hubs.find((item) => item.cluster === node.cluster);
      const centre = hubPos.get(node.cluster) ?? ORIGIN;
      // The gather: points turn faster and wind inward, leaving their own cluster for the good fits orb.
      const pull = node.cluster === 'fits' ? 0 : gather;
      const turn = node.phase + (seconds / node.period) * TAU + pull * pull * 9;
      const own = ringPoint(node.spec ?? hub.own, turn, centre, node.reach * show * (1 - 0.45 * pull));
      const toward = ringPoint(node.spec ?? fitsHub.own, turn, fitsAt, node.reach * (compact ? 1.5 : 0.62));
      drawn.push({ key, cluster: node.cluster, hub: false, order: node.order, size: node.size, tinted: node.tinted, show, p: project(lerp3(own, toward, pull), at) });
    }
    drawn.sort((one, two) => two.p.z - one.p.z);
    // On the deep ocean light adds to light, so crowded points bloom. On the pale tide colour would wash out, so it does not.
    if (!colours.light && !compact && gather < 0.5)
      ctx.globalCompositeOperation = 'lighter';
    const radii = new Map();
    // The person's newest answers name the first few orbs of their cluster. An answer keeps its orb as more come in.
    // A name waits for the light that brings it.
    const latest = signal.get().names;
    if (!signal.inFlight('sell', now))
      names.sell = latest.sell;
    if (!signal.inFlight('buys', now))
      names.buys = latest.buys;
    const nameOf = (cluster, order) => {
      const list = cluster === 'sell' ? names.sell : cluster === 'buys' ? names.buys : null;
      if (!list || order < 0 || order >= NAMED)
        return null;
      // A narrow screen has room for one name: the newest answer of the part in hand.
      if (compact)
        return cluster === seen.orb && list.length > 0 && (list.length - 1) % NAMED === order ? list[list.length - 1] : null;
      for (let n = list.length - 1; n >= Math.max(0, list.length - NAMED); n -= 1)
        if (n % NAMED === order)
          return list[n];
      return null;
    };
    // On a narrow screen words stay inside the band the page leaves for the map, clear of the title and the trail,
    // and points fade out as they reach its end, so none lies over the words under it.
    // While good fits glides to a band that has moved, the band goes with it, so its name does not hop on the way.
    const bandAt = (rest.set ? rest.y : size.centreY) - 8;
    const bandTop = compact ? bandAt - size.band / 2 : -Infinity;
    const bandEnd = compact ? bandAt + size.band / 2 : Infinity;
    const tags = [];
    for (const item of drawn) {
      const cluster = ORBIT_CLUSTERS.find((entry) => entry.id === item.cluster);
      const tint = item.tinted ? colours[cluster.tint] : colours.white;
      const nearOrb = Math.max(0, 1 - Math.hypot(item.p.x - o.x, item.p.y - o.y) / 130);
      const glowing = quiet ? nearOrb : Math.max((lit.get(item.key) ?? 0) - dt * 0.15, nearOrb);
      lit.set(item.key, glowing);
      const isFit = item.cluster === 'fits';
      const picked = item.hub ? swell.get(item.cluster) : undefined;
      const grow = picked !== undefined && now - picked < M.swellMs ? Math.sin(((now - picked) / M.swellMs) * Math.PI) * 0.5 : 0;
      const arrive = item.hub && item.show < 1 ? Math.sin(item.show * Math.PI) * 0.6 : 0;
      const under = clamp01((bandEnd + 2 - item.p.y) / 18) * (compact ? clamp01((item.p.y - bandTop - 4) / 18) : 1);
      const fade = under * (isFit ? 1 : item.hub ? (1 - 0.5 * gather) * others : compact && item.order % 4 !== 0 ? 1 - gather : 1);
      const depthLight = Math.max(0.12, Math.min(1, 0.1 + (item.p.depth - 0.68) * 1.5));
      const name = item.hub ? null : nameOf(item.cluster, item.order);
      const nameKey = name ? `${item.key}:${name}` : '';
      if (name && !named.has(nameKey))
        named.set(nameKey, now);
      const told = name ? (quiet ? 1 : easeOut((now - named.get(nameKey)) / M.growMs)) : 0;
      const radius = (1 + told * 0.7) * item.size * Math.min(2.4, item.p.depth * item.p.depth) * item.show * (1 + grow + arrive + (item.hub && isFit ? gather * (compact ? 0.6 : 1.3) : 0)) * (compact ? (item.hub ? 1.25 : 1.1) : 1) * (isFit ? (colours.light ? Math.sqrt(zoom) : zoom) : 1);
      if (item.hub) {
        radii.set(item.cluster, radius);
        signal.mark(item.cluster, item.p.x, item.p.y);
      }
      // Orb is the light source: a point it passes takes on some of its colour and brightens.
      if (name && told > 0.02) {
        // A named orb is tied to its cluster by one thin line, like a star in a figure.
        // Once everything has gathered the tie runs to good fits, which is where the orb now turns.
        const hubP = project(gather > 0.5 ? fitsAt : (hubPos.get(item.cluster) ?? ORIGIN), at);
        ctx.strokeStyle = rgba(colours.slate, (colours.light ? 0.3 : 0.26) * told * Math.abs(1 - 2 * gather));
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hubP.x, hubP.y);
        ctx.lineTo(item.p.x, item.p.y);
        ctx.stroke();
      }
      if (name)
        tags.push({ text: orbName(name, compact ? 22 : 28), p: item.p, radius, cluster: item.cluster, show: told * item.show });
      star(item.p, radius, mix(tint, colours.orb, Math.max(glowing * 0.6, told * 0.5)), Math.min(1, (depthLight + told * 0.5 + glowing * 0.4 + (isFit ? gather * (compact ? 0.15 : 0.5) : 0)) * fade), 1 + glowing + (item.hub ? 0.6 + arrive * 2 : 0) + (isFit ? gather * (compact ? (item.hub ? 0.8 : 0) : item.hub ? 2.4 : 1) : 0));
    }
    ctx.globalCompositeOperation = 'source-over';
    // Labels go wherever is clear of Orb, the cluster orbs and each other: to the right first, then left, under, over.
    ctx.font = `600 ${compact ? 11 : 12.5}px ${colours.font}`;
    ctx.textBaseline = 'middle';
    const boxes = [{ x: o.x - 20, y: o.y - 20, w: 74, h: 40 }];
    if (size.log)
      boxes.push(size.log);
    const inBand = (candidate) => candidate.y >= bandTop && candidate.y + candidate.h <= bandEnd;
    // On a narrow screen the other clusters fade out in the gather. What cannot be seen takes no room from a name.
    const places = scene.hubs.filter((hub) => (shows.get(hub.cluster) ?? 0) > 0.5 && (hub.cluster === 'fits' || others > 0.05)).map((hub) => ({ hub, p: project(hubPos.get(hub.cluster) ?? ORIGIN, at) }));
    for (const { p } of places)
      boxes.push({ x: p.x - 9, y: p.y - 9, w: 18, h: 18 });
    for (const { hub, p } of places) {
      const tw = ctx.measureText(hub.label).width;
      const gap = (radii.get(hub.cluster) ?? 4) + 10 + (hub.cluster === 'fits' ? gather * (compact ? 30 : 62) : 0);
      const spots = [
        { x: p.x + gap, y: p.y },
        { x: p.x - gap - tw, y: p.y },
        { x: p.x - tw / 2, y: p.y + gap + 8 },
        { x: p.x - tw / 2, y: p.y - gap - 8 },
        { x: p.x + gap, y: p.y + 22 },
        { x: p.x - gap - tw, y: p.y - 22 },
      ];
      const pick = spots.map((spot) => ({ x: spot.x - 4, y: spot.y - 9, w: tw + 8, h: 18 })).find((candidate) => candidate.x > 4 && candidate.x + candidate.w < size.w - 4 && inBand(candidate) && !boxes.some((other) => hit(candidate, other)));
      if (!pick)
        continue;
      boxes.push(pick);
      const isFit = hub.cluster === 'fits';
      ctx.globalAlpha = Math.min(1, ((shows.get(hub.cluster) ?? 0) - 0.5) * 2) * (isFit ? 1 : (1 - 0.4 * gather) * others);
      ctx.fillStyle = (isFit && gather > 0.5) || seen.orb === hub.cluster ? colours.ink : colours.muted;
      ctx.fillText(hub.label, pick.x + 4, pick.y + 9);
    }
    // The named orbs: the person's own words beside them, brightest in the part in hand. They fade as the gather
    // begins and come back around good fits when it is done: the circle, made of what the person said.
    ctx.font = `500 12px ${colours.font}`;
    for (const tag of tags) {
      const tw = ctx.measureText(tag.text).width;
      const right = { x: tag.p.x + tag.radius + 6, y: tag.p.y - 9, w: tw + 8, h: 18 };
      const left = { x: tag.p.x - tag.radius - 14 - tw, y: tag.p.y - 9, w: tw + 8, h: 18 };
      const lookKey = `${tag.cluster}:${tag.text}`;
      const look = tagLook.get(lookKey) ?? { side: 0, alpha: 0 };
      tagLook.set(lookKey, look);
      // A name keeps its side while it has room there. When orbs cross and it has none, it fades out where it
      // was, and only then takes the other side, so it never blinks or jumps across.
      const kept = look.side === 0 ? [right, left] : [left, right];
      const sides = quiet || look.alpha <= 0.01 ? kept : kept.slice(0, 1);
      const pick = sides.find((candidate) => candidate.x > Math.max(4, size.clearX) && candidate.x + candidate.w < size.w - 4 && inBand(candidate) && !boxes.some((other) => hit(candidate, other)));
      const step = quiet ? 1 : dt / 0.22;
      look.alpha = pick ? Math.min(1, look.alpha + step) : Math.max(0, look.alpha - step);
      if (pick) {
        look.side = pick === right ? 0 : 1;
        boxes.push(pick);
      }
      if (look.alpha <= 0.01)
        continue;
      const spot = pick ?? (look.side === 0 ? right : left);
      ctx.globalAlpha = clamp01(tag.show) * look.alpha * (seen.orb === tag.cluster || gather > 0.5 ? 1 : 0.5) * Math.abs(1 - 2 * gather);
      // The words sit on a soft patch of the stage's own colour, so they read over the points behind them.
      ctx.fillStyle = rgba(colours.ground, 0.72);
      ctx.beginPath();
      ctx.roundRect(spot.x, spot.y, spot.w, spot.h, 9);
      ctx.fill();
      ctx.fillStyle = colours.ink;
      ctx.fillText(tag.text, spot.x + 4, spot.y + 9);
    }
    ctx.globalAlpha = 1;
    // Orb: a bright core, a tight glow, and two thin rings around it that breathe. The one accent glow on the screen.
    const core = (compact ? 3.6 : 4.4) * o.depth;
    const halo = ctx.createRadialGradient(o.x, o.y, core * 0.5, o.x, o.y, core * 7.5);
    halo.addColorStop(0, rgba(colours.orb, 0.72 + breath * 0.1));
    halo.addColorStop(1, rgba(colours.orb, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(o.x, o.y, core * 7.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = rgba(colours.light ? colours.orb : mix(colours.orb, [255, 255, 255], 0.7), 1);
    ctx.beginPath();
    ctx.arc(o.x, o.y, core, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = rgba(colours.orb, 0.75);
    ctx.beginPath();
    ctx.arc(o.x, o.y, core * (2.7 + breath * 0.18), 0, TAU);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(colours.orb, 0.28);
    ctx.beginPath();
    ctx.arc(o.x, o.y, core * (3.9 + breath * 0.3), 0, TAU);
    ctx.stroke();
    ctx.font = `600 11px ${colours.font}`;
    ctx.fillStyle = colours.ink;
    ctx.fillText('Orb', o.x + core * 4.6, o.y);
    ctx.textBaseline = 'alphabetic';
  }

  readColours();
  fit();
  const resize = new ResizeObserver(fit);
  // The band moves when the title above it changes size, so the title is watched as well.
  for (const part of [box, root.querySelector('.st-gap'), root.querySelector('.st-head')]) resize.observe(part);
  let refit = 0;
  const swapped = new MutationObserver(() => {
    cancelAnimationFrame(refit);
    refit = requestAnimationFrame(fit);
  });
  swapped.observe(root.querySelector('.st-panel'), { childList: true, subtree: true });
  // It only leans a little with a mouse, never with a finger, and not with reduced motion.
  const onPointer = (event) => {
    if (event.pointerType !== 'mouse') return;
    const rect = box.getBoundingClientRect();
    pointer.wantX = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1));
    pointer.wantY = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1));
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  return {
    play() { cancelAnimationFrame(frame); fit(); readColours(); last = performance.now(); frame = requestAnimationFrame(draw); },
    pause() { cancelAnimationFrame(frame); },
    colours: readColours,
    end() { cancelAnimationFrame(frame); cancelAnimationFrame(refit); resize.disconnect(); swapped.disconnect(); window.removeEventListener('pointermove', onPointer); },
  };
}

let place = null;
let stage = null;
return {
  clamp01, still,
  mount(root, box, canvas) { place = [root, box, canvas]; },
  open() { if (!stage) stage = makeStage(...place); stage.play(); },
  close() { if (stage) stage.pause(); },
  recolour() { if (stage) stage.colours(); },
  /** Where things stand now. Only what is given changes. */
  set(next) { state = { ...state, ...next, shares: { ...state.shares, ...(next.shares ?? {}) } }; },
  /** A light has set off for this cluster: hold its news until pulse says it landed. */
  fly: signal.fly,
  /** A choice was just picked in this cluster, and its light, if any, has landed. */
  pulse(id) { flights.delete(id); state = { ...state, pulse: { ...state.pulse, [id]: state.pulse[id] + 1 } }; },
  /** Where a cluster orb is on the screen now, or null when the map has not drawn it. */
  spot(id) {
    const at = spots.get(id);
    if (!at || !place) return null;
    const box = place[1].getBoundingClientRect();
    return { x: box.left + at.x, y: box.top + at.y };
  },
  /** Back to an empty stage. */
  reset() { if (stage) stage.end(); stage = null; state = fresh(); spots.clear(); flights.clear(); },
};
})();
