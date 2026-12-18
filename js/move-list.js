(function (root) {
  'use strict';

  const KT = (root.KT = root.KT || {});

  class MoveList {
    constructor(listEl) {
      this.el = listEl;
      this.current = null;
    }

    clear() {
      this.el.textContent = '';
      this.current = null;
    }

    add(order, squareName) {
      const li = document.createElement('li');
      li.className = 'move';

      const n = document.createElement('span');
      n.className = 'move__n';
      n.textContent = String(order);

      const sq = document.createElement('span');
      sq.className = 'move__sq';
      sq.textContent = squareName;

      li.append(n, sq);
      this.el.appendChild(li);

      if (this.current) this.current.classList.remove('is-current');
      li.classList.add('is-current');
      this.current = li;

      this.el.scrollTop = this.el.scrollHeight;
    }
  }

  KT.MoveList = MoveList;
})(typeof window !== 'undefined' ? window : globalThis);
