/* 2048：方向键/WASD/滑动，撤销一步、最高分、2048 达成提示 */
(function (M) {
  'use strict';
  M.addCss('game2048', `
  .g2048-grid{display:grid;grid-template-columns:repeat(4,88px);grid-template-rows:repeat(4,88px);gap:8px;background:#bbada0;padding:10px;border-radius:8px;user-select:none;touch-action:none}
  .g2048-cell{display:flex;align-items:center;justify-content:center;border-radius:5px;background:#cdc1b4;font-family:var(--mono-font);font-weight:800;font-size:30px;color:#776e65}
  .g2048-cell.v2{background:#eee4da}.g2048-cell.v4{background:#ede0c8}.g2048-cell.v8{background:#f2b179;color:#fff}
  .g2048-cell.v16{background:#f59563;color:#fff}.g2048-cell.v32{background:#f67c5f;color:#fff}
  .g2048-cell.v64{background:#f65e3b;color:#fff}.g2048-cell.v128{background:#edcf72;color:#fff;font-size:26px}
  .g2048-cell.v256{background:#edcc61;color:#fff;font-size:26px}.g2048-cell.v512{background:#edc850;color:#fff;font-size:26px}
  .g2048-cell.v1024{background:#edc53f;color:#fff;font-size:22px}.g2048-cell.v2048{background:#edc22e;color:#fff;font-size:22px}
  .g2048-cell.vbig{background:#3c3a32;color:#fff;font-size:20px}
  `);
  var N = 4;
  function empty() { return Array.from({ length: N }, function () { return [0, 0, 0, 0]; }); }
  function clone(b) { return b.map(function (r) { return r.slice(); }); }
  function addRandom(b) {
    var emptyCells = [];
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!b[r][c]) emptyCells.push([r, c]);
    if (!emptyCells.length) return false;
    var p = M.util.pick(emptyCells); b[p[0]][p[1]] = Math.random() < 0.9 ? 2 : 4; return true;
  }
  function slide(line) {
    var arr = line.filter(function (v) { return v > 0; }), gained = 0;
    for (var i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) { arr[i] *= 2; gained += arr[i]; arr.splice(i + 1, 1); }
    }
    while (arr.length < N) arr.push(0);
    return { arr: arr, gained: gained };
  }
  function canMove(b) {
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      if (!b[r][c]) return true;
      if (c < N - 1 && b[r][c] === b[r][c + 1]) return true;
      if (r < N - 1 && b[r][c] === b[r + 1][c]) return true;
    }
    return false;
  }
  M.registerGame({
    id: '2048', name: '2048', icon: '🔢', desc: '数字合成，支持撤销与最高分',
    mount: function (parent, ctx) {
      var board, score, best = ctx.load('2048:best', 0), undoState = null, won = false, over = false;
      var sh = M.gameShell(parent,
        '<div class="m-row"><span>得分 <b data-score>0</b></span><span>最高 <b data-best>' + best + '</b></span></div>' +
        '<div class="m-row"><button class="m-btn sm" id="g2048-undo">↩ 撤销</button><button class="m-btn sm" id="g2048-new">重开</button></div>',
        '方向键 / WASD 移动 · 支持鼠标拖拽滑动 · 合成到 2048 可继续挑战');
      var grid = document.createElement('div'); grid.className = 'g2048-grid';
      sh.board.appendChild(grid);

      function render() {
        var html = '';
        for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
          var v = board[r][c];
          var cls = 'g2048-cell' + (v ? (v <= 2048 ? ' v' + v : ' vbig') : '');
          html += '<div class="' + cls + '">' + (v || '') + '</div>';
        }
        grid.innerHTML = html;
        sh.hud.querySelector('[data-score]').textContent = score;
        sh.hud.querySelector('[data-best]').textContent = best;
        sh.hud.querySelector('#g2048-undo').disabled = !undoState;
        var ov = grid.querySelector('.game-overlay'); if (ov) ov.remove();
        if (over || won) {
          var o = document.createElement('div'); o.className = 'game-overlay';
          o.innerHTML = '<h3>' + (over ? '无路可走' : '达成 2048！') + '</h3><div class="m-hint">得分 ' + score + '</div>' +
            '<div class="m-row"><button class="m-btn primary sm" data-act="continue">' + (over ? '再来一局' : '继续挑战') + '</button></div>';
          o.querySelector('[data-act]').addEventListener('click', function () {
            if (over) reset(); else { won = false; o.remove(); }
          });
          grid.appendChild(o);
        }
        ctx.save('2048:save', { board: board, score: score, won: won, over: over });
      }
      function reset() {
        ctx.remove('2048:save');
        board = empty(); score = 0; undoState = null; won = false; over = false;
        addRandom(board); addRandom(board); render();
      }
      function move(dir) {
        if (over || won) return;
        var nb = clone(board), gained = 0, changed = false;
        function doLine(get, set) {
          for (var i = 0; i < N; i++) {
            var res = slide(get(nb, i));
            set(nb, i, res.arr); gained += res.gained;
            if (res.arr.some(function (v, k) { return v !== get(board, i)[k]; })) changed = true;
          }
        }
        if (dir === 'left') doLine(function (b, i) { return b[i]; }, function (b, i, a) { b[i] = a; });
        else if (dir === 'right') doLine(function (b, i) { return b[i].slice().reverse(); }, function (b, i, a) { b[i] = a.reverse(); });
        else if (dir === 'up') doLine(function (b, i) { return b.map(function (r) { return r[i]; }); }, function (b, i, a) { a.forEach(function (v, k) { b[k][i] = v; }); });
        else doLine(function (b, i) { return b.map(function (r) { return r[i]; }).reverse(); }, function (b, i, a) { a.reverse().forEach(function (v, k) { b[k][i] = v; }); });
        if (!changed) return;
        undoState = { b: clone(board), score: score };
        board = nb; score += gained;
        if (score > best) { best = score; ctx.save('2048:best', best); }
        addRandom(board);
        ctx.audio.click();
        if (!won && board.some(function (r) { return r.indexOf(2048) >= 0; })) {
          won = true; ctx.audio.win();
          if (M.recordActivity) M.recordActivity('win', '2048');
        }
        else if (!canMove(board)) { over = true; ctx.audio.fail(); }
        render();
      }
      function onKey(e) {
        var map = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' };
        var d = map[e.key.toLowerCase()];
        if (!d) return;
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        e.preventDefault(); move(d);
      }
      var sx = 0, sy = 0;
      function onTouchStart(e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; }
      function onTouchEnd(e) {
        var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      }
      document.addEventListener('keydown', onKey);
      grid.addEventListener('touchstart', onTouchStart, { passive: true });
      grid.addEventListener('touchend', onTouchEnd, { passive: true });
      sh.hud.querySelector('#g2048-new').addEventListener('click', reset);
      sh.hud.querySelector('#g2048-undo').addEventListener('click', function () {
        if (!undoState) return;
        board = undoState.b; score = undoState.score; undoState = null; over = false; won = false; render();
      });
      var saved = ctx.load('2048:save', null);
      if (saved && saved.board && saved.board.length === N && !saved.over) {
        board = saved.board; score = saved.score || 0; won = !!saved.won; over = false;
        render();
      } else reset();
      return function () {
        document.removeEventListener('keydown', onKey);
        grid.removeEventListener('touchstart', onTouchStart);
        grid.removeEventListener('touchend', onTouchEnd);
      };
    }
  });
})(window.Moyu);
