/* 俄罗斯方块：7 种方块、旋转、消行计分、等级加速、下一块预览 */
(function (M) {
  'use strict';
  M.addCss('tetris', `.tt-layout{display:flex;gap:16px;align-items:flex-start}
  .tt-side{display:flex;flex-direction:column;gap:10px;min-width:110px}
  .tt-canvas{background:#0f172a;border:2px solid #334155;border-radius:5px;display:block}
  .tt-next{background:#0f172a;border:1px solid #334155;border-radius:5px;display:block}
  .tt-overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(15,23,42,.8);color:#fff;border-radius:5px;gap:8px}`);
  var COLS = 10, ROWS = 20, CELL = 18;
  var SHAPES = [
    { c: '#38bdf8', m: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] },
    { c: '#facc15', m: [[0,1,1,0],[0,1,1,0],[0,0,0,0],[0,0,0,0]] },
    { c: '#c084fc', m: [[0,1,0,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]] },
    { c: '#4ade80', m: [[0,1,1,0],[1,1,0,0],[0,0,0,0],[0,0,0,0]] },
    { c: '#f87171', m: [[1,1,0,0],[0,1,1,0],[0,0,0,0],[0,0,0,0]] },
    { c: '#60a5fa', m: [[1,0,0,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]] },
    { c: '#fb923c', m: [[0,0,1,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]] }
  ];
  function rotate(m) {
    var n = m.length, out = [];
    for (var r = 0; r < n; r++) { out[r] = []; for (var c = 0; c < n; c++) out[r][c] = m[n - 1 - c][r]; }
    return out;
  }
  M.registerGame({
    id: 'tetris', name: '俄罗斯方块', icon: '🧱', desc: '经典下落消除，旋转与预览',
    mount: function (parent, ctx) {
      var saver = ctx.gameSave('tetris'), saved = saver.load();
      var best = ctx.load('tetris:best', 0);
      var sh = M.gameShell(parent,
        '<div class="m-row"><span>得分 <b data-score>0</b></span><span>等级 <b data-level>1</b></span><span>消除 <b data-lines>0</b></span><span>最高 <b data-best>' + best + '</b></span></div>' +
        '<div class="m-row"><button class="m-btn sm" id="tt-pause">暂停</button><button class="m-btn sm" id="tt-restart">重开</button></div>',
        '← → 移动 · ↑ 旋转 · ↓ 加速下落 · 空格直接落下 · P 暂停');
      var box = document.createElement('div'); box.className = 'tt-layout'; box.style.position = 'relative';
      var canvas = document.createElement('canvas'); canvas.width = COLS * CELL; canvas.height = ROWS * CELL; canvas.className = 'tt-canvas';
      var side = document.createElement('div'); side.className = 'tt-side';
      side.innerHTML = '<div class="m-label">下一个</div><canvas class="tt-next" width="72" height="72"></canvas>' +
        '<div class="m-hint">得分规则<br>1行 100<br>2行 300<br>3行 500<br>4行 800</div>';
      box.appendChild(canvas); box.appendChild(side); sh.board.appendChild(box);
      var g = canvas.getContext('2d'), gn = side.querySelector('canvas').getContext('2d');
      var grid, cur, next, score, lines, level, paused, dead, timer;
      function snapshot() {
        return { grid: grid, cur: cur, next: next, score: score, lines: lines, level: level, paused: paused, dead: dead };
      }

      function makePiece() { var s = M.util.pick(SHAPES); return { m: s.m.map(function (r) { return r.slice(); }), c: s.c, x: 3, y: -1 }; }
      function collides(p, dx, dy, m) {
        m = m || p.m;
        for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) {
          if (!m[r][c]) continue;
          var x = p.x + c + dx, y = p.y + r + dy;
          if (x < 0 || x >= COLS || y >= ROWS) return true;
          if (y >= 0 && grid[y][x]) return true;
        }
        return false;
      }
      function lock() {
        for (var r = 0; r < cur.m.length; r++) for (var c = 0; c < cur.m[r].length; c++) {
          if (!cur.m[r][c]) continue;
          var y = cur.y + r; if (y < 0) { dead = true; return; }
          grid[y][cur.x + c] = cur.c;
        }
        var cleared = 0;
        for (var row = ROWS - 1; row >= 0; row--) {
          if (grid[row].every(function (v) { return !!v; })) { grid.splice(row, 1); grid.unshift(new Array(COLS).fill(null)); cleared++; row++; }
        }
        if (cleared) {
          score += [0, 100, 300, 500, 800][cleared] * level; lines += cleared;
          level = Math.floor(lines / 10) + 1; ctx.audio.win(); restartTimer();
        } else ctx.audio.click();
        cur = next; next = makePiece();
        if (collides(cur, 0, 0)) dead = true;
        updateHud(); draw(); saver.save(snapshot());
        if (dead) { ctx.audio.fail(); drawOverlay('游戏结束'); }
      }
      function step() { if (paused || dead) return; if (!collides(cur, 0, 1)) { cur.y++; saver.save(snapshot()); } else lock(); draw(); }
      function updateHud() {
        sh.hud.querySelector('[data-score]').textContent = score;
        sh.hud.querySelector('[data-level]').textContent = level;
        sh.hud.querySelector('[data-lines]').textContent = lines;
        sh.hud.querySelector('[data-best]').textContent = best;
      }
      function drawOverlay(text) {
        var o = document.createElement('div'); o.className = 'tt-overlay';
        o.innerHTML = '<h3>' + text + '</h3><button class="m-btn primary sm">再来一局</button>';
        o.querySelector('button').addEventListener('click', reset);
        box.appendChild(o);
      }
      function drawCell(g2, x, y, color, size) {
        g2.fillStyle = color; g2.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
        g2.fillStyle = 'rgba(255,255,255,.25)'; g2.fillRect(x * size + 2, y * size + 2, size - 4, 3);
      }
      function draw() {
        g.fillStyle = '#0f172a'; g.fillRect(0, 0, canvas.width, canvas.height);
        g.strokeStyle = 'rgba(148,163,184,.08)';
        for (var i = 1; i < COLS; i++) { g.beginPath(); g.moveTo(i * CELL, 0); g.lineTo(i * CELL, canvas.height); g.stroke(); }
        for (var j = 1; j < ROWS; j++) { g.beginPath(); g.moveTo(0, j * CELL); g.lineTo(canvas.width, j * CELL); g.stroke(); }
        for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (grid[r][c]) drawCell(g, c, r, grid[r][c], CELL);
        for (var mr = 0; mr < cur.m.length; mr++) for (var mc = 0; mc < cur.m[mr].length; mc++) {
          if (cur.m[mr][mc] && cur.y + mr >= 0) drawCell(g, cur.x + mc, cur.y + mr, cur.c, CELL);
        }
        gn.fillStyle = '#0f172a'; gn.fillRect(0, 0, 72, 72);
        for (var nr = 0; nr < next.m.length; nr++) for (var nc = 0; nc < next.m[nr].length; nc++) {
          if (next.m[nr][nc]) drawCell(gn, nc + 0.5, nr + 0.5, next.c, 15);
        }
      }
      function restartTimer() {
        if (timer) clearInterval(timer);
        timer = setInterval(step, Math.max(90, 620 - (level - 1) * 55));
      }
      function reset() {
        grid = Array.from({ length: ROWS }, function () { return new Array(COLS).fill(null); });
        score = 0; lines = 0; level = 1; paused = false; dead = false;
        cur = makePiece(); next = makePiece();
        var o = box.querySelector('.tt-overlay'); if (o) o.remove();
        sh.hud.querySelector('#tt-pause').textContent = '暂停';
        restartTimer(); updateHud(); draw(); saver.save(snapshot());
      }
      function onKey(e) {
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        var k = e.key.toLowerCase();
        if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].indexOf(k) >= 0) e.preventDefault();
        if (paused || dead) { if (k === 'p') { paused = false; draw(); sh.hud.querySelector('#tt-pause').textContent = '暂停'; saver.save(snapshot()); } return; }
        if (k === 'arrowleft' || k === 'a') { if (!collides(cur, -1, 0)) cur.x--; }
        else if (k === 'arrowright' || k === 'd') { if (!collides(cur, 1, 0)) cur.x++; }
        else if (k === 'arrowdown' || k === 's') { if (!collides(cur, 0, 1)) cur.y++; else lock(); }
        else if (k === 'arrowup' || k === 'w') {
          var rm = rotate(cur.m);
          if (!collides(cur, 0, 0, rm)) cur.m = rm;
          else if (!collides(cur, -1, 0, rm)) { cur.m = rm; cur.x--; }
          else if (!collides(cur, 1, 0, rm)) { cur.m = rm; cur.x++; }
        } else if (k === ' ') {
          while (!collides(cur, 0, 1)) cur.y++; lock();
        } else if (k === 'p') { paused = true; sh.hud.querySelector('#tt-pause').textContent = '继续'; }
        draw(); saver.save(snapshot());
        if (score > best) { best = score; ctx.save('tetris:best', best); updateHud(); }
      }
      document.addEventListener('keydown', onKey);
      sh.hud.querySelector('#tt-pause').addEventListener('click', function () {
        if (dead) return; paused = !paused;
        this.textContent = paused ? '继续' : '暂停'; draw(); saver.save(snapshot());
      });
      sh.hud.querySelector('#tt-restart').addEventListener('click', reset);
      if (saved && Array.isArray(saved.grid) && saved.grid.length === ROWS && saved.cur && saved.next) {
        grid = saved.grid; cur = saved.cur; next = saved.next;
        score = saved.score || 0; lines = saved.lines || 0; level = saved.level || 1;
        paused = !!saved.paused; dead = !!saved.dead;
        sh.hud.querySelector('#tt-pause').textContent = paused ? '继续' : '暂停';
        restartTimer(); updateHud(); draw();
        if (dead) drawOverlay('游戏结束');
      } else reset();
      return function () { saver.flush(); if (timer) clearInterval(timer); document.removeEventListener('keydown', onKey); };
    }
  });
})(window.Moyu);
