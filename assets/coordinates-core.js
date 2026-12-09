/* Targeting coordinates module: question generator, checking, hints, worked solutions. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const C = (P.coordinates = {});
  C.PREFIX = 'CRD';
  C.COUNT = 8;
  const { n: N, pt: PT } = P;

  const SHIPS = ['Destroyer', 'Cruiser', 'Submarine', 'Patrol boat', 'Carrier', 'Battleship'];
  const TITLES = ['First contact', 'Crossing the lines', 'Fire!', 'Behind the origin', 'Dead on the axis', 'Axis strike', 'Fleet sighting', 'Full salvo'];
  const CATS = ['read · positive coordinates', 'read · one negative coordinate', 'plot · positive coordinates', 'plot · negative coordinates',
    'read · point on an axis', 'plot · point on an axis', 'read three points', 'plot three points'];

  /* ---------- point generators (all within -6..6) ---------- */
  const mag = (R) => R.int(1, 6);
  function posPoint(R) { for (;;) { const p = [mag(R), mag(R)]; if (p[0] !== p[1]) return p; } }
  function quadPoint(R, quad) {  // 1..4, both coordinates non-zero, |x| != |y|
    const sx = quad === 1 || quad === 4 ? 1 : -1, sy = quad === 1 || quad === 2 ? 1 : -1;
    for (;;) { const a = mag(R), b = mag(R); if (a !== b) return [sx * a, sy * b]; }
  }
  function oneNeg(R) { return quadPoint(R, R.pick([2, 4])); }
  function axisPoint(R, axis) { const v = (R.f() < 0.5 ? -1 : 1) * mag(R); return axis === 'x' ? [v, 0] : [0, v]; }
  function salvo(R, axis) {
    const quads = R.shuffle([1, 2, 3, 4]).slice(0, 2);
    const pts = [quadPoint(R, quads[0]), quadPoint(R, quads[1]), axisPoint(R, axis)];
    return R.shuffle(pts);
  }

  C.generate = function (seed) {
    seed = P.cleanSeed(seed);
    const R = P.makeRng(C.PREFIX + '|' + seed);
    const axisA = R.pick(['x', 'y']), axisB = axisA === 'x' ? 'y' : 'x', axisC = R.pick(['x', 'y']);
    const specs = [
      ['read', [posPoint(R)]],
      ['read', [oneNeg(R)]],
      ['plot', [posPoint(R)]],
      ['plot', [quadPoint(R, R.pick([2, 3, 4]))]],
      ['read', [axisPoint(R, axisA)]],
      ['plot', [axisPoint(R, axisB)]],
      ['read', salvo(R, axisC)],
      ['plot', salvo(R, axisC === 'x' ? 'y' : 'x')],
    ];
    return specs.map(([kind, targets], i) => {
      const q = { n: i + 1, title: TITLES[i], cat: CATS[i], kind, targets, labels: targets.length === 1 ? [kind === 'read' ? 'A' : '1'] : (kind === 'read' ? ['A', 'B', 'C'] : ['1', '2', '3']) };
      q.ship = R.pick(SHIPS);
      if (kind === 'read') {
        q.prompt = targets.length === 1
          ? `Radar has locked on to the ${q.ship}, marked A on the grid. Write its coordinates.`
          : 'Three enemy ships are marked A, B and C. Write the coordinates of each one.';
      } else {
        q.prompt = targets.length === 1
          ? `Fire at ${PT(targets[0])}. Click that spot on the grid, then fire.`
          : `Place three targets: ${targets.map((t, k) => `${k + 1} at ${PT(t)}`).join(', ')}. Click each spot on the grid, then fire.`;
      }
      q.solution = C.solution(q);
      return q;
    });
  };

  /* ---------- parsing and checking ---------- */
  // "(3, -2)", "3,-2", "3 -2", "−3 ; 2" -> [3,-2]. Returns null if unreadable, 'decimal' for non-integers.
  C.parsePoint = function (raw) {
    let t = String(raw == null ? '' : raw).trim().replace(/[−–—]/g, '-');
    if (!t) return null;
    t = t.replace(/^[\(\[]\s*/, '').replace(/\s*[\)\]]$/, '');
    const parts = t.split(/\s*[,;]\s*|\s+/).filter(Boolean);
    if (parts.length !== 2) return null;
    const out = [];
    for (const p of parts) {
      if (/^[+-]?\d+$/.test(p)) out.push(parseInt(p, 10));
      else if (/^[+-]?\d*\.\d+$/.test(p)) return 'decimal';
      else return null;
    }
    return out;
  };

  const same = (a, b) => a[0] === b[0] && a[1] === b[1];

  /* A nudge for the common slips, never the answer. t = true point, u = student's point. */
  C.diagnose = function (t, u, mode) {
    const [x, y] = t, [ux, uy] = u;
    const verb = mode === 'plot' ? 'plotted' : 'wrote';
    if (x !== y && ux === y && uy === x) {
      return mode === 'plot'
        ? 'You’ve swapped x and y. x is how far <b>across</b>, so go across first, then up or down.'
        : 'You’ve swapped x and y. x comes first: it is how far <b>across</b>. y is how far up or down.';
    }
    if (x !== 0 && ux === -x && uy === y) return 'Check the sign of x. Is the point to the left or the right of the y-axis?';
    if (y !== 0 && uy === -y && ux === x) return 'Check the sign of y. Is the point above or below the x-axis?';
    if (x !== 0 && y !== 0 && ux === -x && uy === -y) return 'Both signs are flipped. Check left or right for x, and up or down for y.';
    if ((x === 0 || y === 0) && (ux === 0 || uy === 0) && (ux !== x || uy !== y)) {
      return x === 0
        ? 'This point is on the y-axis, so it hasn’t moved across at all. What is x there?'
        : 'This point is on the x-axis, so it hasn’t moved up or down at all. What is y there?';
    }
    if (ux === x && Math.abs(uy - y) === 1) return `Your x is right. The y-value you ${verb} is 1 out. Count from the origin along the vertical axis.`;
    if (uy === y && Math.abs(ux - x) === 1) return `Your y is right. The x-value you ${verb} is 1 out. Count from the origin along the horizontal axis.`;
    if (ux === x) return 'Your x is right. Check y: count up or down from the x-axis.';
    if (uy === y) return 'Your y is right. Check x: count across from the y-axis.';
    return null;
  };

  /* read: it.data.raw = [strings]. returns {status, items:[{ok,...}], msg} */
  C.evalRead = function (q, raws) {
    const items = q.targets.map((t, i) => {
      const u = C.parsePoint(raws[i]);
      if (u === null) return { bad: 'unreadable' };
      if (u === 'decimal') return { bad: 'decimal' };
      return { ok: same(t, u), u, diag: same(t, u) ? null : C.diagnose(t, u, 'read') };
    });
    return finish(q, items);
  };
  /* plot: placed = [[x,y]|null] */
  C.evalPlot = function (q, placed) {
    const items = q.targets.map((t, i) => {
      const u = placed[i];
      if (!u) return { bad: 'missing' };
      return { ok: same(t, u), u, diag: same(t, u) ? null : C.diagnose(t, u, 'plot') };
    });
    return finish(q, items);
  };
  function finish(q, items) {
    const bad = items.find((i) => i.bad);
    if (bad) return { status: 'invalid', items, why: bad.bad };
    const all = items.every((i) => i.ok);
    return { status: all ? 'correct' : 'wrong', items };
  }

  /* feedback text for a wrong shot; salvos name each target */
  C.missMessage = function (q, r) {
    const multi = q.targets.length > 1;
    if (!multi) return r.items[0].diag || null;
    const lines = r.items.map((it, i) => (it.ok ? `${q.labels[i]}: correct.` : `${q.labels[i]}: ${it.diag || 'not quite. Check x first, then y.'}`));
    return lines.join('<br>');
  };

  /* second-miss nudge: tell them how to move from the origin, for the wrong ones only */
  C.nudge = function (q, r) {
    const out = [];
    r.items.forEach((it, i) => {
      if (it.ok) return;
      const [x, y] = q.targets[i];
      if (q.kind === 'plot') {
        const t = q.targets[i];
        out.push(`${q.targets.length > 1 ? 'Target ' + q.labels[i] + ' ' : ''}${PT(t)}: start at the origin, ${moveX(x)}, then ${moveY(y)}.`);
      } else {
        out.push(`${q.targets.length > 1 ? q.labels[i] + ': l' : 'L'}ook where the dashed lines meet the axes. The one on the horizontal axis is x, the one on the vertical axis is y.`);
      }
    });
    return out.join('<br>');
  };
  const moveX = (x) => (x === 0 ? 'don’t move across' : `go ${Math.abs(x)} ${x > 0 ? 'right' : 'left'}`);
  const moveY = (y) => (y === 0 ? 'don’t move up or down' : `${y > 0 ? 'up' : 'down'} ${Math.abs(y)}`);

  /* ---------- worked solution in the four-line set-out ---------- */
  const acrossTxt = (x) => (x === 0 ? '0 across (on the y-axis)' : `${Math.abs(x)} ${x > 0 ? 'right' : 'left'}`);
  const upTxt = (y) => (y === 0 ? '0 up or down (on the x-axis)' : `${Math.abs(y)} ${y > 0 ? 'up' : 'down'}`);
  C.solutionLines = function (q) {
    const L = [];
    const multi = q.targets.length > 1;
    if (q.kind === 'read') {
      L.push({ l: 'Given', t: multi ? `Ships ${q.labels.join(', ')} on the grid` : 'Ship A on the grid' });
    } else {
      L.push({ l: 'Given', t: q.targets.map((t, i) => `${multi ? q.labels[i] + ': ' : ''}${PT(t)}`).join(', ') });
    }
    q.targets.forEach((t, i) => {
      const pre = multi ? q.labels[i] + ': ' : '';
      const body = q.kind === 'read'
        ? `x = ${N(t[0])} (${acrossTxt(t[0])}), y = ${N(t[1])} (${upTxt(t[1])})`
        : `x = ${N(t[0])}: ${acrossTxt(t[0])}. y = ${N(t[1])}: ${upTxt(t[1])}`;
      L.push({ l: i === 0 ? 'Working' : '', t: pre + body });
    });
    if (q.kind === 'read') {
      L.push({ l: 'Answer', t: q.targets.map((t, i) => `<b>${multi ? q.labels[i] : 'A'}${PT(t)}</b>`).join('  ') });
    } else {
      L.push({ l: 'Answer', t: 'Mark ' + q.targets.map((t, i) => `<b>${multi ? q.labels[i] + ' ' : ''}${PT(t)}</b>`).join(', ') + ' on your axes and label ' + (multi ? 'them' : 'it') });
    }
    return L;
  };
  C.solution = function (q) {
    return C.solutionLines(q).map((r) => `<span class="lbl">${r.l}</span><span class="tx">${r.t}</span>`);
  };

  /* teacher decoder row */
  C.describe = function (q) {
    return {
      given: q.targets.map((t, i) => `${q.labels[i]}${PT(t)}`).join('<br>'),
      answer: q.kind === 'read' ? q.targets.map((t, i) => `${q.labels[i]}${PT(t)}`).join('<br>') : 'plot ' + q.targets.map((t) => PT(t)).join(' ; '),
      how: q.kind === 'read' ? 'read from grid' : 'click on grid',
    };
  };

  /* one random point for the briefing warm-up */
  C.practice = function () {
    const R = P.makeRng('PRAC|' + Math.random() + '|' + Date.now());
    const r = R.f();
    const p = r < 0.25 ? posPoint(R) : r < 0.75 ? quadPoint(R, R.pick([1, 2, 3, 4])) : axisPoint(R, R.pick(['x', 'y']));
    const q = { kind: 'read', targets: [p], labels: ['A'] };
    q.solution = C.solution(q);
    return q;
  };
})(typeof window !== 'undefined' ? window : globalThis);
