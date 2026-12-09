/* Shared module shell: briefing -> 8 seeded missions -> debrief with log code.
   A module supplies its question generator (core) and the hooks listed in README/NOTES.
   Required element ids on the page: theme, st-brief, st-mission, st-debrief, view-brief, view-mission,
   view-debrief, resume, start-form, nav-q, figure, console, stats, result-table,
   logcode, copylog, backto, again. */
(function (root) {
  'use strict';
  const P = root.POTC;
  const $ = (id) => document.getElementById(id);

  P.Shell = function (cfg) {
    const core = cfg.core, COUNT = core.COUNT, KEY = cfg.key;
    const HIT = ['Direct hit.', 'Hit on the second shot.', 'Hit on the last shot.'];
    let S = null, QS = [];
    P.initTheme($('theme'));

    /* ---- persistence: a per-browser convenience only ---- */
    const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } };
    const FAST_MS = 60000; // all three shots spent within a minute of first seeing the mission
    const blank = () => ({ att: 0, status: 'open', fb: null, gate: false, data: {} });
    const fresh = (seed, sets) => ({ seed, sets, idx: 0, items: Array.from({ length: COUNT }, () => Object.assign(blank(), { t0: 0, fast: false, rt: null })) });
    const normalise = (st) => { st.items.forEach((i) => { i.data = i.data || {}; if (i.rt) i.rt.data = i.rt.data || {}; }); st.sets = st.sets || 0; return st; };
    /* how many times this browser has started a set (the teacher sees it in the log code) */
    const started = () => { try { return parseInt(localStorage.getItem(KEY + '.n'), 10) || 0; } catch (e) { return 0; } };
    const bumpStarted = () => { const n = started() + 1; try { localStorage.setItem(KEY + '.n', String(n)); } catch (e) { /* ignore */ } return n; };
    /* a worked example (twin) and a new version (retake) of mission i: same type, different numbers */
    const twinQ = (i) => P.variant(core, S.seed, i, 'T');
    const retakeQ = (i) => P.variant(core, S.seed, i, 'R', [twinQ(i)]);

    function show(view) {
      ['brief', 'mission', 'debrief'].forEach((v) => {
        $('view-' + v).hidden = v !== view;
        const st = $('st-' + v);
        if (v === view) st.setAttribute('aria-current', 'step'); else st.removeAttribute('aria-current');
      });
      $('st-brief').classList.toggle('done', view !== 'brief');
      $('st-mission').classList.toggle('done', view === 'debrief');
      window.scrollTo({ top: 0 });
    }

    /* ---- start / resume ---- */
    function fillStart() {
      const saved = load();
      const box = $('resume');
      box.hidden = true;
      if (saved && saved.items && saved.items.length === COUNT && saved.items.some((i) => i.att > 0)) {
        const done = saved.items.filter((i) => i.status !== 'open').length;
        box.hidden = false;
        box.innerHTML = `<b>Mission ${P.esc(saved.seed)} is in progress</b> (${done} of ${COUNT} finished). ` +
          `<button class="btn small primary" type="button" id="resume-btn" style="margin-left:6px">Resume</button>`;
        $('resume-btn').addEventListener('click', () => { S = normalise(saved); QS = core.generate(S.seed); show('mission'); renderMission(); });
      }
    }
    $('start-form').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const seed = P.randomSeed(4);   // assigned, never chosen
      S = fresh(seed, started()); bumpStarted(); QS = core.generate(seed); save();
      show('mission'); renderMission();
    });

    /* ---- missions ---- */
    const glyph = { hit: '✓', missed: '✕' };
    function renderNav() {
      $('nav-q').innerHTML =
        S.items.map((it, i) => {
          const rt = it.rt, st = rt ? (rt.status === 'open' ? 'again' : rt.status) : it.status;
          const g = st === 'again' ? '↻' : glyph[st] || '';
          const lab = st === 'hit' ? ', hit' : st === 'missed' ? ', out of shots' : st === 'again' ? ', new version in progress' : '';
          return `<button type="button" data-i="${i}" class="${st === 'open' || st === 'again' ? '' : st}" ${i === S.idx ? 'aria-current="true"' : ''} aria-label="Mission ${i + 1}${lab}">${i + 1}${g ? `<span class="g" aria-hidden="true">${g}</span>` : ''}</button>`;
        }).join('') +
        `<span style="flex:1"></span><span class="mono muted" style="align-self:center">Code <b style="color:var(--ink)">${P.esc(S.seed)}</b></span>` +
        `<button type="button" class="btn small" id="to-debrief">Debrief</button>`;
      $('nav-q').querySelectorAll('button[data-i]').forEach((b) => b.addEventListener('click', () => { S.idx = +b.dataset.i; save(); renderMission(); }));
      $('to-debrief').addEventListener('click', renderDebrief);
    }

    function pipsHTML(it) {
      let h = '';
      for (let i = 0; i < 3; i++) {
        const cls = it.status === 'hit' && i === it.att - 1 ? 'won' : i < it.att ? 'used' : '';
        h += `<span class="pip ${cls}"></span>`;
      }
      const left = it.status === 'open' ? 3 - it.att : 0;
      return `<div class="pips" aria-label="${left} shots left">${h}<span style="margin-left:6px">${it.status === 'open' ? left + ' shots left' : ''}</span></div>`;
    }
    const fbHTML = (it) => (it.fb ? `<div class="feedback ${it.fb.type}">${it.fb.html}</div>` : '');
    function nextOpen(from) {
      const openish = (x) => x.status === 'open' || (x.status === 'missed' && (!x.rt || x.rt.status === 'open'));
      for (let k = 1; k <= COUNT; k++) { const j = (from + k) % COUNT; if (openish(S.items[j])) return j; }
      return Math.min(from + 1, COUNT - 1);
    }

    const api = {
      refreshFire() {
        const q = QS[S.idx], it = S.items[S.idx], fire = $('fire'), gate = $('gate');
        if (!fire || !gate) return;
        fire.disabled = !(gate.checked && (cfg.canFire ? cfg.canFire(q, it) : true));
      },
      save, rerender: () => renderMission(),
    };

    function renderTwin(i) {
      renderNav();
      const q = QS[i], tw = twinQ(i);
      const mission = document.querySelector('.mission');
      if (mission) mission.classList.add('solo');
      $('figure').innerHTML = '';
      $('console').innerHTML =
        `<div class="eyebrow">Mission ${q.n} of ${COUNT}</div>` +
        `<h2 class="q-title">${q.title}</h2>` +
        `<div class="twin-note"><b>Out of shots on this mission.</b> You won&rsquo;t be shown the answer, but here is a worked <b>example</b>. It is <b>not your question</b>: it is the same type of question with different numbers. Study the method, copy it into your workbook, then try a new version of the mission.</div>` +
        `<div class="solution"><h3>Worked example: ${tw.title}</h3><ol>${tw.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>` +
        `<div class="actions"><button class="btn primary" id="retake" type="button">Try a new version of this mission</button></div>`;
      $('retake').addEventListener('click', () => { S.items[i].rt = blank(); save(); renderMission(); });
      $('retake').focus({ preventScroll: true });
    }

    function renderMission() {
      const mission = document.querySelector('.mission');
      if (mission) mission.classList.remove('solo');
      const main = S.items[S.idx];
      if (main.status === 'missed' && !main.rt) { renderTwin(S.idx); return; }
      renderNav();
      const retake = !!main.rt;
      const q = retake ? retakeQ(S.idx) : QS[S.idx], it = retake ? main.rt : main;
      if (!retake && it.status === 'open' && !it.t0) { it.t0 = Date.now(); save(); }
      const done = it.status !== 'open';
      cfg.renderFigure(q, it, $('figure'), api);
      const last = S.idx === COUNT - 1;
      const fire = `<button class="btn primary" id="fire" type="submit" ${done ? 'disabled' : ''} style="align-self:flex-end">Fire</button>`;
      $('console').innerHTML =
        `<div class="eyebrow">Mission ${q.n} of ${COUNT}${retake ? ' &middot; new version' : ''}</div>` +
        `<h2 class="q-title">${q.title}</h2>` +
        (retake && !done ? `<div class="twin-note">This is a <b>new version</b> of the mission, with different numbers. Use the method from the worked example. It counts the same as the original.</div>` : '') +
        `<p class="prompt">${q.prompt}</p>` +
        (cfg.extra ? cfg.extra(q, it, done) : '') +
        `<form class="answer-form" id="fire-form" novalidate>` +
        `<label class="gate"><input type="checkbox" id="gate" ${it.gate || done ? 'checked' : ''} ${done ? 'disabled' : ''}><span>${(typeof cfg.gateText === 'function' ? cfg.gateText(q, it) : cfg.gateText) || 'My working is set out on paper: Given, Method, Working, Answer.'}</span></label>` +
        cfg.answerHTML(q, it, done, fire) +
        pipsHTML(it) + `</form>` +
        `<div id="fb" role="status" aria-live="polite" style="margin-top:12px">${fbHTML(it)}</div>` +
        (done
          ? (it.status === 'hit' ? `<div class="solution"><h3>Check your paper against this</h3><ol>${q.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>` : '') +
            `<div class="actions"><button class="btn primary" id="next" type="button">${last ? 'Finish and see debrief' : 'Next mission'}</button></div>`
          : '');
      if (done) {
        $('next').addEventListener('click', () => { if (last) renderDebrief(); else { S.idx = nextOpen(S.idx); save(); renderMission(); } });
        $('next').focus({ preventScroll: true });
        if (cfg.afterRender) cfg.afterRender(q, it, api, true);
        return;
      }
      const gate = $('gate');
      gate.addEventListener('change', () => { it.gate = gate.checked; api.refreshFire(); });
      $('fire-form').addEventListener('submit', (ev) => { ev.preventDefault(); if (!$('fire').disabled) shoot(q, it, main, retake); });
      if (cfg.afterRender) cfg.afterRender(q, it, api, false);
      api.refreshFire();
    }

    function shoot(q, it, main, retake) {
      cfg.collect(q, it);
      const r = cfg.evaluate(q, it);
      if (r.status === 'invalid') {
        it.fb = { type: '', html: r.html };
        $('fb').innerHTML = fbHTML(it);
        return;
      }
      it.att += 1;
      if (r.status === 'correct') {
        it.status = 'hit';
        it.fb = { type: 'hit', html: `<b>${HIT[it.att - 1]}</b> ${r.detail || ''}` };
      } else if (it.att >= 3) {
        it.status = 'missed';
        if (!retake) main.fast = Date.now() - (main.t0 || Date.now()) < FAST_MS;
        it.fb = { type: 'miss', html: retake ? '<b>Out of shots on the new version.</b> Bring your working to your teacher and talk it through together.' : '<b>Out of shots.</b>' };
      } else {
        it.fb = { type: 'miss', html: `<b>Shot wide.</b> ${r.msg || cfg.genericMiss}${it.att === 2 && cfg.nudge ? '<br><br>' + cfg.nudge(q, it, r) : ''}` };
      }
      save();
      renderMission();
    }

    /* ---- debrief ---- */
    const res = (x) => (x ? (x.status === 'hit' ? x.att : x.status === 'missed' ? 4 : 0) : 0);
    const record = () => ({ sets: S.sets || 0, items: S.items.map((it) => ({ m: res(it), r: it.rt ? res(it.rt) : 0, f: !!it.fast })) });
    function renderDebrief() {
      show('debrief');
      const solved = (it) => it.status === 'hit' || (it.rt && it.rt.status === 'hit');
      const hits = S.items.filter(solved).length;
      const first = S.items.filter((i) => i.status === 'hit' && i.att === 1).length;
      const retakes = S.items.filter((i) => i.rt).length;
      const left = S.items.filter((i) => i.status === 'open' || (i.status === 'missed' && (!i.rt || i.rt.status === 'open'))).length;
      $('stats').innerHTML =
        `<div class="stat"><div class="v">${hits}/${COUNT}</div><div class="l">Missions solved</div></div>` +
        `<div class="stat"><div class="v">${first}</div><div class="l">First-shot hits</div></div>` +
        `<div class="stat"><div class="v">${retakes}</div><div class="l">New versions needed</div></div>` +
        (left ? `<div class="stat"><div class="v">${left}</div><div class="l">Not finished</div></div>` : '');
      $('result-table').innerHTML =
        `<thead><tr><th>#</th><th>Mission</th><th>Type</th><th>Result</th><th class="num">Shots</th></tr></thead><tbody>` +
        S.items.map((it, i) => {
          const q = QS[i], rt = it.rt;
          let out, shots = it.att || '–';
          if (it.status === 'hit') out = '<span class="badge hit">✓ Hit</span>';
          else if (it.status === 'open') out = '<span class="muted">Not finished</span>';
          else if (!rt) out = '<span class="badge missed">✕ Missed</span> <span class="muted">try a new version</span>';
          else if (rt.status === 'hit') { out = '<span class="badge missed">✕ Missed</span> <span class="badge hit">✓ New version hit</span>'; shots = it.att + ' + ' + rt.att; }
          else if (rt.status === 'missed') { out = '<span class="badge missed">✕ Missed</span> <span class="badge missed">✕ New version missed</span>'; shots = it.att + ' + ' + rt.att; }
          else out = '<span class="badge missed">✕ Missed</span> <span class="muted">new version in progress</span>';
          return `<tr><td>${i + 1}</td><td>${q.title}</td><td class="muted">${q.cat}</td><td>${out}</td><td class="num">${shots}</td></tr>`;
        }).join('') + '</tbody>';
      $('logcode').textContent = P.makeLog(core.PREFIX, S.seed, record());
    }
    $('copylog').addEventListener('click', () => P.copyText($('logcode').textContent, (ok) => {
      $('copylog').textContent = ok ? 'Copied' : 'Select the code and copy it';
      setTimeout(() => ($('copylog').textContent = 'Copy code'), 1800);
    }));
    $('backto').addEventListener('click', () => { show('mission'); renderMission(); });
    $('again').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } S = null; fillStart(); show('brief'); });

    fillStart();
    return api;
  };
})(typeof window !== 'undefined' ? window : globalThis);
