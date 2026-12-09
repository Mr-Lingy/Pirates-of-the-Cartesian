/* Pirates of the Cartesian: shared helpers (no dependencies) */
(function (root) {
  'use strict';
  const P = (root.POTC = root.POTC || {});

  /* ---------- seeded randomness ---------- */
  P.ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
  P.randomSeed = function (n) {
    n = n || 4;
    const a = new Uint32Array(n);
    (root.crypto || {}).getRandomValues ? root.crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 4294967296));
    let s = '';
    for (const v of a) s += P.ALPHA[v % P.ALPHA.length];
    return s;
  };
  P.cleanSeed = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);

  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  P.hash = (str) => xmur3(str)();
  P.makeRng = function (key) {
    const f = mulberry32(xmur3(key)());
    const r = {
      f,
      int: (a, b) => a + Math.floor(f() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(f() * arr.length)],
      shuffle: (arr) => {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
      },
    };
    return r;
  };

  /* ---------- number formatting ---------- */
  const MINUS = '−';
  P.MINUS = MINUS;
  P.n = (v) => (v < 0 ? MINUS + Math.abs(v) : String(v));                 // -3 -> −3
  P.np = (v) => (v < 0 ? '(' + MINUS + Math.abs(v) + ')' : String(v));   // -3 -> (−3)
  P.pt = (p) => '(' + P.n(p[0]) + ', ' + P.n(p[1]) + ')';
  P.gcd = function g(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; };
  P.reduce = function (n, d) {
    if (d < 0) { n = -n; d = -d; }
    const g = P.gcd(n, d) || 1;
    return { n: n / g, d: d / g };
  };
  // gradient object: {n,d} or {undef:true}
  P.gText = (m) => (m.undef ? 'undefined' : m.d === 1 ? P.n(m.n) : P.n(m.n) + '/' + m.d);
  P.fracHTML = (n, d) =>
    '<span class="frac"><span class="num">' + n + '</span><span class="den">' + d + '</span></span>';
  P.gHTML = function (m) {
    if (m.undef) return 'undefined';
    if (m.d === 1) return P.n(m.n);
    return (m.n < 0 ? MINUS : '') + P.fracHTML(Math.abs(m.n), m.d);
  };

  /* ---------- answer parsing ---------- */
  // Accepts: 3, -3, +3, 0.75, -3/4, 3 / -4, "m = 2", undefined/undef/und.
  P.parseAnswer = function (raw) {
    let t = String(raw == null ? '' : raw).trim().toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, ' ');
    t = t.replace(/^(m|gradient|slope)\s*=\s*/, '');
    if (!t) return null;
    if (['undefined', 'undef', 'und', 'undefine'].includes(t)) return { kind: 'undef' };
    let m;
    if ((m = t.match(/^([+-]?)\s*(\d+)\s*\/\s*([+-]?)\s*(\d+)$/))) {
      let n = parseInt(m[2], 10), d = parseInt(m[4], 10);
      if (m[1] === '-') n = -n;
      if (m[3] === '-') d = -d;
      if (d === 0) return { kind: 'divzero' };
      const r = P.reduce(n, d);
      return { kind: 'num', n, d, val: n / d, frac: true, simplified: Math.abs(n) === Math.abs(r.n) && Math.abs(d) === r.d, r };
    }
    if ((m = t.match(/^([+-]?)(\d+)$/))) {
      const n = parseInt(m[2], 10) * (m[1] === '-' ? -1 : 1);
      return { kind: 'num', n, d: 1, val: n, frac: false, simplified: true, r: { n, d: 1 } };
    }
    if ((m = t.match(/^([+-]?)(\d*)\.(\d+)$/))) {
      const dp = m[3].length;
      if (dp > 6) return null;
      const whole = m[2] === '' ? '0' : m[2];
      const num = parseInt(whole + m[3], 10) * (m[1] === '-' ? -1 : 1);
      const den = Math.pow(10, dp);
      const r = P.reduce(num, den);
      return { kind: 'num', n: num, d: den, val: num / den, frac: false, decimal: true, dp, simplified: true, r };
    }
    return null;
  };

  /* ---------- log codes (workflow link between screen and paper) ----------
     The code is scrambled so students cannot read their results from it. Per mission it carries:
       m = result of the original mission (0 unfinished, 1-3 hit on that shot, 4 out of shots)
       r = result of the new version after a miss (0 not attempted, 1-3 hit on that shot, 4 missed)
       f = 1 when the three shots were all spent in under a minute
     plus how many extra sets the student started. Not a security feature: a determined student
     who reads this file could forge one. Your check is the working on paper. */
  P.LOGSALT = 'k3-pQ7';
  const B36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const enc2 = (n) => B36[Math.floor(n / 36) % 36] + B36[n % 36];
  const dec2 = (s) => B36.indexOf(s[0]) * 36 + B36.indexOf(s[1]);
  P.checkChars = function (body) {
    const h = P.hash('potc|' + P.LOGSALT + '|' + body);
    return P.ALPHA[h % 32] + P.ALPHA[(h >>> 5) % 32];
  };
  P.LOG_COUNT = 8;
  // rec: { items: [{m, r, f}] x8, sets }
  P.makeLog = function (prefix, seed, rec) {
    const vals = rec.items.map((x) => (x.m * 5 + x.r) * 2 + (x.f ? 1 : 0)).concat([Math.min(35, rec.sets || 0)]);
    const R = P.makeRng('LOG|' + P.LOGSALT + '|' + prefix + '|' + seed);
    const payload = vals.map((v) => enc2((v + R.int(0, 1295)) % 1296)).join('');
    return prefix + '-' + seed + '-' + payload.match(/.{6}/g).join('-') + '-' + P.checkChars(prefix + seed + payload);
  };
  P.parseLog = function (code) {
    const s = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const n = (P.LOG_COUNT + 1) * 2;
    if (s.length < 3 + 3 + n + 2 || s.length > 3 + 8 + n + 2 || !/^[A-Z]{3}/.test(s)) return null;
    const prefix = s.slice(0, 3), rest = s.slice(3), chk = rest.slice(-2), payload = rest.slice(-2 - n, -2), seed = rest.slice(0, -2 - n);
    if (!/^[0-9A-Z]+$/.test(payload)) return null;
    const R = P.makeRng('LOG|' + P.LOGSALT + '|' + prefix + '|' + seed);
    const vals = [];
    for (let i = 0; i < n; i += 2) vals.push((dec2(payload.slice(i, i + 2)) - R.int(0, 1295) + 1296) % 1296);
    const sets = vals.pop();
    const ok = P.checkChars(prefix + seed + payload) === chk && vals.every((v) => v < 50) && sets < 36;
    const items = vals.map((v) => ({ m: Math.floor(v / 10), r: Math.floor(v / 2) % 5, f: v % 2 === 1 }));
    return { prefix, seed, sets, items, valid: ok };
  };

  /* A different question of the same type for mission i: kind 'T' (worked example) or 'R' (new version).
     Deterministic from the mission code, so the teacher page can rebuild it. */
  P.variant = function (core, seed, i, kind, avoid) {
    seed = P.cleanSeed(seed);
    const key = (q) => JSON.stringify(q);
    const bad = new Set([key(core.generate(seed)[i])].concat((avoid || []).map(key)));
    let q = null;
    for (let t = 0; t < 12; t++) {
      const tag = kind + (t ? B36[t] : '');
      q = core.generate(seed.slice(0, 8 - tag.length) + tag)[i];
      if (!bad.has(key(q))) return q;
    }
    return q;
  };

  /* ---------- svg helpers ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  P.svg = function (name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  /* Cartesian grid, y up. Range -R..R, one unit per square, every integer labelled. */
  P.makeGrid = function (svg, opts) {
    const R = (opts && opts.R) || 7;
    const pad = 1.15;
    const S = 2 * R + 2 * pad;
    svg.setAttribute('viewBox', [-R - pad, -R - pad, S, S].join(' '));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.textContent = '';
    const defs = P.svg('defs', {}, svg);
    const clip = P.svg('clipPath', { id: 'clip-' + (svg.id || 'g') }, defs);
    P.svg('rect', { x: -R, y: -R, width: 2 * R, height: 2 * R }, clip);
    P.svg('rect', { class: 'sea', x: -R - 0.5, y: -R - 0.5, width: 2 * R + 1, height: 2 * R + 1, rx: 0.25 }, svg);
    const gridG = P.svg('g', { class: 'grid' }, svg);
    for (let i = -R; i <= R; i++) {
      if (i === 0) continue;
      P.svg('line', { class: 'gl', x1: i, y1: -R, x2: i, y2: R }, gridG);
      P.svg('line', { class: 'gl', x1: -R, y1: -i, x2: R, y2: -i }, gridG);
    }
    const axes = P.svg('g', { class: 'axes' }, svg);
    P.svg('line', { class: 'ax', x1: -R - 0.4, y1: 0, x2: R + 0.4, y2: 0 }, axes);
    P.svg('line', { class: 'ax', x1: 0, y1: R + 0.4, x2: 0, y2: -R - 0.4 }, axes);
    P.svg('path', { class: 'arrow', d: `M${R + 0.75} 0 L${R + 0.2} -0.2 L${R + 0.2} 0.2 Z` }, axes);
    P.svg('path', { class: 'arrow', d: `M0 ${-R - 0.75} L-0.2 ${-R - 0.2} L0.2 ${-R - 0.2} Z` }, axes);
    const lab = P.svg('g', { class: 'ticks' }, svg);
    for (let i = -R; i <= R; i++) {
      if (i === 0) continue;
      const tx = P.svg('text', { x: i, y: 0.62, 'text-anchor': 'middle' }, lab); tx.textContent = P.n(i);
      const ty = P.svg('text', { x: -0.2, y: -i + 0.15, 'text-anchor': 'end' }, lab); ty.textContent = P.n(i);
    }
    const o = P.svg('text', { x: -0.2, y: 0.62, 'text-anchor': 'end' }, lab); o.textContent = '0';
    const ax = P.svg('text', { class: 'axname', x: R + 0.8, y: 0.62, 'text-anchor': 'middle' }, lab); ax.textContent = 'x';
    const ay = P.svg('text', { class: 'axname', x: 0.5, y: -R - 0.7, 'text-anchor': 'start' }, lab); ay.textContent = 'y';
    const beam = P.svg('g', { class: 'beam-layer', 'clip-path': `url(#clip-${svg.id || 'g'})` }, svg);
    const tri = P.svg('g', { class: 'tri-layer' }, svg);
    const ships = P.svg('g', { class: 'ship-layer' }, svg);
    return { R, beam, tri, ships };
  };

  P.drawBeam = function (g, p1, p2, R) {
    g.textContent = '';
    const ext = R + 3;
    let a, b;
    if (p1[0] === p2[0]) { a = [p1[0], -ext]; b = [p1[0], ext]; }
    else {
      const s = (p2[1] - p1[1]) / (p2[0] - p1[0]);
      const y = (x) => p1[1] + s * (x - p1[0]);
      a = [-ext, y(-ext)]; b = [ext, y(ext)];
    }
    const L = (cls) => P.svg('line', { class: cls, x1: a[0], y1: -a[1], x2: b[0], y2: -b[1] }, g);
    L('beam-glow'); L('beam');
  };

  P.shipShape = function (parent, x, y, label, opts) {
    const g = P.svg('g', { class: 'ship' + (opts && opts.cls ? ' ' + opts.cls : ''), transform: `translate(${x} ${-y})` }, parent);
    P.svg('path', { class: 'hull', d: 'M-0.78 0.02 H0.78 L0.56 0.34 H-0.56 Z' }, g);
    P.svg('rect', { class: 'hull', x: -0.3, y: -0.2, width: 0.6, height: 0.22 }, g);
    P.svg('rect', { class: 'hull', x: 0.02, y: -0.42, width: 0.14, height: 0.24 }, g);
    P.svg('rect', { class: 'hull', x: -0.62, y: -0.1, width: 0.32, height: 0.12 }, g);
    P.svg('circle', { class: 'blip-ring', r: 0.2, cx: 0, cy: 0 }, g);
    P.svg('circle', { class: 'blip', r: 0.1, cx: 0, cy: 0 }, g);
    if (label) {
      P.svg('circle', { class: 'tag', cx: 0.72, cy: -0.5, r: 0.28 }, g);
      const t = P.svg('text', { class: 'tag-t', x: 0.72, y: -0.38, 'text-anchor': 'middle' }, g);
      t.textContent = label;
    }
    return g;
  };

  /* rise / run triangle from p1 to p2 */
  P.drawTriangle = function (g, p1, p2, withLabels) {
    g.textContent = '';
    const run = p2[0] - p1[0], rise = p2[1] - p1[1];
    const c = [p2[0], p1[1]];
    if (run !== 0) P.svg('line', { class: 'run-l', x1: p1[0], y1: -p1[1], x2: c[0], y2: -c[1] }, g);
    if (rise !== 0) P.svg('line', { class: 'rise-l', x1: c[0], y1: -c[1], x2: p2[0], y2: -p2[1] }, g);
    if (!withLabels) return;
    if (run !== 0) {
      const t = P.svg('text', { class: 'run-t', x: (p1[0] + c[0]) / 2, y: -p1[1] + (rise > 0 ? 0.75 : rise < 0 ? -0.5 : 0.75), 'text-anchor': 'middle' }, g);
      t.textContent = 'run ' + P.n(run);
    }
    if (rise !== 0) {
      const right = run >= 0 && c[0] < 5;
      const t = P.svg('text', { class: 'rise-t', x: c[0] + (right ? 0.3 : -0.3), y: -(p1[1] + p2[1]) / 2 + 0.15, 'text-anchor': right ? 'start' : 'end' }, g);
      t.textContent = 'rise ' + P.n(rise);
    }
  };


  /* ---------- shared grid helpers ---------- */
  P.esc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  P.svgPoint = function (svg, ev, lim) {
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const c = pt.matrixTransform(svg.getScreenCTM().inverse());
    const k = (v) => Math.max(-lim, Math.min(lim, Math.round(v)));
    return [k(c.x), k(-c.y)];
  };

  // A ship the student can drag (or move with arrow keys). Re-created on every render.
  P.draggableShip = function (parent, x, y, k, label) {
    const g = P.shipShape(parent, x, y, label, { cls: 'drag' });
    P.svg('circle', { class: 'hit-area', r: 0.9, cx: 0, cy: 0 }, g);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('data-k', k);
    g.setAttribute('aria-label', 'Ship ' + k + ' at ' + P.pt([x, y]) + '. Use arrow keys to move.');
    return g;
  };

  // state: {A:[x,y], ...}. render() redraws after each change.
  P.dragShips = function (svg, state, render, lim) {
    lim = lim || 6;
    let dragK = null;
    svg.addEventListener('pointerdown', (ev) => {
      const g = ev.target.closest && ev.target.closest('.ship.drag');
      if (!g) return;
      dragK = g.getAttribute('data-k');
      try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      ev.preventDefault();
    });
    svg.addEventListener('pointermove', (ev) => {
      if (!dragK) return;
      const p = P.svgPoint(svg, ev, lim);
      if (state[dragK][0] !== p[0] || state[dragK][1] !== p[1]) { state[dragK] = p; render(); }
    });
    const end = () => { dragK = null; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    svg.addEventListener('keydown', (ev) => {
      const g = ev.target.closest && ev.target.closest('.ship.drag');
      if (!g) return;
      const k = g.getAttribute('data-k');
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (!d) return;
      ev.preventDefault();
      const c = (v) => Math.max(-lim, Math.min(lim, v));
      state[k] = [c(state[k][0] + d[0]), c(state[k][1] + d[1])];
      render();
      const again = svg.querySelector('.ship.drag[data-k="' + k + '"]'); if (again) again.focus();
    });
  };

  // dashed guides from a point to both axes, with rings on the axis ticks
  P.drawGuides = function (g, pt) {
    const [x, y] = pt;
    if (y !== 0) P.svg('line', { class: 'guide-x', x1: x, y1: -y, x2: x, y2: 0 }, g);
    if (x !== 0) P.svg('line', { class: 'guide-y', x1: x, y1: -y, x2: 0, y2: -y }, g);
    if (x !== 0) P.svg('circle', { class: 'tick-ring gx', cx: x, cy: 0, r: 0.28 }, g);
    if (y !== 0) P.svg('circle', { class: 'tick-ring gy', cx: 0, cy: -y, r: 0.28 }, g);
  };

  P.pointLabel = function (g, x, y, text) {
    const t = P.svg('text', { class: 'pt-t', x, y: -y + 1.05, 'text-anchor': 'middle' }, g);
    t.textContent = text;
    return t;
  };

  // target reticle with a number tag
  P.reticle = function (parent, x, y, label, cls) {
    const g = P.svg('g', { class: 'reticle ' + (cls || ''), transform: 'translate(' + x + ' ' + (-y) + ')' }, parent);
    P.svg('circle', { class: 'ret-ring', r: 0.42, cx: 0, cy: 0 }, g);
    P.svg('path', { class: 'ret-x', d: 'M-0.62 0H-0.2M0.2 0H0.62M0 -0.62V-0.2M0 0.2V0.62' }, g);
    if (label) {
      P.svg('circle', { class: 'tag', cx: 0.52, cy: -0.52, r: 0.27 }, g);
      const t = P.svg('text', { class: 'tag-t', x: 0.52, y: -0.4, 'text-anchor': 'middle' }, g);
      t.textContent = label;
    }
    return g;
  };

  /* ---------- theme toggle ---------- */
  P.initTheme = function (btn) {
    const el = document.documentElement;
    try { const t = localStorage.getItem('potc.theme'); if (t === 'dark' || t === 'light') el.setAttribute('data-theme', t); } catch (e) { /* ignore */ }
    if (!btn) return;
    const isDark = () => (el.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
    const paint = () => { btn.setAttribute('aria-pressed', String(isDark())); btn.textContent = isDark() ? 'Chart mode' : 'Radar mode'; };
    btn.addEventListener('click', () => {
      const next = isDark() ? 'light' : 'dark';
      el.setAttribute('data-theme', next);
      try { localStorage.setItem('potc.theme', next); } catch (e) { /* ignore */ }
      paint();
    });
    paint();
  };

  P.copyText = function (text, onDone) {
    const fallback = () => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* ignore */ }
      ta.remove(); onDone && onDone(ok);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => onDone && onDone(true), fallback);
    else fallback();
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Workbook look for every ".solution" box: today's date in red, handwriting-friendly glyphs,
   and a trailing "(subtract 2x from both sides)" turned into a side note in the margin colour. */
(function () {
  if (typeof document === 'undefined') return;
  try {
    const d = new Date().toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(',', '');
    document.documentElement.style.setProperty('--today', JSON.stringify(d));
  } catch (e) { /* ignore */ }
  const hand = (t) => t.replace(/[₁₂]/g, (c) => '<sub>' + (c === '₁' ? 1 : 2) + '</sub>').replace(/²/g, '<sup>2</sup>').replace(/−/g, '–');
  function fix(root) {
    root.querySelectorAll('.solution').forEach((s) => {
      if (s.dataset.cp || s.querySelector('#dd-list, #sb-hist, #al-hist')) return;
      s.dataset.cp = '1';
      const h = s.querySelector('h3'), check = h && /^check/i.test(h.textContent.trim());
      const n = document.createElement('div'); n.className = 'wb-copy';
      n.textContent = check ? '\u270E Copy the correct working into your workbook. Fix any mistakes in a different colour.' : '\u270E Once you have tried the activity, copy this example into your workbook.';
      s.appendChild(n);
    });
    root.querySelectorAll('.solution li').forEach((li) => {
      if (li.dataset.wb) return;
      li.dataset.wb = '1';
      const tx = li.querySelector('.tx'), lbl = li.querySelector('.lbl');
      if (!tx) return;
      if (!li.querySelector('.nt') && !(lbl && /^given$/i.test(lbl.textContent.trim()))) {
        const m = tx.innerHTML.match(/^([\s\S]*?)\s*\(([a-z]{3,}[^()<>]*)\)\s*$/);
        if (m) { tx.innerHTML = m[1]; const nt = document.createElement('span'); nt.className = 'nt'; nt.textContent = m[2]; li.appendChild(nt); }
      }
      li.querySelectorAll('.tx, .nt').forEach((e) => { if (!e.querySelector('sub, sup')) e.innerHTML = hand(e.innerHTML); });
    });
  }
  let busy = false;
  const run = () => { if (busy) return; busy = true; try { fix(document); } finally { busy = false; } };
  const start = () => { run(); new MutationObserver(() => run()).observe(document.body, { childList: true, subtree: true }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
