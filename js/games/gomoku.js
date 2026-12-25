/* 五子棋：15x15 棋盘，本地双人 / 简单人机 AI，悔棋与胜负判定 */
(function (M) {
  'use strict';
  M.addCss('gomoku', `.gm-canvas{background:#e8c48b;border:2px solid #a67c46;border-radius:4px;display:block;cursor:pointer}`);
  var N = 15, STEP = 24, PAD = 12, DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  M.registerGame({
    id: 'gomoku', name: '五子棋', icon: '⚫', desc: '双人博弈或挑战简单 AI',
    mount: function (parent, ctx) {
      var saver = ctx.gameSave('gomoku'), saved = saver.load();
      var ai = ctx.load('gomoku:ai', true) !== false, board, moves, turn, winner, busy = false, destroyed = false;
      function snapshot() { return { board: board, moves: moves, turn: turn, winner: winner, ai: ai }; }
      var sh = M.gameShell(parent,
        '<div class="m-row"><button class="m-btn sm" id="gm-mode">对手：AI</button><span>当前：<b data-turn>● 黑棋</b></span></div>' +
        '<div class="m-row"><button class="m-btn sm" id="gm-undo">↩ 悔棋</button><button class="m-btn sm" id="gm-restart">重开</button></div>',
        '点击交叉点落子 · 先连成五子获胜 · AI 模式下你执黑先行');
      var canvas = document.createElement('canvas');
      canvas.width = N * STEP; canvas.height = N * STEP; canvas.className = 'gm-canvas';
      sh.board.appendChild(canvas);
      var g = canvas.getContext('2d');

      function xy(i) { return PAD + i * STEP; }
      function inBoard(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }
      function checkWin(r, c, who) {
        return DIRS.some(function (d) {
          var cnt = 1;
          for (var s = -1; s <= 1; s += 2) {
            var nr = r + d[0] * s, nc = c + d[1] * s, k = 0;
            while (inBoard(nr, nc) && board[nr][nc] === who) { k++; nr += d[0] * s; nc += d[1] * s; }
            cnt += k;
          }
          return cnt >= 5;
        });
      }
      function scoreAt(r, c, who) {
        var total = 0;
        DIRS.forEach(function (d) {
          var cnt = 1, gap = 0;
          for (var s = -1; s <= 1; s += 2) {
            var nr = r + d[0] * s, nc = c + d[1] * s;
            for (var k = 0; k < 4 && inBoard(nr, nc); k++) {
              if (board[nr][nc] === who) cnt++;
              else if (!board[nr][nc] && !gap) gap++;
              else break;
              nr += d[0] * s; nc += d[1] * s;
            }
          }
          if (gap <= 1) total += Math.pow(cnt, 3);
        });
        return total;
      }
      function aiMove() {
        var cands = [], hasStone = false;
        for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
          if (board[r][c]) { hasStone = true; continue; }
          if (!hasStone) { cands.push([r, c]); continue; }
          var near = false;
          for (var dr = -2; dr <= 2 && !near; dr++) for (var dc = -2; dc <= 2; dc++) {
            if (inBoard(r + dr, c + dc) && board[r + dr][c + dc]) { near = true; break; }
          }
          if (near) cands.push([r, c]);
        }
        if (!cands.length) return;
        var best = -1, bestP = null;
        cands.forEach(function (p) {
          var v = scoreAt(p[0], p[1], 2) * 1.05 + scoreAt(p[0], p[1], 1) + Math.random() * 3;
          if (v > best) { best = v; bestP = p; }
        });
        if (bestP) place(bestP[0], bestP[1]);
      }
      function draw() {
        g.fillStyle = '#e8c48b'; g.fillRect(0, 0, canvas.width, canvas.height);
        g.strokeStyle = '#7c5a32'; g.lineWidth = 1;
        for (var i = 0; i < N; i++) {
          g.beginPath(); g.moveTo(xy(0), xy(i)); g.lineTo(xy(N - 1), xy(i)); g.stroke();
          g.beginPath(); g.moveTo(xy(i), xy(0)); g.lineTo(xy(i), xy(N - 1)); g.stroke();
        }
        [[3, 3], [3, 11], [11, 3], [11, 11], [7, 7]].forEach(function (p) {
          g.fillStyle = '#7c5a32'; g.beginPath(); g.arc(xy(p[0]), xy(p[1]), 2.5, 0, Math.PI * 2); g.fill();
        });
        for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
          if (!board[r][c]) continue;
          g.beginPath(); g.arc(xy(c), xy(r), STEP * .42, 0, Math.PI * 2);
          g.fillStyle = board[r][c] === 1 ? '#111827' : '#f8fafc'; g.fill();
          g.strokeStyle = board[r][c] === 1 ? '#000' : '#94a3b8'; g.stroke();
        }
        if (winner) {
          g.fillStyle = 'rgba(255,255,255,.86)'; g.fillRect(40, canvas.height / 2 - 38, canvas.width - 80, 76);
          g.fillStyle = '#1e293b'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center';
          g.fillText(winner === 3 ? '平局' : (winner === 1 ? '黑棋获胜' : '白棋获胜'), canvas.width / 2, canvas.height / 2 + 7);
        }
      }
      function updateHud() {
        sh.hud.querySelector('[data-turn]').textContent = winner ? (winner === 3 ? '平局' : (winner === 1 ? '● 黑棋获胜' : '○ 白棋获胜')) : (turn === 1 ? '● 黑棋' : '○ 白棋');
      }
      function place(r, c) {
        if (winner || board[r][c]) return;
        board[r][c] = turn; moves.push([r, c]); ctx.audio.click();
        if (checkWin(r, c, turn)) { winner = turn; ctx.audio.win(); }
        else if (moves.length === N * N) winner = 3;
        else turn = 3 - turn;
        updateHud(); draw(); saver.save(snapshot());
        if (ai && !winner && turn === 2 && !busy) {
          busy = true; setTimeout(function () { busy = false; if (!destroyed) aiMove(); }, 180);
        }
      }
      function reset() {
        board = Array.from({ length: N }, function () { return new Array(N).fill(0); });
        moves = []; turn = 1; winner = 0; busy = false; updateHud(); draw(); saver.save(snapshot());
      }
      canvas.addEventListener('click', function (e) {
        if (winner || (ai && turn === 2)) return;
        var rect = canvas.getBoundingClientRect();
        var x = (e.clientX - rect.left) * canvas.width / rect.width;
        var y = (e.clientY - rect.top) * canvas.height / rect.height;
        var c = Math.round((x - PAD) / STEP), r = Math.round((y - PAD) / STEP);
        if (inBoard(r, c) && Math.hypot(x - xy(c), y - xy(r)) < STEP * .65) place(r, c);
      });
      sh.hud.querySelector('#gm-mode').addEventListener('click', function (e) {
        ai = !ai; e.target.textContent = '对手：' + (ai ? 'AI' : '双人'); ctx.save('gomoku:ai', ai); reset();
      });
      sh.hud.querySelector('#gm-undo').addEventListener('click', function () {
        var steps = ai ? 2 : 1;
        if (busy) return;
        for (var i = 0; i < steps && moves.length; i++) {
          var p = moves.pop(); board[p[0]][p[1]] = 0; turn = 1; winner = 0;
        }
        updateHud(); draw(); saver.save(snapshot());
      });
      sh.hud.querySelector('#gm-restart').addEventListener('click', reset);
      if (saved && Array.isArray(saved.board) && saved.board.length === N && Array.isArray(saved.moves)) {
        board = saved.board; moves = saved.moves; turn = saved.turn || 1;
        winner = saved.winner || 0; ai = saved.ai !== false; busy = false;
        sh.hud.querySelector('#gm-mode').textContent = '对手：' + (ai ? 'AI' : '双人');
        updateHud(); draw();
        if (ai && !winner && turn === 2) {
          busy = true; setTimeout(function () { busy = false; if (!destroyed) aiMove(); }, 180);
        }
      } else reset();
      return function () { destroyed = true; saver.flush(); };
    }
  });
})(window.Moyu);
