/* 记忆翻牌：4x4 配对，步数/计时/最佳纪录 */
(function (M) {
  'use strict';
  M.addCss('memory', `
  .mm-grid{display:grid;grid-template-columns:repeat(4,84px);gap:9px;user-select:none}
  .mm-card{height:84px;border-radius:9px;border:1px solid #cbd5e1;background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;font-size:32px;display:flex;align-items:center;justify-content:center;cursor:pointer;transition:transform .18s,background .18s}
  .mm-card:hover{transform:translateY(-2px)}
  .mm-card.flip{background:#fff;color:#111;border-color:#93c5fd}
  .mm-card.matched{background:#ecfdf5;border-color:#6ee7b7;cursor:default;opacity:.85}
  `);
  var ICONS = ['🐟', '☕', '💻', '📊', '🎮', '🧩', '🚀', '🍀'];
  M.registerGame({
    id: 'memory', name: '记忆翻牌', icon: '🃏', desc: '4x4 配对，记性与手速',
    mount: function (parent, ctx) {
      var saver = ctx.gameSave('memory'), saved = saver.load();
      var best = ctx.load('memory:best', 0), deck, open = [], matched = 0, moves = 0, seconds = 0, timer = null, lock = false;
      function snapshot() { return { deck: deck, open: open, matched: matched, moves: moves, seconds: seconds }; }
      function startTimer() {
        stopTimer();
        timer = setInterval(function () {
          seconds++; var el = sh.hud.querySelector('[data-time]'); if (el) el.textContent = ctx.fmtTime(seconds);
          saver.save(snapshot());
        }, 1000);
      }
      var sh = M.gameShell(parent,
        '<div class="m-row"><span>步数 <b data-moves>0</b></span><span>用时 <b data-time>00:00</b></span><span>最佳 <b data-best>' + (best || '—') + '</b> 步</span></div>' +
        '<div class="m-row"><button class="m-btn sm" id="mm-restart">重开</button></div>',
        '翻开两张相同图案即配对成功，用最少步数清空全部 8 对');
      var grid = document.createElement('div'); grid.className = 'mm-grid'; sh.board.appendChild(grid);
      function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
      function render() {
        grid.innerHTML = deck.map(function (c, i) {
          var show = c.matched || (open.indexOf(i) >= 0);
          return '<button class="mm-card' + (c.matched ? ' matched' : show ? ' flip' : '') + '" data-i="' + i + '">' + (show ? c.icon : '?') + '</button>';
        }).join('');
        sh.hud.querySelector('[data-moves]').textContent = moves;
        sh.hud.querySelector('[data-time]').textContent = ctx.fmtTime(seconds);
        sh.hud.querySelector('[data-best]').textContent = best || '—';
      }
      function reset() {
        stopTimer(); lock = false; open = []; matched = 0; moves = 0; seconds = 0;
        deck = ctx.shuffle(ICONS.concat(ICONS)).map(function (icon) { return { icon: icon, matched: false }; });
        startTimer(); render(); saver.save(snapshot());
      }
      grid.addEventListener('click', function (e) {
        var b = e.target.closest('[data-i]'); if (!b || lock) return;
        var i = +b.dataset.i;
        if (deck[i].matched || open.indexOf(i) >= 0) return;
        open.push(i); ctx.audio.pop(); render();
        if (open.length === 2) {
          moves++;
          var a = deck[open[0]], z = deck[open[1]];
          if (a.icon === z.icon) {
            a.matched = z.matched = true; matched++; open = []; ctx.audio.click();
            if (matched === ICONS.length) {
              stopTimer(); ctx.audio.win();
              if (!best || moves < best) { best = moves; ctx.save('memory:best', best); }
              ctx.toast('全部配对！' + moves + ' 步，用时 ' + ctx.fmtTime(seconds));
            }
            render(); saver.save(snapshot());
          } else {
            lock = true;
            setTimeout(function () { open = []; lock = false; render(); saver.save(snapshot()); }, 650);
          }
        } else saver.save(snapshot());
      });
      sh.hud.querySelector('#mm-restart').addEventListener('click', reset);
      if (saved && Array.isArray(saved.deck) && saved.deck.length === ICONS.length * 2) {
        deck = saved.deck; open = Array.isArray(saved.open) ? saved.open.slice(0, 1) : [];
        matched = saved.matched || 0; moves = saved.moves || 0; seconds = saved.seconds || 0;
        render();
        if (matched < ICONS.length) startTimer();
      } else reset();
      return function () { saver.flush(); stopTimer(); };
    }
  });
})(window.Moyu);
