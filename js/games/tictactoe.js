/* 井字棋：本地双人 / 人机（简单与无敌两档），比分统计 */
(function (M) {
  'use strict';
  M.addCss('tictactoe', `
  .tt3-grid{display:grid;grid-template-columns:repeat(3,94px);gap:6px;user-select:none}
  .tt3-cell{width:94px;height:94px;border:1px solid #cbd5e1;border-radius:7px;background:#f8fafc;font-size:44px;font-weight:700;color:#1e293b;display:flex;align-items:center;justify-content:center}
  .tt3-cell:hover:not(:disabled){background:#eff6ff}
  .tt3-cell.x{color:#2563eb}.tt3-cell.o{color:#dc2626}
  .tt3-cell.win{background:#dcfce7;border-color:#22c55e}
  `);
  var LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function winnerOf(b) {
    for (var i = 0; i < LINES.length; i++) {
      var l = LINES[i];
      if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { who: b[l[0]], line: l };
    }
    return b.every(Boolean) ? { who: 'D', line: [] } : null;
  }
  function minimax(b, turn, depth) {
    var w = winnerOf(b);
    if (w) return w.who === 'O' ? 10 - depth : w.who === 'X' ? depth - 10 : 0;
    var best = turn === 'O' ? -Infinity : Infinity;
    for (var i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = turn;
      var v = minimax(b, turn === 'O' ? 'X' : 'O', depth + 1);
      b[i] = '';
      best = turn === 'O' ? Math.max(best, v) : Math.min(best, v);
    }
    return best;
  }
  M.registerGame({
    id: 'tictactoe', name: '井字棋', icon: '⭕', desc: '三连棋，支持无敌 AI 与双人',
    mount: function (parent, ctx) {
      var saver = ctx.gameSave('tictactoe'), saved = saver.load();
      var mode = 'ai', hard = true, board, turn, res, score = { X: 0, O: 0, D: 0 }, destroyed = false;
      function snapshot() { return { board: board, turn: turn, res: res, score: score, mode: mode, hard: hard }; }
      var sh = M.gameShell(parent,
        '<div class="m-row"><button class="m-btn sm" id="t3-mode">对手：AI</button><button class="m-btn sm" id="t3-hard">难度：无敌</button></div>' +
        '<div class="m-row"><span>状态 <b data-status>轮到你 (X)</b></span><span>比分 <b data-score>0 : 0 : 0</b></span><button class="m-btn sm" id="t3-reset">重开</button></div>',
        '你执 X 先手 · 支持本地双人与人机对战');
      var grid = document.createElement('div'); grid.className = 'tt3-grid'; sh.board.appendChild(grid);
      function updateHud() {
        sh.hud.querySelector('[data-status]').textContent = res ? (res.who === 'D' ? '平局' : (res.who === 'X' ? 'X 获胜' : 'O 获胜')) :
          (mode === 'ai' ? (turn === 'X' ? '轮到你 (X)' : 'AI 思考中...') : '轮到 ' + turn);
        sh.hud.querySelector('[data-score]').textContent = score.X + ' : ' + score.O + ' : ' + score.D;
      }
      function render() {
        grid.innerHTML = board.map(function (v, i) {
          var cls = 'tt3-cell' + (v ? ' ' + v.toLowerCase() : '') + (res && res.line.indexOf(i) >= 0 ? ' win' : '');
          return '<button class="' + cls + '" data-i="' + i + '"' + ((v || res || (mode === 'ai' && turn === 'O')) ? ' disabled' : '') + '>' + v + '</button>';
        }).join('');
        updateHud();
      }
      function place(i) {
        if (board[i] || res) return;
        board[i] = turn; ctx.audio.click();
        res = winnerOf(board);
        if (res) {
          score[res.who]++; ctx.audio[res.who === 'D' ? 'tick' : 'win']();
          render(); saver.save(snapshot()); return;
        }
        turn = turn === 'X' ? 'O' : 'X';
        render(); saver.save(snapshot());
        if (mode === 'ai' && turn === 'O' && !res) {
          setTimeout(function () { if (!destroyed) aiTurn(); }, 220);
        }
      }
      function aiTurn() {
        if (res || destroyed) return;
        var empty = [];
        for (var i = 0; i < 9; i++) if (!board[i]) empty.push(i);
        if (!empty.length) return;
        var pick;
        if (hard) {
          var best = -Infinity;
          empty.forEach(function (i) {
            board[i] = 'O';
            var v = minimax(board, 'X', 0);
            board[i] = '';
            if (v > best) { best = v; pick = i; }
          });
        } else {
          // 简单档：能赢就赢，否则 65% 概率堵，剩下随机
          pick = null;
          ['O', 'X'].forEach(function (who) {
            empty.forEach(function (i) {
              board[i] = who; if (winnerOf(board) && winnerOf(board).who === who && pick === null) pick = i;
              board[i] = '';
            });
          });
          if (pick === null || Math.random() < 0.35) pick = ctx.pick(empty);
        }
        place(pick);
      }
      function reset() { board = new Array(9).fill(''); turn = 'X'; res = null; render(); saver.save(snapshot()); }
      grid.addEventListener('click', function (e) {
        var b = e.target.closest('[data-i]'); if (!b) return;
        place(+b.dataset.i);
      });
      sh.hud.querySelector('#t3-mode').addEventListener('click', function (e) {
        mode = mode === 'ai' ? 'pvp' : 'ai'; e.target.textContent = '对手：' + (mode === 'ai' ? 'AI' : '双人'); reset();
      });
      sh.hud.querySelector('#t3-hard').addEventListener('click', function (e) {
        hard = !hard; e.target.textContent = '难度：' + (hard ? '无敌' : '简单'); reset();
      });
      sh.hud.querySelector('#t3-reset').addEventListener('click', reset);
      if (saved && Array.isArray(saved.board) && saved.board.length === 9) {
        board = saved.board; turn = saved.turn || 'X'; res = saved.res || null;
        score = saved.score || { X: 0, O: 0, D: 0 };
        mode = saved.mode || 'ai'; hard = saved.hard !== false;
        sh.hud.querySelector('#t3-mode').textContent = '对手：' + (mode === 'ai' ? 'AI' : '双人');
        sh.hud.querySelector('#t3-hard').textContent = '难度：' + (hard ? '无敌' : '简单');
        render();
        if (mode === 'ai' && turn === 'O' && !res) setTimeout(function () { if (!destroyed) aiTurn(); }, 220);
      } else reset();
      return function () { destroyed = true; saver.flush(); };
    }
  });
})(window.Moyu);
