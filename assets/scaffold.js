/* Drag-the-numbers scaffold: drag values from the given coordinates into a template formula,
   then work down the calculation one typed line at a time. Used by the midpoint and distance modules.
   Page needs ids: dd-coords, dd-formula, dd-msg, dd-form, dd-in, dd-label, dd-check, dd-fb, dd-list, dd-reset, dd-new. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const $ = (id) => document.getElementById(id);

  /* cfg:
       chips: { id: slot }                         which slot each chip belongs in
       newQ(): question object
       chipVal(q,id), chipDesc{id}, chipLab{id}
       coordsHTML(chip)  -> html using chip(id)
       slotLab{slot}, slotOrder[], formulaHTML(slotHTML), slotShow(q,slot,val)
       mismatch(chipId, slot) -> message
       givenRows(q) -> [{l,t}], filledRows(q) -> [{l,t}], doneRow(q) -> html
       stages(q) -> [{lab, row?, tail?, val?, check?(raw)->{status,msg}, hint?(u)->msg}]
  */
  P.Scaffold = function (cfg) {
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    const S = { q: null, slots: {}, sel: null, stage: 0, miss: 0, rows: [], justDragged: false, prev: null };
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    /* handwriting-friendly text: real subscripts/superscripts, en-dash minus */
    const hand = (t) => String(t).replace(/[\u2081\u2082]/g, (c) => '<sub>' + (c === '\u2081' ? 1 : 2) + '</sub>').replace(/\u00B2/g, '<sup>2</sup>').replace(/\u2212/g, '\u2013');
    const slotOfChip = cfg.chips;
    const chipOfSlot = {};
    Object.keys(slotOfChip).forEach((c) => { chipOfSlot[slotOfChip[c]] = c; });
    const used = (id) => !!S.slots[slotOfChip[id]];
    const allFilled = () => cfg.slotOrder.every((s) => S.slots[s]);
    const stages = () => cfg.stages(S.q);

    function newQ() { S.q = cfg.newQ(); reset(); }
    function reset() {
      S.slots = {}; S.sel = null; S.stage = 0; S.miss = 0; S.rows = []; S.prev = null;
      $('dd-msg').innerHTML = ''; $('dd-fb').innerHTML = ''; $('dd-form').hidden = true;
      build();
    }
    const chipHTML = (id) => `<span class="dd-cell"><button type="button" class="dd-chip${used(id) ? ' used' : ''}${S.sel === id ? ' sel' : ''}" data-chip="${id}" aria-pressed="${S.sel === id}" aria-label="${cfg.chipLab[id]}: ${P.n(cfg.chipVal(S.q, id))}" ${used(id) ? 'disabled' : ''}>${P.n(cfg.chipVal(S.q, id))}</button><small>${cfg.chipLab[id]}</small></span>`;
    const slotHTML = (s) => `<button type="button" class="dd-slot${S.slots[s] ? ' filled' : ''}" data-slot="${s}" data-lab="${cfg.slotLab[s]}" aria-label="Box for ${cfg.slotLab[s]}${S.slots[s] ? ', filled with ' + P.n(cfg.chipVal(S.q, chipOfSlot[s])) : ', empty'}">${S.slots[s] ? cfg.slotShow(S.q, s, cfg.chipVal(S.q, chipOfSlot[s])) : ''}</button>`;

    function build() {
      $('dd-coords').innerHTML = cfg.coordsHTML(chipHTML);
      $('dd-formula').innerHTML = cfg.formulaHTML(slotHTML);
      rows();
    }
    const slotsHave = (need) => (need || cfg.slotOrder).every((x) => S.slots[x]);
    function rows() {
      const q = S.q;
      const r = cfg.givenRows(q).slice();
      cfg.filledRows(q).forEach((x) => { if (slotsHave(x.need)) r.push(x); });
      S.rows.forEach((x) => r.push({ l: '', t: x.t, n: x.n }));
      if (S.stage >= stages().length) r.push({ l: 'Answer', t: cfg.doneRow(q), n: cfg.doneNote ? cfg.doneNote(q) : '' });
      const form = $('dd-form');
      const live = allFilled() && S.stage < stages().length;
      const st = live ? stages()[S.stage] : null;
      const ghostOn = st && !st.row; // tail stage: ghost continues the last line
      const prev = S.prev;
      S.prev = new Set(r.map((x) => x.t));
      const li = (x, k) => {
        const fresh = prev && !prev.has(x.t) ? ' new' : '';
        const gh = ghostOn && k === r.length - 1 ? ` <span class="gh" id="dd-gh"></span>` : '';
        return `<li class="${fresh}"><span class="lbl">${x.l}</span><span class="tx">${hand(x.t)}${gh}</span>${x.n ? `<span class="nt">${hand(x.n)}</span>` : ''}</li>`;
      };
      let html = r.map(li).join('');
      if (st && st.row) html += `<li class="ghost"><span class="lbl"></span><span class="tx"><span class="gh" id="dd-gh"></span></span></li>`;
      $('dd-list').innerHTML = html;
      if (!live) { form.hidden = true; return; }
      form.hidden = false;
      $('dd-label').innerHTML = st.lab;
      const inp = $('dd-in'); inp.value = ''; inp.focus({ preventScroll: true });
      ghost();
    }
    function ghost() {
      const g = $('dd-gh'); if (!g || S.stage >= stages().length) return;
      const st = stages()[S.stage];
      g.innerHTML = hand(esc(st.pre || '')) + '<span class="typed">' + esc($('dd-in').value) + '</span><span class="caret"></span>' + hand(esc(st.post || ''));
    }
    $('dd-in').addEventListener('input', ghost);
    function tryPlace(id, slot) {
      const msg = $('dd-msg');
      $('dd-formula').querySelectorAll('.dd-slot').forEach((e) => e.classList.remove('bad'));
      if (S.slots[slot]) { msg.innerHTML = 'That box is already filled. Select it to take the number back out.'; return; }
      if (slot !== slotOfChip[id]) {
        const sl = $('dd-formula').querySelector(`[data-slot="${slot}"]`); if (sl) sl.classList.add('bad');
        msg.innerHTML = cfg.mismatch(id, slot);
        S.sel = null; build(); return;
      }
      S.slots[slot] = true; S.sel = null;
      msg.innerHTML = allFilled() ? '<b>Formula filled.</b> Now work down the calculation.' : '';
      build();
    }
    $('dd-coords').addEventListener('click', (ev) => {
      const c = ev.target.closest('[data-chip]'); if (!c || S.justDragged) return;
      S.sel = S.sel === c.dataset.chip ? null : c.dataset.chip;
      $('dd-coords').querySelectorAll('.dd-chip').forEach((e) => { e.classList.toggle('sel', e.dataset.chip === S.sel); e.setAttribute('aria-pressed', String(e.dataset.chip === S.sel)); });
      $('dd-msg').innerHTML = S.sel ? `Selected ${cfg.chipDesc[S.sel]}. Now select its box in the formula.` : '';
    });
    $('dd-formula').addEventListener('click', (ev) => {
      const s = ev.target.closest('[data-slot]'); if (!s) return;
      const slot = s.dataset.slot;
      if (S.sel) { tryPlace(S.sel, slot); return; }
      if (S.slots[slot]) { delete S.slots[slot]; S.stage = 0; S.rows = []; S.miss = 0; $('dd-fb').innerHTML = ''; $('dd-msg').innerHTML = ''; build(); }
    });
    $('dd-coords').addEventListener('pointerdown', (ev) => {
      const chip = ev.target.closest('[data-chip]'); if (!chip || chip.disabled || ev.button > 0) return;
      const sx = ev.clientX, sy = ev.clientY; let ghost = null;
      const id = chip.dataset.chip;
      chip.setPointerCapture(ev.pointerId);
      const over = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('[data-slot]') : null; };
      const mv = (e) => {
        if (!ghost && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) {
          ghost = chip.cloneNode(true); ghost.classList.add('dd-ghost'); ghost.removeAttribute('data-chip'); document.body.appendChild(ghost); S.justDragged = true;
        }
        if (ghost) {
          ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
          $('dd-formula').querySelectorAll('.dd-slot').forEach((s) => s.classList.toggle('over', s === over(e.clientX, e.clientY)));
        }
      };
      const up = (e) => {
        chip.removeEventListener('pointermove', mv); chip.removeEventListener('pointerup', up); chip.removeEventListener('pointercancel', up);
        if (ghost) {
          ghost.remove();
          const t = over(e.clientX, e.clientY);
          $('dd-formula').querySelectorAll('.dd-slot').forEach((s) => s.classList.remove('over'));
          if (t) tryPlace(id, t.dataset.slot);
          setTimeout(() => { S.justDragged = false; }, 0);
        }
      };
      chip.addEventListener('pointermove', mv); chip.addEventListener('pointerup', up); chip.addEventListener('pointercancel', up);
    });
    $('dd-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!allFilled() || S.stage >= stages().length) return;
      const st = stages()[S.stage], fb = $('dd-fb'), raw = $('dd-in').value;
      let res;
      if (st.check) res = st.check(raw);
      else {
        const u = P.parseAnswer(raw);
        if (!u || u.kind !== 'num') res = { status: 'invalid' };
        else res = near(u.val, st.val) ? { status: 'ok' } : { status: 'wrong', msg: st.hint ? st.hint(u) : '' };
      }
      if (res.status === 'invalid') { fb.innerHTML = `<div class="feedback">${res.msg || 'Enter a number. That didn’t count.'}</div>`; return; }
      if (res.status === 'ok') {
        if (st.row) S.rows.push({ t: st.row, n: st.note || '' }); else if (st.tail) { const last = S.rows[S.rows.length - 1]; last.t += ' ' + st.tail; if (st.note) last.n = st.note; }
        S.stage += 1; S.miss = 0;
        fb.innerHTML = S.stage >= stages().length ? `<div class="feedback hit"><b>Done.</b> Now copy this working into your workbook. Press ${cfg.newLabel || 'New pair'} for another.</div>` : '<div class="feedback hit"><b>Correct.</b> Next line.</div>';
        rows();
        return;
      }
      S.miss += 1;
      fb.innerHTML = S.miss >= 3 && st.reveal ? `<div class="feedback miss"><b>Not quite.</b> ${res.msg || ''} ${st.reveal}</div>` : `<div class="feedback miss"><b>Not quite.</b> ${res.msg || ''}</div>`;
    });
    if ($('dd-title') && cfg.title) $('dd-title').textContent = cfg.title;
    if ($('dd-date')) $('dd-date').textContent = new Date().toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).replace(',', '');
    if (!$('dd-writes')) {
      const w = document.createElement('div'); w.id = 'dd-writes'; w.className = 'dd-writes';
      w.innerHTML = '<span aria-hidden="true">\u270E</span> What you type here is written into <b>' + esc(cfg.title || 'your working') + '</b> as you type. Press Check to lock the line in.';
      $('dd-form').insertBefore(w, $('dd-form').firstChild);
    }
    $('dd-reset').addEventListener('click', reset);
    $('dd-new').addEventListener('click', newQ);
    newQ();
  };
})(typeof window !== 'undefined' ? window : globalThis);
