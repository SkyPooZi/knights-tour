(function (root) {
  'use strict';

  const KT = (root.KT = root.KT || {});
  const { SIZE, TOTAL, KNIGHT_MOVES } = KT.CONFIG;

  const NEIGHBORS = (() => {
    const list = [];
    for (let i = 0; i < TOTAL; i++) {
      const col = i % SIZE;
      const row = Math.floor(i / SIZE);
      const next = [];
      for (const [dc, dr] of KNIGHT_MOVES) {
        const c = col + dc;
        const r = row + dr;
        if (c >= 0 && c < SIZE && r >= 0 && r < SIZE) next.push(r * SIZE + c);
      }
      list.push(next);
    }
    return list;
  })();

  const CENTER_DIST = (() => {
    const mid = (SIZE - 1) / 2;
    return Array.from({ length: TOTAL }, (_, i) => {
      const dc = (i % SIZE) - mid;
      const dr = Math.floor(i / SIZE) - mid;
      return dc * dc + dr * dr;
    });
  })();

  function areAttacking(a, b) {
    return NEIGHBORS[a].includes(b);
  }

  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  function solve(options) {
    const {
      start,
      closed = false,
      backtracking = true,
      nodeLimit = 3000000,
      timeLimitMs = 8000,
    } = options;

    const visited = new Uint8Array(TOTAL);
    const path = [start];
    visited[start] = 1;

    const stats = { nodes: 0, backtracks: 0, ms: 0, aborted: false };
    const t0 = now();

    function degree(sq) {
      let d = 0;
      const nb = NEIGHBORS[sq];
      for (let k = 0; k < nb.length; k++) if (!visited[nb[k]]) d++;
      return d;
    }

    function candidates(cur) {
      const list = [];
      const nb = NEIGHBORS[cur];
      for (let k = 0; k < nb.length; k++) {
        const sq = nb[k];
        if (visited[sq]) continue;
        let second = 0;
        const nb2 = NEIGHBORS[sq];
        for (let j = 0; j < nb2.length; j++) if (!visited[nb2[j]]) second += degree(nb2[j]);
        list.push({ sq, deg: degree(sq), second });
      }
      list.sort(
        (a, b) =>
          a.deg - b.deg ||
          a.second - b.second ||
          CENTER_DIST[b.sq] - CENTER_DIST[a.sq] ||
          a.sq - b.sq
      );
      return list.map((c) => c.sq);
    }

    function isFeasible(cur) {
      if (path.length === TOTAL) return !closed || areAttacking(cur, start);

      let deadEnds = 0;
      for (let u = 0; u < TOTAL; u++) {
        if (visited[u]) continue;
        let onward = 0;
        let entry = 0;
        const nb = NEIGHBORS[u];
        for (let k = 0; k < nb.length; k++) {
          const m = nb[k];
          if (!visited[m]) onward++;
          else if (m === cur) entry = 1;
        }
        if (onward + entry === 0) return false;
        if (onward === 0) {
          deadEnds++;
          if (deadEnds > 1) return false;
          if (closed && !areAttacking(u, start)) return false;
        }
      }

      if (closed) {
        let free = false;
        const nbStart = NEIGHBORS[start];
        for (let k = 0; k < nbStart.length; k++) {
          if (!visited[nbStart[k]]) {
            free = true;
            break;
          }
        }
        if (!free) return false;
      }
      return true;
    }

    function runGreedy() {
      let cur = start;
      while (path.length < TOTAL) {
        stats.nodes++;
        const cand = candidates(cur);
        if (cand.length === 0) return;
        cur = cand[0];
        visited[cur] = 1;
        path.push(cur);
      }
    }

    function search(cur) {
      if (path.length === TOTAL) return !closed || areAttacking(cur, start);

      stats.nodes++;
      if (stats.nodes > nodeLimit || ((stats.nodes & 1023) === 0 && now() - t0 > timeLimitMs)) {
        stats.aborted = true;
        return false;
      }
      if (!isFeasible(cur)) {
        stats.backtracks++;
        return false;
      }

      const cand = candidates(cur);
      for (let k = 0; k < cand.length; k++) {
        const next = cand[k];
        visited[next] = 1;
        path.push(next);
        if (search(next)) return true;
        if (stats.aborted) return false;
        path.pop();
        visited[next] = 0;
        stats.backtracks++;
      }
      return false;
    }

    let complete;
    if (backtracking) {
      complete = search(start);
    } else {
      runGreedy();
      complete = path.length === TOTAL;
    }

    stats.ms = now() - t0;

    const resultPath = complete || !backtracking ? path.slice() : [start];
    return {
      path: resultPath,
      complete,
      closed: complete && areAttacking(resultPath[TOTAL - 1], start),
      stats,
    };
  }

  KT.NEIGHBORS = NEIGHBORS;
  KT.areAttacking = areAttacking;
  KT.solve = solve;
})(typeof window !== 'undefined' ? window : globalThis);
