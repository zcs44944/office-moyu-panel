/* 游戏注册表与公共辅助 */
(function (M) {
  'use strict';
  var injected = {};
  M.addCss = function (id, css) {
    if (injected[id]) return;
    injected[id] = true;
    var s = document.createElement('style');
    s.textContent = css;
    document.head.appendChild(s);
  };
  M.registerGame = function (def) {
    M.games.push(def);
    M.bus.emit('register:game', def);
  };
  /* 通用游戏顶部 HUD：返回一个容器，含 hud（填统计项）与 board（放棋盘） */
  M.gameShell = function (parent, hudHtml, tip) {
    var wrap = document.createElement('div');
    wrap.className = 'game-wrap';
    wrap.innerHTML = '<div class="game-hud" data-hud>' + hudHtml + '</div><div class="game-board" data-board></div>' +
      (tip ? '<div class="game-tip">' + tip + '</div>' : '');
    parent.appendChild(wrap);
    return { wrap: wrap, hud: wrap.querySelector('[data-hud]'), board: wrap.querySelector('[data-board]') };
  };
})(window.Moyu);
