/* Ctrl+/ 命令面板：快速搜索全部游戏、工具、伪装壳与快捷动作 */
(function (M) {
  'use strict';
  var esc = M.util.esc;
  var overlay = null, input = null, listEl = null, items = [], filtered = [], cursor = 0, open = false;

  function allCommands() {
    var out = [];
    M.games.forEach(function (g, i) {
      if (!M.isItemVisible('games', g.id)) return;
      out.push({ icon: g.icon, name: g.name, desc: g.desc || '', cat: '游戏', keys: g.id + ' game ' + (i + 1), run: function () { M.openPanel('games', g.id); } });
    });
    M.tools.forEach(function (t) {
      if (!M.isItemVisible('tools', t.id)) return;
      out.push({ icon: t.icon, name: t.name, desc: t.desc || '', cat: '工具', keys: t.id + ' tool', run: function () { M.openPanel('tools', t.id); } });
    });
    Object.keys(M.masks).forEach(function (id) {
      var mk = M.masks[id];
      out.push({ icon: mk.icon, name: '切换伪装：' + mk.name, desc: mk.desc || '', cat: '伪装', keys: id + ' mask', run: function () { M.mountMask(id); } });
    });
    out.push({ icon: '⚙️', name: '偏好设置', desc: '快捷键、水印、保命强度、导入导出', cat: '动作', keys: 'settings config', run: function () { M.openPanel('settings'); } });
    out.push({ icon: '❓', name: '使用帮助', desc: '三步上手与快捷键说明', cat: '动作', keys: 'help', run: function () { M.openPanel('help'); } });
    out.push({ icon: '📈', name: '摸鱼记录', desc: '今日与累计摸鱼时长', cat: '动作', keys: 'stats', run: function () { M.openPanel('stats'); } });
    out.push({ icon: '🔗', name: '复制分享链接', desc: '把当前伪装配置编码进 URL', cat: '动作', keys: 'share url', run: function () {
      var s = M.store, u = new URL(location.href);
      u.searchParams.set('mask', s.mask);
      if (s.customTitle) u.searchParams.set('title', s.customTitle);
      if (s.watermarkText) u.searchParams.set('wm', s.watermarkText);
      if (!s.watermark) u.searchParams.set('wmoff', '1');
      M.util.copy(u.toString());
    } });
    out.push({ icon: '🛡', name: '一键保命', desc: '立即切回纯伪装界面', cat: '动作', keys: 'escape', run: function () { M.escape(); } });
    out.push({ icon: '📸', name: '导出伪装截图', desc: '把当前伪装界面保存为 PNG（Alt+S）', cat: '动作', keys: 'screenshot png fake busy', run: function () { if (M.exportMaskScreenshot) M.exportMaskScreenshot(); } });
    return out;
  }

  function render() {
    var q = input.value.trim().toLowerCase();
    var words = q.split(/\s+/).filter(Boolean);
    filtered = !words.length ? items.slice(0, 16) : items.filter(function (it) {
      var hay = (it.name + ' ' + it.desc + ' ' + it.cat + ' ' + it.keys).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    }).slice(0, 30);
    cursor = Math.min(cursor, Math.max(0, filtered.length - 1));
    if (!filtered.length) { listEl.innerHTML = '<div class="cmd-empty">没有找到匹配的命令</div>'; return; }
    listEl.innerHTML = filtered.map(function (it, i) {
      return '<div class="cmd-item' + (i === cursor ? ' active' : '') + '" data-i="' + i + '">' +
        '<span class="cmd-icon">' + it.icon + '</span><span class="cmd-name">' + esc(it.name) + '</span>' +
        '<span class="cmd-cat">' + it.cat + '</span><span class="cmd-desc">' + esc(it.desc) + '</span></div>';
    }).join('');
    listEl.querySelectorAll('[data-i]').forEach(function (el) {
      el.addEventListener('click', function () { exec(+el.dataset.i); });
    });
    var active = listEl.querySelector('.cmd-item.active');
    if (active) active.scrollIntoView({ block: 'nearest' });
  }
  function exec(i) {
    var it = filtered[i]; if (!it) return;
    closeCommand();
    it.run();
    M.audio.click();
  }
  function openCommand() {
    if (open) return;
    open = true;
    items = allCommands();
    overlay = document.createElement('div');
    overlay.className = 'cmd-overlay';
    overlay.innerHTML =
      '<div class="cmd-box">' +
        '<div class="cmd-input-row"><span>⌕</span><input class="cmd-input" placeholder="搜索游戏、工具、伪装壳或动作…" />' +
          '<span class="cmd-kbd">↑↓</span><span class="cmd-kbd">↵</span><span class="cmd-kbd">Esc</span></div>' +
        '<div class="cmd-list"></div>' +
        '<div class="cmd-foot"><span>↑↓ 选择</span><span>Enter 打开</span><span>Esc 保命关闭</span></div>' +
      '</div>';
    document.body.appendChild(overlay);
    input = overlay.querySelector('.cmd-input');
    listEl = overlay.querySelector('.cmd-list');
    cursor = 0;
    render();
    input.focus();
    input.addEventListener('input', function () { cursor = 0; render(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); cursor = Math.min(filtered.length - 1, cursor + 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); cursor = Math.max(0, cursor - 1); render(); }
      else if (e.key === 'Enter') { e.preventDefault(); exec(cursor); }
    });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeCommand(); });
  }
  function closeCommand() {
    if (!open) return;
    open = false;
    if (overlay) overlay.remove();
    overlay = input = listEl = null;
  }
  M.openCommand = openCommand;
  M.closeCommand = closeCommand;
  M.toggleCommand = function () { if (open) closeCommand(); else openCommand(); };

  document.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    var hit = (e.ctrlKey && (k === '/' || k === 'k')) || (e.altKey && !e.ctrlKey && !e.metaKey && k === 'k');
    if (hit) {
      e.preventDefault();
      M.toggleCommand();
    }
  });
})(window.Moyu);
