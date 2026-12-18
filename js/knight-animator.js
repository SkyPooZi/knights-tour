(function (root) {
  'use strict';

  const KT = (root.KT = root.KT || {});

  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  class KnightAnimator {
    constructor(view) {
      this.view = view;
      this.speed = 5;
      this._active = null;
    }

    setSpeed(speed) {
      this.speed = Math.min(10, Math.max(1, Math.round(speed)));
    }

    get hopDuration() {
      return KT.CONFIG.HOP_MS[this.speed];
    }

    get gapDuration() {
      return KT.CONFIG.gapAfterHop(this.hopDuration);
    }

    cancel() {
      if (this._active) this._active.cancel();
    }

    _tween(duration, onFrame) {
      return new Promise((resolve) => {
        const startTime = performance.now();
        let raf = 0;
        let finished = false;

        const finish = (ok) => {
          if (finished) return;
          finished = true;
          cancelAnimationFrame(raf);
          if (this._active === handle) this._active = null;
          resolve(ok);
        };
        const handle = { cancel: () => finish(false) };
        this._active = handle;

        const tick = (now) => {
          const t = Math.min(1, (now - startTime) / Math.max(1, duration));
          onFrame(t);
          if (t >= 1) finish(true);
          else raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      });
    }

    idle(ms) {
      return this._tween(ms, () => {});
    }

    async hop(from, to) {
      const ax = KT.square.col(from);
      const ay = KT.square.row(from);
      const bx = KT.square.col(to);
      const by = KT.square.row(to);
      const line = this.view.beginSegment(from);

      const ok = await this._tween(this.hopDuration, (t) => {
        const e = easeInOutCubic(t);
        const x = ax + (bx - ax) * e;
        const y = ay + (by - ay) * e;
        this.view.setKnight(x, y, Math.sin(Math.PI * t));
        this.view.growSegment(line, x + 0.5, y + 0.5);
      });

      if (ok) {
        this.view.setKnight(bx, by, 0);
        this.view.growSegment(line, bx + 0.5, by + 0.5);
      }
      return ok;
    }

    async drawClosing(from, to) {
      const line = this.view.beginClosing(from);
      const ax = KT.square.col(from) + 0.5;
      const ay = KT.square.row(from) + 0.5;
      const bx = KT.square.col(to) + 0.5;
      const by = KT.square.row(to) + 0.5;

      const ok = await this._tween(Math.max(350, this.hopDuration), (t) => {
        const e = easeInOutCubic(t);
        this.view.growSegment(line, ax + (bx - ax) * e, ay + (by - ay) * e);
      });
      if (ok) this.view.growSegment(line, bx, by);
      return ok;
    }
  }

  KT.KnightAnimator = KnightAnimator;
})(typeof window !== 'undefined' ? window : globalThis);
