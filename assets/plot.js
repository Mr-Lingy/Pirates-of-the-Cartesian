/* Shared click-to-plot kit and typed-field helpers for modules.
   A question uses: q.targets [[x,y]...], q.labels ['1','2'...]. Student placements live in it.data.pl. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const $ = (id) => document.getElementById(id);
  const K = (P.plot = {});
  let cur = [0, 0];
  let live = null;

  /* ---------- typed fields ---------- */
  P.fieldsHTML = function (specs, it, done, fire) {
    const raw = it.data.raw || [], res = it.data.res || [];
    const input = (s, i, cls) => `<input id="ans${i}" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${P.esc(s.ph || '')}" ${cls ? 'class="' + cls + '"' : ''} value="${P.esc(raw[i] || '')}" ${done ? 'disabled' : ''}>`;
    if (specs.length === 1) {
      return `<div class="fire-row"><div class="field"><label for="ans0">${specs[0].label}</label>${input(specs[0], 0)}</div>${fire}</div>`;
    }
    return '<div class="multi">' + specs.map((s, i) =>
      `<div class="field"><label for="ans${i}">${s.label}</label>${input(s, i, res[i] === true ? 'good' : res[i] === false ? 'bad' : '')}</div>`).join('') +
      `</div><div class="fire-row">${fire}</div>`;
  };
  P.collectFields = (n, it) => { it.data.raw = Array.from({ length: n }, (_, i) => $('ans' + i).value); };
  P.focusFields = function (n, it) {
    const res = it.data.res || [];
    let k = 0;
    for (let i = 0; i < n; i++) if (res[i] === false) { k = i; break; }
    const el = $('ans' + k);
    if (el) { el.focus({ preventScroll: true }); if (it.att > 0) el.select(); }
  };

  /* ---------- plotting ---------- */
  function updateCursor(svg) {
    const c = svg && svg.querySelector('.cursor');
    if (!c) return;
    c.setAttribute('transform', `translate(${cur[0]} ${-cur[1]})`);
    c.setAttribute('visibility', svg.dataset.cur === '1' ? 'visible' : 'hidden');
  }
  function draw(q, it) {
    const svg = $('qsvg'); if (!svg) return;
    const ships = svg.querySelector('.ship-layer'), tri = svg.querySelector('.tri-layer');
    ships.textContent = ''; tri.textContent = '';
    const done = it.status !== 'open';
    const pl = it.data.pl || [], res = it.data.res || [];
    if (done) q.targets.forEach((t, i) => P.reticle(tri, t[0], t[1], q.labels[i], it.status === 'hit' ? '' : 'ghost'));
    pl.forEach((p, i) => {
      if (!p) return;
      const cls = done ? (res[i] ? 'good' : 'bad') : res[i] === true ? 'good' : res[i] === false ? 'bad' : '';
      P.shipShape(ships, p[0], p[1], q.labels[i], { cls });
    });
    updateCursor(svg);
  }

  // opts.onDone(g, q, it) draws extra layers (such as the line) once the mission is finished
  K.figure = function (fig, q, it, opts) {
    opts = opts || {};
    const done = it.status !== 'open';
    fig.innerHTML = `<div class="chart"><svg id="qsvg" class="${done ? '' : 'plot-svg'}" ${done ? '' : 'tabindex="0"'} role="${done ? 'img' : 'application'}" aria-label="Coordinate grid. ${done ? '' : 'Use the mouse, or arrow keys and Enter, to place targets.'}"></svg></div><span class="sr" id="cur-live" aria-live="polite"></span>`;
    const g = P.makeGrid($('qsvg'), { R: 7 });
    if (done && opts.onDone) opts.onDone(g, q, it);
    if (!done) {
      const c = P.svg('g', { class: 'cursor', 'pointer-events': 'none', visibility: 'hidden' }, $('qsvg'));
      P.svg('circle', { class: 'cursor-ring', r: 0.4 }, c);
      P.svg('circle', { class: 'cursor-dot', r: 0.08 }, c);
    }
    draw(q, it);
    live = $('cur-live');
  };

  function buttons(q, it, btn) {
    if (q.targets.length === 1) return '';
    const pl = it.data.pl || [], res = it.data.res || [], sel = it.data.sel || 0;
    return '<div class="targets" id="targets" role="group" aria-label="Choose which target to place">' +
      q.targets.map((t, i) => {
        const st = res[i] === true ? 'good' : res[i] === false ? 'bad' : '';
        return `<button type="button" data-t="${i}" class="${pl[i] ? 'placed ' : ''}${st}" aria-pressed="${i === sel}">${btn(q, i)}<span class="st">${pl[i] ? '✓ placed' : 'not placed'}</span></button>`;
      }).join('') + '</div>';
  }
  // btn(q,i) gives the label text for target i (it must not reveal coordinates the student has to calculate)
  K.answerHTML = function (q, it, done, fire, btn) {
    btn = btn || ((qq, i) => `${qq.labels[i]} ${P.pt(qq.targets[i])}`);
    return buttons(q, it, btn) + `<div class="fire-row" style="margin-top:6px"><p class="muted" style="flex:1 1 200px;align-self:center;font-size:15.5px">${done ? '' : 'Click the grid to place a ship on the target. Click again to move it.'}</p>${fire}</div>`;
  };
  K.canFire = (q, it) => (it.data.pl || []).filter(Boolean).length === q.targets.length;

  K.after = function (q, it, api, done, btn) {
    if (done) return;
    btn = btn || ((qq, i) => `${qq.labels[i]} ${P.pt(qq.targets[i])}`);
    const svg = $('qsvg');
    if (it.data.pl == null) it.data.pl = q.targets.map(() => null);
    if (it.data.sel == null) it.data.sel = 0;
    function bind() {
      const tb = $('targets'); if (!tb) return;
      tb.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
        it.data.sel = +b.dataset.t;
        tb.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      }));
    }
    function place(p) {
      const i = it.data.sel || 0;
      it.data.pl[i] = p;
      if (it.data.res) it.data.res[i] = undefined;
      const nxt = it.data.pl.findIndex((v) => !v);
      if (nxt >= 0) it.data.sel = nxt;
      draw(q, it);
      const tb = $('targets'); if (tb) { tb.outerHTML = buttons(q, it, btn); bind(); }
      if (live) live.textContent = `Ship ${q.labels[i]} placed.`;
      api.save(); api.refreshFire();
    }
    bind();
    svg.addEventListener('pointermove', (ev) => { cur = P.svgPoint(svg, ev, 7); svg.dataset.cur = '1'; updateCursor(svg); });
    svg.addEventListener('pointerleave', () => { svg.dataset.cur = ''; updateCursor(svg); });
    svg.addEventListener('click', (ev) => place(P.svgPoint(svg, ev, 7)));
    svg.addEventListener('focus', () => { svg.dataset.cur = '1'; updateCursor(svg); });
    svg.addEventListener('blur', () => { svg.dataset.cur = ''; updateCursor(svg); });
    svg.addEventListener('keydown', (ev) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
      if (d) {
        ev.preventDefault();
        cur = [Math.max(-7, Math.min(7, cur[0] + d[0])), Math.max(-7, Math.min(7, cur[1] + d[1]))];
        svg.dataset.cur = '1'; updateCursor(svg);
        if (live) live.textContent = `Cursor at ${P.pt(cur)}`;
      } else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); place(cur.slice()); }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
