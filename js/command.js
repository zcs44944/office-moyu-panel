/* Ctrl+/ 命令面板：快速搜索全部游戏、工具、伪装壳与快捷动作 */
(function (M) {
  'use strict';
  var esc = M.util.esc;
  var overlay = null, input = null, listEl = null, items = [], filtered = [], cursor = 0, open = false;
  var ALIASES = {
    excel: '表 表格 excel xlsx 报表', code: '代码 编辑器 vscode ide 敲代码',
    word: '文档 需求 docx 说明书', mail: '邮件 outlook 收件箱',
    console: '日志 终端 控制台 运维', db: 'sql 数据库 datagrip 查询',
    dashboard: '看板 bi 报表 图表',
    'color-picker': '颜色 取色 吸管 hex', gradient: '渐变 css',
    lottery: '抽签 随机 抽奖', 'what-to-eat': '吃什么 午饭 吃饭 外卖',
    pomodoro: '番茄 计时 专注', 'shot-edit': '截图 打码 马赛克 标注',
    'image-compress': '图片 压缩 webp', 'quick-notes': '话术 快捷 回复',
    stopwatch: '秒表 倒计时', excuse: '借口 理由 整活',
    'fake-shot': '假截图 装忙 整活', json: '格式化 校验',
    todo: '待办 清单', calculator: '计算 算数', 'text-tools': '文本 去重 词频'
  };
  function history() { return M.storage.get('cmd:history', []); }
  function addHistory(key) {
    if (!key) return;
    var h = history().filter(function (x) { return x !== key; });
    h.unshift(key);
    M.storage.set('cmd:history', h.slice(0, 8));
  }

  function allCommands() {
    var out = [];
    M.games.forEach(function (g, i) {
      if (!M.isItemVisible('games', g.id)) return;
      out.push({ key: 'games:' + g.id, icon: g.icon, name: g.name, desc: g.desc || '', cat: '游戏',
        keys: g.id + ' game ' + (i + 1) + ' ' + (ALIASES[g.id] || ''), run: function () { M.openPanel('games', g.id); } });
    });
    M.tools.forEach(function (t) {
      if (!M.isItemVisible('tools', t.id)) return;
      out.push({ key: 'tools:' + t.id, icon: t.icon, name: t.name, desc: t.desc || '', cat: '工具',
        keys: t.id + ' tool ' + (ALIASES[t.id] || ''), run: function () { M.openPanel('tools', t.id); } });
    });
    Object.keys(M.masks).forEach(function (id) {
      var mk = M.masks[id];
      out.push({ key: 'mask:' + id, icon: mk.icon, name: '切换伪装：' + mk.name, desc: mk.desc || '', cat: '伪装',
        keys: id + ' mask ' + (ALIASES[id] || ''), run: function () { M.mountMask(id); } });
    });
    out.push({ key: 'act:settings', icon: '⚙️', name: '偏好设置', desc: '快捷键、水印、保命强度、导入导出', cat: '动作', keys: 'settings config 设置 外观 展示管理', run: function () { M.openPanel('settings'); } });
    out.push({ key: 'act:help', icon: '❓', name: '使用帮助', desc: '三步上手与快捷键说明', cat: '动作', keys: 'help 帮助 说明', run: function () { M.openPanel('help'); } });
    out.push({ key: 'act:stats', icon: '📈', name: '摸鱼记录', desc: '今日与累计摸鱼时长', cat: '动作', keys: 'stats 统计 成就', run: function () { M.openPanel('stats'); } });
    out.push({ key: 'act:share', icon: '🔗', name: '复制分享链接', desc: '把当前伪装配置编码进 URL', cat: '动作', keys: 'share url 分享 链接', run: function () {
      var s = M.store, u = new URL(location.href);
      u.searchParams.set('mask', s.mask);
      if (s.customTitle) u.searchParams.set('title', s.customTitle);
      if (s.watermarkText) u.searchParams.set('wm', s.watermarkText);
      if (!s.watermark) u.searchParams.set('wmoff', '1');
      M.util.copy(u.toString());
    } });
    out.push({ key: 'act:escape', icon: '🛡', name: '一键保命', desc: '立即切回纯伪装界面', cat: '动作', keys: 'escape 保命 切回', run: function () { M.escape(); } });
    out.push({ key: 'act:shot', icon: '📸', name: '导出伪装截图', desc: '把当前伪装界面保存为 PNG（Alt+S）', cat: '动作', keys: 'screenshot png fake busy 截图 装忙', run: function () { if (M.exportMaskScreenshot) M.exportMaskScreenshot(); } });
    return out;
  }

  function render() {
    var q = input.value.trim().toLowerCase();
    var words = q.split(/\s+/).filter(Boolean);
    var h = history();
    filtered = !words.length
      ? items.slice().sort(function (a, b) {
          var ia = h.indexOf(a.key), ib = h.indexOf(b.key);
          if (ia < 0 && ib < 0) return 0;
          if (ia < 0) return 1;
          if (ib < 0) return -1;
          return ia - ib;
        }).slice(0, 16)
      : items.filter(function (it) {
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
    addHistory(it.key);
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
