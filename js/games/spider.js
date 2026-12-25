/* 蜘蛛纸牌：1/2/4 套花色，发牌、移动、自动收牌、撤销、计分计时 */
(function (M) {
  'use strict';
  var esc = M.util.esc;
  M.addCss('spider', `
  .sp-board{position:relative;min-height:450px;overflow:auto;padding:6px 4px 16px;background:linear-gradient(180deg,#0f6b3f,#0a5230);border-radius:8px;border:2px solid #084227}
  .sp-cols{display:flex;gap:5px;min-width:min-content}
  .sp-col{position:relative;width:62px;height:420px;flex-shrink:0}
  .sp-card{position:absolute;left:0;width:62px;height:90px;border-radius:5px;box-shadow:0 1px 4px rgba(0,0,0,.28);user-select:none;cursor:pointer;transition:box-shadow .1s}
  .sp-card.up{background:#fff;border:1px solid #cbd5e1;color:#1e293b}
  .sp-card.up.red{color:#dc2626}
  .sp-card.down{background:repeating-linear-gradient(45deg,#1d4ed8,#1d4ed8 5px,#1e40af 5px,#1e40af 10px);border:1.5px solid #fff;overflow:hidden}
  .sp-card.down::after{content:"";position:absolute;inset:5px;border:1px solid rgba(255,255,255,.35);border-radius:2px}
  .sp-card.sel{box-shadow:0 0 0 3px #fbbf24,0 4px 10px rgba(0,0,0,.35)}
  .sp-rank{position:absolute;top:4px;left:5px;font-size:12px;font-weight:800;font-family:var(--mono-font);line-height:1}
  .sp-suit-sm{position:absolute;top:16px;left:6px;font-size:10px;line-height:1}
  .sp-suit-lg{position:absolute;top:28px;left:0;right:0;text-align:center;font-size:24px;opacity:.9}
  .sp-corner{position:absolute;bottom:4px;right:5px;font-size:11px;font-weight:700;line-height:1}
  `);
  var RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  var SUITS = ['♠', '♥', '♣', '♦'];
  var RED = { '♥': 1, '♦': 1 };
  function snapshot(st) {
    return {
      cols: st.cols.map(function (c) { return c.map(function (x) { return Object.assign({}, x); }); }),
      stock: st.stock.map(function (x) { return Object.assign({}, x); }),
      score: st.score, moves: st.moves, collected: st.collected, deals: st.deals
    };
  }
  function restore(st, snap) {
    st.cols = snap.cols.map(function (c) { return c.map(function (x) { return Object.assign({}, x); }); });
    st.stock = snap.stock.map(function (x) { return Object.assign({}, x); });
    st.score = snap.score; st.moves = snap.moves; st.collected = snap.collected; st.deals = snap.deals;
    st.selected = null;
  }
  function startDeck(suitCount) {
    var suits = SUITS.slice(0, suitCount);
    var copies = 8 / suitCount; // 总牌数恒为 8 套 × 13 = 104 张
    var deck = [];
    for (var s = 0; s < copies; s++) suits.forEach(function (su) {
      for (var r = 1; r <= 13; r++) deck.push({ rank: r, suit: su, faceUp: false });
    });
    return M.util.shuffle(deck);
  }
  M.registerGame({
    id: 'spider', name: '蜘蛛纸牌', icon: '🕷️', desc: '104 张牌完整规则，自动收牌与撤销',
    mount: function (parent, ctx) {
      var suitCount = ctx.load('spider:suits', 1);
      if ([1, 2, 4].indexOf(suitCount) < 0) suitCount = 1;
      var st = null, timer = null, seconds = 0, history = [], over = false;
      var sh = M.gameShell(parent,
        '<div class="m-row"><button class="m-btn sm" data-suits="1">单套</button><button class="m-btn sm" data-suits="2">双套</button><button class="m-btn sm" data-suits="4">四套</button></div>' +
        '<div class="m-row"><span>得分 <b data-score>500</b></span><span>步数 <b data-moves>0</b></span><span>⏱ <b data-time>00:00</b></span></div>' +
        '<div class="m-row"><button class="m-btn sm primary" id="sp-deal">发牌 (<b data-deals>5</b>)</button><button class="m-btn sm" id="sp-undo">撤销</button><button class="m-btn sm" id="sp-restart">重开</button></div>',
        '点击明牌选中整段，再点目标列移动；双击明牌自动寻找落点；K→A 同花色自动收牌。');
      sh.board.style.width = '100%';

      function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
      function saveKey() { return 'spider:save:' + suitCount; }
      function startTimer() {
        timer = setInterval(function () {
          if (over) return;
          seconds++;
          var el = sh.hud.querySelector('[data-time]'); if (el) el.textContent = ctx.fmtTime(seconds);
          if (seconds % 5 === 0) ctx.save(saveKey(), { snap: snapshot(st), seconds: seconds, over: over });
        }, 1000);
      }
      function newGame() {
        stopTimer(); seconds = 0; history = []; over = false;
        ctx.remove(saveKey());
        var deck = startDeck(suitCount);
        st = { cols: [], stock: [], score: 500, moves: 0, collected: 0, deals: 5, selected: null };
        for (var c = 0; c < 10; c++) {
          var n = c < 4 ? 6 : 5, col = [];
          for (var i = 0; i < n; i++) { var card = deck.pop(); card.faceUp = i === n - 1; col.push(card); }
          st.cols.push(col);
        }
        st.stock = deck; // 50 张，分 5 组发
        startTimer();
        render();
      }
      function flipNewTop(col) { if (col.length && !col[col.length - 1].faceUp) col[col.length - 1].faceUp = true; }
      function pickRange(col, idx) {
        for (var i = idx; i < col.length; i++) {
          if (!col[i].faceUp) return false;
          if (i > idx && col[i].rank !== col[i - 1].rank - 1) return false;
        }
        return true;
      }
      function canDrop(colIdx, seg) {
        var target = st.cols[colIdx];
        if (!target.length) return true;
        var top = target[target.length - 1];
        return top.faceUp && top.rank === seg[0].rank + 1;
      }
      function autoCollect() {
        var changed = true;
        while (changed) {
          changed = false;
          for (var c = 0; c < 10; c++) {
            var col = st.cols[c];
            if (col.length < 13) continue;
            var start = col.length - 13, ok = true;
            for (var i = 0; i < 13; i++) {
              var card = col[start + i];
              if (!card.faceUp || card.suit !== col[start].suit || card.rank !== 13 - i) { ok = false; break; }
            }
            if (ok) {
              col.splice(start, 13); st.score += 100; st.collected++;
              flipNewTop(col); changed = true; ctx.audio.win();
            }
          }
        }
      }
      function afterMove() {
        autoCollect();
        if (st.collected === 8) {
          over = true; stopTimer(); ctx.audio.win();
          var key = 'spider:best:' + suitCount, old = ctx.load(key, 0);
          if (!old || st.score > old) ctx.save(key, st.score);
          ctx.toast('恭喜通关！得分 ' + st.score + '，用时 ' + ctx.fmtTime(seconds));
          if (M.recordActivity) M.recordActivity('win', 'spider');
        }
        render();
      }
      function tryMove(toCol) {
        if (!st.selected) return false;
        var from = st.selected.col, idx = st.selected.idx;
        if (from === toCol) { st.selected = null; render(); return false; }
        var source = st.cols[from], seg = source.slice(idx);
        if (!canDrop(toCol, seg)) return false;
        history.push(snapshot(st));
        st.cols[from] = source.slice(0, idx);
        flipNewTop(st.cols[from]);
        st.cols[toCol] = st.cols[toCol].concat(seg);
        st.score = Math.max(0, st.score - 1); st.moves++;
        st.selected = null; ctx.audio.click(); afterMove(); return true;
      }
      function autoMove(colIdx) {
        var col = st.cols[colIdx];
        if (!col.length || !col[col.length - 1].faceUp) return;
        var idx = col.length - 1;
        // 尝试找到最长可移动段
        while (idx > 0 && col[idx - 1].faceUp && col[idx].rank === col[idx - 1].rank - 1) idx--;
        st.selected = { col: colIdx, idx: idx };
        var seg = col.slice(idx), targets = [];
        for (var c = 0; c < 10; c++) {
          if (c === colIdx || !canDrop(c, seg)) continue;
          var t = st.cols[c], sameSuit = t.length && t[t.length - 1].suit === seg[0].suit;
          targets.push({ c: c, pri: (sameSuit ? 0 : 10) + (t.length ? 0 : 5) });
        }
        targets.sort(function (a, b) { return a.pri - b.pri; });
        if (targets.length) tryMove(targets[0].c);
        else { st.selected = null; render(); }
      }
      function deal() {
        if (st.deals <= 0 || !st.stock.length) return;
        history.push(snapshot(st));
        for (var c = 0; c < 10; c++) {
          var card = st.stock.pop(); card.faceUp = true; st.cols[c].push(card);
        }
        st.deals--; st.selected = null; ctx.audio.pop(); afterMove();
      }
      function render() {
        var html = '<div class="sp-cols">';
        st.cols.forEach(function (col, ci) {
          html += '<div class="sp-col" data-col="' + ci + '">';
          var y = 0;
          col.forEach(function (card, idx) {
            var isSel = st.selected && st.selected.col === ci && idx >= st.selected.idx;
            var cls = 'sp-card ' + (card.faceUp ? 'up' : 'down') +
              (card.faceUp && RED[card.suit] ? ' red' : '') + (isSel ? ' sel' : '');
            var face = card.faceUp ?
              '<span class="sp-rank">' + RANKS[card.rank - 1] + '</span><span class="sp-suit-sm">' + card.suit + '</span>' +
              '<span class="sp-suit-lg">' + card.suit + '</span><span class="sp-corner">' + RANKS[card.rank - 1] + '</span>' : '';
            html += '<div class="' + cls + '" style="top:' + y + 'px;z-index:' + idx + '" data-col="' + ci + '" data-idx="' + idx + '">' + face + '</div>';
            y += card.faceUp ? 22 : 11;
          });
          html += '</div>';
        });
        html += '</div>';
        sh.board.innerHTML = html;
        sh.hud.querySelector('[data-score]').textContent = st.score;
        sh.hud.querySelector('[data-moves]').textContent = st.moves;
        sh.hud.querySelector('[data-deals]').textContent = st.deals;
        sh.hud.querySelector('[data-time]').textContent = ctx.fmtTime(seconds);
        sh.hud.querySelector('#sp-deal').disabled = st.deals <= 0 || !st.stock.length;
        sh.hud.querySelector('#sp-undo').disabled = !history.length;
        ctx.save(saveKey(), { snap: snapshot(st), seconds: seconds, over: over });
      }
      sh.hud.querySelectorAll('[data-suits]').forEach(function (b) {
        b.addEventListener('click', function () {
          suitCount = +b.dataset.suits; ctx.save('spider:suits', suitCount);
          sh.hud.querySelectorAll('[data-suits]').forEach(function (x) { x.classList.toggle('primary', x === b); });
          newGame();
        });
      });
      sh.hud.querySelector('[data-suits="' + suitCount + '"]').classList.add('primary');
      sh.hud.querySelector('#sp-deal').addEventListener('click', deal);
      sh.hud.querySelector('#sp-restart').addEventListener('click', newGame);
      sh.hud.querySelector('#sp-undo').addEventListener('click', function () {
        if (!history.length) return;
        restore(st, history.pop()); ctx.audio.click(); render();
      });
      sh.board.addEventListener('click', function (e) {
        var card = e.target.closest('[data-idx]'); if (!card || over) return;
        var ci = +card.dataset.col, idx = +card.dataset.idx;
        if (st.selected) {
          if (st.selected.col === ci && st.selected.idx === idx) { st.selected = null; render(); return; }
          if (!tryMove(ci)) {
            if (pickRange(st.cols[ci], idx)) st.selected = { col: ci, idx: idx };
            else st.selected = null;
            render();
          }
        } else if (pickRange(st.cols[ci], idx)) {
          st.selected = { col: ci, idx: idx }; ctx.audio.click(); render();
        }
      });
      sh.board.addEventListener('dblclick', function (e) {
        var card = e.target.closest('[data-idx]'); if (!card || over) return;
        autoMove(+card.dataset.col);
      });
      var saved = ctx.load(saveKey(), null);
      if (saved && saved.snap && saved.snap.cols && saved.snap.cols.length === 10) {
        st = { cols: [], stock: [], score: 500, moves: 0, collected: 0, deals: 5, selected: null };
        restore(st, saved.snap);
        seconds = saved.seconds || 0;
        over = !!saved.over;
        startTimer();
        render();
      } else newGame();
      return stopTimer;
    }
  });
})(window.Moyu);
