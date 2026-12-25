/* 扫雷：初级/中级/高级，首击安全、右键插旗、双击快速展开、最佳纪录 */
(function (M) {
  'use strict';
  var esc = M.util.esc;
  M.addCss('minesweeper', `
  .ms-grid{display:grid;gap:1px;background:#94a3b8;border:2px solid #94a3b8;border-radius:3px;user-select:none}
  .ms-cell{display:flex;align-items:center;justify-content:center;width:var(--cs);height:var(--cs);background:#e2e8f0;border:1px solid #cbd5e1;font-family:var(--mono-font);font-weight:700;font-size:calc(var(--cs)*.52);cursor:pointer;color:#334155;padding:0}
  .ms-cell:hover:not(.open){background:#f1f5f9}
  .ms-cell.open{background:#f8fafc;border-color:#e2e8f0;cursor:default}
  .ms-cell.flag{color:#dc2626}
  .ms-cell.mine{background:#fee2e2;color:#111}
  .ms-cell.boom{background:#ef4444}
  .ms-cell.n1{color:#2563eb}.ms-cell.n2{color:#16a34a}.ms-cell.n3{color:#dc2626}.ms-cell.n4{color:#7c3aed}
  .ms-cell.n5{color:#b45309}.ms-cell.n6{color:#0891b2}.ms-cell.n7{color:#334155}.ms-cell.n8{color:#64748b}
  .ms-face{font-size:18px;line-height:1}
  `);
  var LEVELS = {
    beginner: { name: '初级', rows: 9, cols: 9, mines: 10, cs: 30 },
    intermediate: { name: '中级', rows: 16, cols: 16, mines: 40, cs: 26 },
    expert: { name: '高级', rows: 16, cols: 30, mines: 99, cs: 24 }
  };
  function neighbors(r, c, rows, cols) {
    var out = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      var nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]);
    }
    return out;
  }
  M.registerGame({
    id: 'minesweeper', name: '扫雷', icon: '💣', desc: '经典扫雷，首击必安全',
    mount: function (parent, ctx) {
      var level = ctx.load('minesweeper:level', 'beginner');
      if (!LEVELS[level]) level = 'beginner';
      var cfg = LEVELS[level], cells = [], started = false, over = false, win = false;
      var flags = 0, opened = 0, seconds = 0, timer = null;
      var sh = M.gameShell(parent,
        '<div class="m-row"><button class="m-btn sm" data-level="beginner">初级</button><button class="m-btn sm" data-level="intermediate">中级</button><button class="m-btn sm" data-level="expert">高级</button></div>' +
        '<div class="m-row"><span>💣 <b data-mines>10</b></span><button class="m-btn sm" id="ms-reset">🙂</button><span>⏱ <b data-time>00:00</b></span></div>',
        '左键翻开 · 右键插旗 · 双击数字快速展开周围 · 第一次点击绝对安全');
      sh.board.style.overflow = 'auto';
      sh.board.style.maxWidth = '100%';

      function bestKey() { return 'minesweeper:best:' + level; }
      function saveKey() { return 'minesweeper:save:' + level; }
      function saveState() {
        ctx.save(saveKey(), { cells: cells, started: started, over: over, win: win, flags: flags, opened: opened, seconds: seconds });
      }
      function startTimer() {
        timer = setInterval(function () {
          seconds++;
          var el = sh.hud.querySelector('[data-time]'); if (el) el.textContent = ctx.fmtTime(seconds);
          if (seconds % 5 === 0) saveState();
        }, 1000);
      }
      function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
      function draw() {
        var grid = document.createElement('div');
        grid.className = 'ms-grid';
        grid.style.gridTemplateColumns = 'repeat(' + cfg.cols + ', var(--cs))';
        grid.style.setProperty('--cs', cfg.cs + 'px');
        var html = '';
        for (var r = 0; r < cfg.rows; r++) for (var c = 0; c < cfg.cols; c++) {
          var cell = cells[r][c];
          var cls = 'ms-cell' + (cell.open ? ' open' : '') + (cell.flag ? ' flag' : '') +
            (cell.boom ? ' boom' : '') + (cell.open && cell.mine ? ' mine' : '') +
            (cell.open && !cell.mine && cell.n ? ' n' + cell.n : '');
          var txt = cell.boom ? '💥' : cell.flag ? '🚩' : cell.open ? (cell.mine ? '💣' : (cell.n || '')) : '';
          html += '<button class="' + cls + '" data-r="' + r + '" data-c="' + c + '">' + txt + '</button>';
        }
        grid.innerHTML = html;
        sh.board.innerHTML = '';
        sh.board.appendChild(grid);
        sh.hud.querySelector('[data-mines]').textContent = Math.max(0, cfg.mines - flags);
        sh.hud.querySelector('[data-time]').textContent = ctx.fmtTime(seconds);
        sh.hud.querySelector('#ms-reset').textContent = win ? '😎' : over ? '😵' : '🙂';
        saveState();
      }
      function reset() {
        stopTimer(); ctx.remove(saveKey());
        started = false; over = false; win = false; flags = 0; opened = 0; seconds = 0;
        cells = [];
        for (var r = 0; r < cfg.rows; r++) {
          cells[r] = [];
          for (var c = 0; c < cfg.cols; c++) cells[r][c] = { mine: false, open: false, flag: false, n: 0, boom: false };
        }
        draw();
      }
      function plant(sr, sc) {
        var safe = {};
        [[sr, sc]].concat(neighbors(sr, sc, cfg.rows, cfg.cols)).forEach(function (p) { safe[p[0] + ',' + p[1]] = true; });
        var placed = 0, guard = 0;
        while (placed < cfg.mines && guard++ < 10000) {
          var r = ctx.rand(0, cfg.rows - 1), c = ctx.rand(0, cfg.cols - 1);
          if (cells[r][c].mine || safe[r + ',' + c]) continue;
          cells[r][c].mine = true; placed++;
        }
        for (var i = 0; i < cfg.rows; i++) for (var j = 0; j < cfg.cols; j++) {
          if (!cells[i][j].mine) cells[i][j].n = neighbors(i, j, cfg.rows, cfg.cols).filter(function (p) { return cells[p[0]][p[1]].mine; }).length;
        }
      }
      function openCell(r, c) {
        if (over || !cells[r][c]) return;
        var cell = cells[r][c];
        if (cell.open || cell.flag) return;
        if (!started) {
          started = true; plant(r, c); startTimer();
        }
        if (cell.mine) {
          cell.boom = true; over = true; stopTimer(); ctx.audio.fail();
          for (var i = 0; i < cfg.rows; i++) for (var j = 0; j < cfg.cols; j++) if (cells[i][j].mine) cells[i][j].open = true;
          draw(); return;
        }
        var stack = [[r, c]], count = 0;
        while (stack.length) {
          var p = stack.pop(), cr = p[0], cc = p[1], cur = cells[cr][cc];
          if (cur.open || cur.flag) continue;
          cur.open = true; count++;
          if (cur.n === 0) neighbors(cr, cc, cfg.rows, cfg.cols).forEach(function (q) {
            if (!cells[q[0]][q[1]].open && !cells[q[0]][q[1]].flag) stack.push(q);
          });
        }
        opened += count;
        ctx.audio.click();
        if (opened === cfg.rows * cfg.cols - cfg.mines) {
          over = true; win = true; stopTimer();
          var old = ctx.load(bestKey(), 0);
          if (!old || seconds < old) ctx.save(bestKey(), seconds);
          ctx.audio.win();
          ctx.toast('扫雷胜利！用时 ' + ctx.fmtTime(seconds) + (old ? '（最佳 ' + ctx.fmtTime(Math.min(old, seconds)) + '）' : ''));
          if (M.recordActivity) M.recordActivity('win', 'minesweeper');
        }
        draw();
      }
      function chord(r, c) {
        var cell = cells[r][c];
        if (!cell.open || !cell.n || over) return;
        var ns = neighbors(r, c, cfg.rows, cfg.cols);
        var f = ns.filter(function (p) { return cells[p[0]][p[1]].flag; }).length;
        if (f !== cell.n) return;
        ns.forEach(function (p) { if (!cells[p[0]][p[1]].flag) openCell(p[0], p[1]); });
      }
      function tryRestore() {
        stopTimer();
        var saved = ctx.load(saveKey(), null);
        if (saved && saved.cells && saved.cells.length === cfg.rows && !(saved.over && !saved.win)) {
          cells = saved.cells; started = !!saved.started; over = !!saved.over; win = !!saved.win;
          flags = saved.flags || 0; opened = saved.opened || 0; seconds = saved.seconds || 0;
          if (started && !over) startTimer();
          draw(); return true;
        }
        return false;
      }
      sh.hud.querySelectorAll('[data-level]').forEach(function (b) {
        b.addEventListener('click', function () {
          level = b.dataset.level; cfg = LEVELS[level]; ctx.save('minesweeper:level', level);
          sh.hud.querySelectorAll('[data-level]').forEach(function (x) { x.classList.toggle('primary', x === b); });
          if (!tryRestore()) reset();
        });
      });
      sh.hud.querySelector('[data-level="' + level + '"]').classList.add('primary');
      sh.hud.querySelector('#ms-reset').addEventListener('click', reset);
      sh.board.addEventListener('click', function (e) {
        var b = e.target.closest('[data-r]'); if (!b) return;
        openCell(+b.dataset.r, +b.dataset.c);
      });
      sh.board.addEventListener('dblclick', function (e) {
        var b = e.target.closest('[data-r]'); if (!b) return;
        chord(+b.dataset.r, +b.dataset.c);
      });
      sh.board.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        var b = e.target.closest('[data-r]'); if (!b || over) return;
        var cell = cells[+b.dataset.r][+b.dataset.c];
        if (cell.open) return;
        cell.flag = !cell.flag; flags += cell.flag ? 1 : -1; ctx.audio.pop(); draw();
      });
      if (!tryRestore()) reset();
      return stopTimer;
    }
  });
})(window.Moyu);
