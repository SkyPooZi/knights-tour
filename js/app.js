(function () {
  'use strict';

  const KT = window.KT;
  const { TOTAL } = KT.CONFIG;
  const name = KT.square.name;
  const $ = (id) => document.getElementById(id);

  const view = new KT.BoardView($('board'));
  const animator = new KT.KnightAnimator(view);
  const moveList = new KT.MoveList($('moveList'));

  const el = {
    startLabel: $('startLabel'),
    progressChip: $('progressChip'),
    modeChip: $('modeChip'),
    algoChip: $('algoChip'),
    modeHint: $('modeHint'),
    algoSelect: $('algoSelect'),
    speedRange: $('speedRange'),
    speedOut: $('speedOut'),
    toggleRoute: $('toggleRoute'),
    toggleNumbers: $('toggleNumbers'),
    toggleAttack: $('toggleAttack'),
    btnPlay: $('btnPlay'),
    btnStep: $('btnStep'),
    btnFinish: $('btnFinish'),
    btnRandom: $('btnRandom'),
    btnReset: $('btnReset'),
    statusMsg: $('statusMsg'),
    statStart: $('statStart'),
    statEnd: $('statEnd'),
    statNodes: $('statNodes'),
    statBacktracks: $('statBacktracks'),
    statTime: $('statTime'),
    statResult: $('statResult'),
  };

  const state = {
    start: 0,
    mode: 'open',
    algo: 'backtracking',
    tour: null,
    step: 1,
    status: 'idle',
    busy: false,
    runId: 0,
  };

  let loopActive = false;

  const fmt = (n) => n.toLocaleString('id-ID');

  function setStatus(text, kind) {
    el.statusMsg.textContent = text;
    el.statusMsg.classList.toggle('is-warn', kind === 'warn');
    el.statusMsg.classList.toggle('is-done', kind === 'done');
  }

  function updateLabels() {
    const closed = state.mode === 'closed';
    el.startLabel.textContent = 'Start di ' + name(state.start);
    el.statStart.textContent = name(state.start);
    el.modeChip.textContent = closed ? 'Closed tour' : 'Open tour';
    el.algoChip.textContent =
      state.algo === 'backtracking' ? 'Warnsdorff + Backtracking' : 'Warnsdorff saja';
    el.modeHint.textContent = closed
      ? 'Kotak terakhir harus attacking square dari kotak awal, jadi kuda bisa kembali ke start.'
      : 'Tour boleh berakhir di kotak mana pun.';
  }

  function updateProgress() {
    el.progressChip.textContent = `${state.step} / ${TOTAL}`;
  }

  function updateButtons() {
    const playing = state.status === 'playing';
    const labels = { idle: 'Mulai', playing: 'Jeda', paused: 'Lanjutkan', done: 'Ulangi' };
    el.btnPlay.textContent = labels[state.status];
    el.btnStep.disabled = state.status === 'done' || state.busy || playing;
    el.btnFinish.disabled = state.status === 'done';
  }

  function clearStats() {
    el.statEnd.textContent = '-';
    el.statNodes.textContent = '-';
    el.statBacktracks.textContent = '-';
    el.statTime.textContent = '-';
    el.statResult.textContent = '-';
  }

  function showStats(result) {
    const { stats } = result;
    el.statNodes.textContent = fmt(stats.nodes);
    el.statBacktracks.textContent = fmt(stats.backtracks);
    el.statTime.textContent = stats.ms < 10 ? stats.ms.toFixed(2) + ' ms' : stats.ms.toFixed(0) + ' ms';
    const last = result.path[result.path.length - 1];
    el.statEnd.textContent = result.complete || result.path.length > 1 ? name(last) : '-';

    if (!result.complete) el.statResult.textContent = stats.aborted ? 'Dihentikan' : 'Buntu';
    else el.statResult.textContent = result.closed ? 'Closed tour' : 'Open tour';
  }

  function resetVisual() {
    state.runId++;
    animator.cancel();
    view.clearBoard();
    moveList.clear();

    view.setStart(state.start);
    view.setAttackers(state.mode === 'closed' ? KT.NEIGHBORS[state.start] : []);
    view.setKnightAt(state.start);
    view.markVisited(state.start, 1);
    view.setCurrent(state.start);
    moveList.add(1, name(state.start));

    state.step = 1;
    state.status = 'idle';
    state.busy = false;
    updateProgress();
    updateButtons();
    setStatus('Tekan Mulai untuk menjalankan tour dari ' + name(state.start) + ', atau klik kotak lain untuk memindahkan kuda.');
  }

  function invalidate() {
    state.tour = null;
    clearStats();
    updateLabels();
    resetVisual();
  }

  function ensureTour() {
    if (state.tour) return true;

    const result = KT.solve({
      start: state.start,
      closed: state.mode === 'closed',
      backtracking: state.algo === 'backtracking',
    });
    state.tour = result;
    showStats(result);
    updateProgress();

    if (result.path.length < 2) {
      const reason = result.stats.aborted
        ? 'Pencarian dihentikan karena melewati batas waktu / node.'
        : 'Tidak ada rute dari kotak ini.';
      setStatus(reason + ' Coba kotak awal lain.', 'warn');
      state.tour = null;
      return false;
    }
    return true;
  }

  async function advance() {
    const path = state.tour.path;
    const from = path[state.step - 1];
    const to = path[state.step];

    state.busy = true;
    updateButtons();
    try {
      const ok = await animator.hop(from, to);
      if (!ok) return false;

      state.step++;
      view.markVisited(to, state.step);
      view.setCurrent(to);
      moveList.add(state.step, name(to));
      updateProgress();

      return await animator.idle(animator.gapDuration);
    } finally {
      state.busy = false;
      updateButtons();
    }
  }

  async function playLoop() {
    if (loopActive) return;
    loopActive = true;
    const id = state.runId;
    try {
      while (state.status === 'playing' && id === state.runId && state.step < state.tour.path.length) {
        const ok = await advance();
        if (!ok) break;
      }
      if (id === state.runId && state.status === 'playing') await complete();
    } finally {
      loopActive = false;
    }
  }

  async function complete(skipAnimation = false) {
    const id = state.runId;
    const tour = state.tour;
    const path = tour.path;
    const last = path[path.length - 1];

    if (state.mode === 'closed' && tour.complete && tour.closed) {
      if (skipAnimation) view.addClosingInstant(last, state.start);
      else {
        const ok = await animator.drawClosing(last, state.start);
        if (!ok || id !== state.runId) return;
      }
    }

    state.status = 'done';
    updateButtons();
    showResult();
  }

  function showResult() {
    const t = state.tour;
    const last = name(t.path[t.path.length - 1]);
    const start = name(state.start);

    if (!t.complete) {
      setStatus(
        `Warnsdorff tanpa backtracking buntu di langkah ke-${t.path.length} (${last}). ` +
          'Ganti algoritma ke Warnsdorff + Backtracking untuk mendapat tour lengkap.',
        'warn'
      );
    } else if (state.mode === 'closed' && !t.closed) {
      setStatus(
        `Tour lengkap 64 kotak, tapi ${last} tidak menyerang ${start}, jadi ini bukan closed tour. ` +
          'Coba Warnsdorff + Backtracking.',
        'warn'
      );
    } else if (state.mode === 'closed') {
      setStatus(
        `Closed tour selesai. ${last} adalah attacking square dari ${start}, jadi kuda bisa kembali ke kotak awal (garis putus-putus).`,
        'done'
      );
    } else {
      setStatus(`Open tour selesai: 64 kotak dikunjungi satu kali, berakhir di ${last}.`, 'done');
    }
  }

  function play() {
    if (state.status === 'done') resetVisual();
    if (state.status === 'playing') return pause();
    if (!ensureTour()) return;

    state.status = 'playing';
    updateButtons();
    setStatus('Kuda sedang berjalan…');
    playLoop();
  }

  function pause() {
    state.status = 'paused';
    updateButtons();
    setStatus('Dijeda di langkah ke-' + state.step + '. Tekan Lanjutkan atau Satu langkah.');
  }

  async function stepOnce() {
    if (state.busy || state.status === 'done' || state.status === 'playing') return;
    if (!ensureTour()) return;

    state.status = 'paused';
    if (state.step >= state.tour.path.length) {
      await complete();
      return;
    }
    const ok = await advance();
    if (ok && state.step >= state.tour.path.length) await complete();
    updateButtons();
  }

  function finishInstant() {
    if (state.status === 'done') return;
    if (!ensureTour()) return;

    state.runId++;
    animator.cancel();
    state.busy = false;

    const path = state.tour.path;
    view.clearBoard();
    moveList.clear();
    view.setStart(state.start);
    view.setAttackers(state.mode === 'closed' ? KT.NEIGHBORS[state.start] : []);

    path.forEach((sq, i) => {
      if (i > 0) view.addSegmentInstant(path[i - 1], sq);
      view.markVisited(sq, i + 1);
      moveList.add(i + 1, name(sq));
    });
    view.setCurrent(path[path.length - 1]);
    view.setKnightAt(path[path.length - 1]);
    state.step = path.length;
    updateProgress();

    state.status = 'paused';
    complete(true);
  }

  function setStart(idx) {
    state.start = idx;
    invalidate();
  }

  view.onSquareClick((idx) => {
    if (idx === state.start && state.step === 1 && state.status === 'idle') return;
    setStart(idx);
  });

  el.btnPlay.addEventListener('click', play);
  el.btnStep.addEventListener('click', stepOnce);
  el.btnFinish.addEventListener('click', finishInstant);
  el.btnReset.addEventListener('click', resetVisual);
  el.btnRandom.addEventListener('click', () => {
    let idx;
    do idx = Math.floor(Math.random() * TOTAL);
    while (idx === state.start);
    setStart(idx);
  });

  document.querySelectorAll('input[name="mode"]').forEach((radio) =>
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      state.mode = radio.value;
      invalidate();
    })
  );

  el.algoSelect.addEventListener('change', () => {
    state.algo = el.algoSelect.value;
    invalidate();
  });

  el.speedRange.addEventListener('input', () => {
    animator.setSpeed(Number(el.speedRange.value));
    el.speedOut.textContent = el.speedRange.value;
  });

  el.toggleRoute.addEventListener('change', () => view.setRouteVisible(el.toggleRoute.checked));
  el.toggleNumbers.addEventListener('change', () => view.setNumbersVisible(el.toggleNumbers.checked));
  el.toggleAttack.addEventListener('change', () => view.setAttackVisible(el.toggleAttack.checked));

  animator.setSpeed(Number(el.speedRange.value));
  view.setRouteVisible(el.toggleRoute.checked);
  view.setNumbersVisible(el.toggleNumbers.checked);
  view.setAttackVisible(el.toggleAttack.checked);
  clearStats();
  updateLabels();
  resetVisual();
})();
