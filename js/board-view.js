(function (root) {
  'use strict';

  const KT = (root.KT = root.KT || {});
  const { SIZE, TOTAL } = KT.CONFIG;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  class BoardView {
    constructor(boardEl) {
      this.el = boardEl;
      this.squares = [];
      this.segments = [];
      this.closingLine = null;
      this.currentIdx = null;
      this._onSquareClick = null;
      this._build();
    }

    _build() {
      this.el.textContent = '';

      for (let i = 0; i < TOTAL; i++) {
        const col = KT.square.col(i);
        const row = KT.square.row(i);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'square ' + ((row + col) % 2 === 0 ? 'light' : 'dark');
        btn.dataset.index = String(i);
        btn.setAttribute('aria-label', 'Kotak ' + KT.square.name(i));

        const order = this._span('square__order', '');
        btn.appendChild(order);

        this.el.appendChild(btn);
        this.squares.push({ el: btn, order });
      }

      this.svg = document.createElementNS(SVG_NS, 'svg');
      this.svg.setAttribute('class', 'route');
      this.svg.setAttribute('viewBox', `0 0 ${SIZE} ${SIZE}`);
      this.svg.setAttribute('preserveAspectRatio', 'none');
      this.svg.setAttribute('aria-hidden', 'true');
      this.el.appendChild(this.svg);

      this.knight = document.createElement('div');
      this.knight.className = 'knight';
      this.knightBody = document.createElement('div');
      this.knightBody.className = 'knight__body';
      this.knightBody.appendChild(this._span('', '\u265E\uFE0E'));
      this.knight.appendChild(this.knightBody);
      this.el.appendChild(this.knight);

      this.el.addEventListener('click', (e) => {
        const target = e.target.closest('.square');
        if (target && this._onSquareClick) this._onSquareClick(Number(target.dataset.index));
      });
    }

    _span(className, text) {
      const s = document.createElement('span');
      if (className) s.className = className;
      s.textContent = text;
      return s;
    }

    onSquareClick(handler) {
      this._onSquareClick = handler;
    }

    setKnight(x, y, lift = 0) {
      this.knight.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
      this.knightBody.style.transform = `scale(${1 + 0.3 * lift})`;
      this.knightBody.style.setProperty('--lift', lift.toFixed(3));
    }

    setKnightAt(idx) {
      this.setKnight(KT.square.col(idx), KT.square.row(idx), 0);
    }

    markVisited(idx, order) {
      const sq = this.squares[idx];
      sq.el.classList.add('is-visited');
      sq.order.textContent = String(order);
    }

    setCurrent(idx) {
      if (this.currentIdx !== null) this.squares[this.currentIdx].el.classList.remove('is-current');
      this.currentIdx = idx;
      if (idx !== null) this.squares[idx].el.classList.add('is-current');
    }

    setStart(idx) {
      this.squares.forEach((s, i) => s.el.classList.toggle('is-start', i === idx));
    }

    setAttackers(list) {
      const set = new Set(list);
      this.squares.forEach((s, i) => s.el.classList.toggle('is-attack', set.has(i)));
    }

    _center(idx) {
      return { x: KT.square.col(idx) + 0.5, y: KT.square.row(idx) + 0.5 };
    }

    beginSegment(from) {
      const a = this._center(from);
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('x1', a.x);
      line.setAttribute('y1', a.y);
      line.setAttribute('x2', a.x);
      line.setAttribute('y2', a.y);
      this.svg.appendChild(line);
      this.segments.push(line);
      return line;
    }

    growSegment(line, x, y) {
      line.setAttribute('x2', x);
      line.setAttribute('y2', y);
    }

    addSegmentInstant(from, to) {
      const line = this.beginSegment(from);
      const b = this._center(to);
      this.growSegment(line, b.x, b.y);
    }

    beginClosing(from) {
      const a = this._center(from);
      const line = document.createElementNS(SVG_NS, 'line');
      line.setAttribute('class', 'route__closing');
      line.setAttribute('x1', a.x);
      line.setAttribute('y1', a.y);
      line.setAttribute('x2', a.x);
      line.setAttribute('y2', a.y);
      this.svg.appendChild(line);
      this.closingLine = line;
      return line;
    }

    addClosingInstant(from, to) {
      const line = this.beginClosing(from);
      const b = this._center(to);
      this.growSegment(line, b.x, b.y);
    }

    clearBoard() {
      this.squares.forEach((s) => {
        s.el.classList.remove('is-visited', 'is-current', 'is-start', 'is-attack');
        s.order.textContent = '';
      });
      this.currentIdx = null;
      while (this.svg.firstChild) this.svg.removeChild(this.svg.firstChild);
      this.segments = [];
      this.closingLine = null;
    }

    setRouteVisible(on) {
      this.el.classList.toggle('show-route', on);
    }

    setNumbersVisible(on) {
      this.el.classList.toggle('show-numbers', on);
    }

    setAttackVisible(on) {
      this.el.classList.toggle('show-attack', on);
    }
  }

  KT.BoardView = BoardView;
})(typeof window !== 'undefined' ? window : globalThis);
