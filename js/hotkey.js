/* 保命快捷键、失焦切换、甩鼠标触发 */
(function (M) {
  'use strict';
  function normKey(k) {
    k = String(k || '').toLowerCase();
    if (k === ' ') return 'space';
    if (k === 'esc') return 'escape';
    return k;
  }
  function parse(combo) {
    var parts = String(combo || '').split('+').map(function (s) { return s.trim().toLowerCase(); });
    var key = parts.pop();
    return {
      key: normKey(key),
      ctrl: parts.indexOf('ctrl') >= 0 || parts.indexOf('control') >= 0,
      alt: parts.indexOf('alt') >= 0,
      shift: parts.indexOf('shift') >= 0,
      meta: parts.indexOf('meta') >= 0 || parts.indexOf('cmd') >= 0
    };
  }
  function match(e, combo) {
    var p = parse(combo);
    if (!p.key) return false;
    return normKey(e.key) === p.key &&
      !!e.ctrlKey === p.ctrl && !!e.altKey === p.alt &&
      !!e.shiftKey === p.shift && !!e.metaKey === p.meta;
  }
  function describe(combo) {
    return String(combo || '').replace(/\+/g, ' + ').toUpperCase().replace('ESCAPE', 'ESC');
  }

  document.addEventListener('keydown', function (e) {
    if (match(e, M.store.escapeKey) || match(e, M.store.backupKey)) {
      e.preventDefault();
      M.escape();
      return;
    }
    if (match(e, 'Alt+M')) {
      e.preventDefault();
      M.togglePanel();
      return;
    }
    if (match(e, 'Alt+S')) {
      e.preventDefault();
      if (M.exportMaskScreenshot) M.exportMaskScreenshot();
      return;
    }
    // Alt+1~9 快速切换到对应游戏（面板开/关都生效）
    if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-9]$/.test(e.key)) {
      var idx = parseInt(e.key, 10) - 1;
      if (M.games[idx]) {
        e.preventDefault();
        M.openPanel('games', M.games[idx].id);
      }
    }
  });

  // 失焦自动切回伪装（浏览器行为有差异，仅作增强）
  window.addEventListener('blur', function () {
    if (M.store.blurEscape && M.isPanelOpen()) M.escape();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && M.store.blurEscape && M.isPanelOpen()) M.escape();
  });

  // 鼠标极速甩到左上角触发（老板靠近时的物理保命）
  var last = null, cooldown = 0;
  window.addEventListener('mousemove', function (e) {
    if (!M.store.cornerEscape) return;
    var now = Date.now();
    if (now < cooldown) { last = { x: e.clientX, y: e.clientY, t: now }; return; }
    if (last && e.clientX <= 46 && e.clientY <= 46) {
      var dt = now - last.t;
      var dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
      if (dt < 300 && dist > 320 && last.x + last.y > 320) {
        cooldown = now + 2500;
        M.escape();
      }
    }
    last = { x: e.clientX, y: e.clientY, t: now };
  });

  M.hotkey = { parse: parse, match: match, describe: describe };
})(window.Moyu);
