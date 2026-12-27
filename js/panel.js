/* 摸鱼工作台：浮层 / 保命 / 设置 / 统计 / 分享 */
(function (M) {
  'use strict';
  var esc = M.util.esc;
  var panel = document.getElementById('moyu-panel');
  var bubble = document.getElementById('mp-bubble');
  var navEl = document.getElementById('mp-nav');
  var subEl = document.getElementById('mp-subbar');
  var stage = document.getElementById('mp-stage');

  var state = { open: false, tab: 'games', item: null, cleanup: null, statTimer: null, minimized: false, maximized: false, panicking: false };

  var BUILTIN_HOTKEYS = {
    'ALT+M': '召唤/关闭工作台', 'ALT+S': '导出伪装截图',
    'CTRL+/': '命令面板', 'ALT+K': '命令面板'
  };
  var RESERVED_HOTKEYS = ['CTRL+W', 'CTRL+T', 'CTRL+N', 'CTRL+L', 'CTRL+R', 'CTRL+P',
    'CTRL+S', 'CTRL+SHIFT+T', 'CTRL+SHIFT+W', 'F5', 'F11', 'F12',
    'CTRL+SHIFT+I', 'CTRL+SHIFT+J', 'CTRL+SHIFT+C'];
  function hotkeyWarn(combo, other) {
    var p = M.hotkey.parse(combo);
    if (!p.key || /^(ctrl|alt|shift|meta)$/.test(p.key)) return '快捷键格式不正确，请包含具体按键';
    var k = M.hotkey.describe(combo).toUpperCase().replace(/\s+/g, '');
    if (p.alt && !p.ctrl && !p.shift && !p.meta && /^[1-9]$/.test(p.key)) return '与内置「Alt+' + p.key + ' 直接打开游戏」冲突';
    if (BUILTIN_HOTKEYS[k]) return '与内置「' + BUILTIN_HOTKEYS[k] + '」冲突，可能失效';
    if (other && M.hotkey.describe(other).toUpperCase().replace(/\s+/g, '') === k) return '与另一个保命快捷键重复';
    if (RESERVED_HOTKEYS.indexOf(k) >= 0) return '浏览器可能抢占此快捷键，建议换一个';
    return null;
  }

  var TABS = [
    { id: 'games', name: '经典游戏', icon: '🎮' },
    { id: 'tools', name: '实用工具', icon: '🧰' },
    { id: 'stats', name: '摸鱼记录', icon: '📈' },
    { id: 'help', name: '使用帮助', icon: '❓' },
    { id: 'settings', name: '偏好设置', icon: '⚙️' }
  ];

  function isPanelOpen() { return state.open && !state.minimized; }
  M.isPanelOpen = isPanelOpen;

  function clearStage() {
    if (state.cleanup) { try { state.cleanup(); } catch (e) { console.error(e); } state.cleanup = null; }
    stage.innerHTML = '';
  }
  function stopStat() { if (state.statTimer) { clearInterval(state.statTimer); state.statTimer = null; } }
  function startStat() {
    stopStat();
    state.statTimer = setInterval(function () { M.util.addMoyuSeconds(1); updateToday(); }, 1000);
  }
  function updateToday() {
    var el = document.getElementById('mp-today');
    if (el) el.textContent = '今日摸鱼 ' + Math.floor((M.store.stats[M.util.todayKey()] || 0) / 60) + ' 分钟';
  }

  function renderNav() {
    var hasNew = M.achievements && M.achievements.pending().length > 0;
    navEl.innerHTML = TABS.map(function (t) {
      return '<button class="mp-nav-item' + (state.tab === t.id ? ' active' : '') + '" data-tab="' + t.id + '"><span>' + t.icon + '</span>' + t.name +
        (t.id === 'stats' && hasNew && state.tab !== 'stats' ? '<i class="mp-nav-dot"></i>' : '') + '</button>';
    }).join('') +
      '<div class="mp-nav-sep"></div>' +
      '<div class="mp-nav-label">快速切换伪装</div>' +
      Object.keys(M.masks).map(function (id) {
        return '<button class="mp-nav-mask' + (M.getCurrentMask() === id ? ' active' : '') + '" data-mask="' + id + '">' + M.masks[id].icon + ' ' + esc(M.masks[id].name) + '</button>';
      }).join('');
    navEl.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { state.tab = b.dataset.tab; state.item = null; renderNav(); renderStage(); });
    });
    navEl.querySelectorAll('[data-mask]').forEach(function (b) {
      b.addEventListener('click', function () {
        switchMask(b.dataset.mask);
      });
    });
  }

  function visibleList(tab) {
    var all = tab === 'games' ? M.games : tab === 'tools' ? M.tools : [];
    return all.filter(function (x) { return M.isItemVisible(tab, x.id); });
  }
  function renderSubbar() {
    var items = (state.tab === 'games' || state.tab === 'tools') ? visibleList(state.tab) : null;
    if (!items) { subEl.innerHTML = ''; return; }
    subEl.innerHTML = items.map(function (it) {
      return '<button class="mp-chip' + (state.item === it.id ? ' active' : '') + '" data-item="' + esc(it.id) + '">' +
        (it.icon ? '<span>' + it.icon + '</span>' : '') + esc(it.name) + '</button>';
    }).join('');
    subEl.querySelectorAll('[data-item]').forEach(function (b) {
      b.addEventListener('click', function () { selectItem(b.dataset.item); });
    });
  }

  function selectItem(id) {
    var list = state.tab === 'games' ? M.games : M.tools;
    var item = list.find(function (x) { return x.id === id; });
    if (!item || !M.isItemVisible(state.tab, id)) return;
    state.item = id;
    M.audio.click();
    if (M.recordActivity) M.recordActivity('open:' + state.tab, id);
    clearStage();
    renderSubbar();
    document.getElementById('mp-title').textContent = item.icon + ' ' + item.name;
    var recent = (M.store.recent || []).filter(function (x) { return x !== (state.tab + ':' + id); });
    recent.unshift(state.tab + ':' + id);
    M.store.recent = recent.slice(0, 8);
    M.save();
    try {
      state.cleanup = item.mount(stage, M.ctx) || null;
    } catch (e) {
      stage.innerHTML = '<div class="tool-wrap"><div class="m-card"><b>模块加载失败</b><pre>' + esc(e.stack || e.message) + '</pre></div></div>';
      console.error(e);
    }
  }

  function renderStage() {
    clearStage();
    if (state.tab === 'games' || state.tab === 'tools') {
      var list = visibleList(state.tab);
      document.getElementById('mp-title').textContent = state.tab === 'games' ? '🎮 经典游戏' : '🧰 实用工具';
      if (list.length === 0) {
        stage.innerHTML = '<div class="tool-wrap"><div class="m-card" style="text-align:center;padding:40px"><div style="font-size:32px">' + (state.tab === 'games' ? '🎮' : '🧰') + '</div><h3>当前没有显示的项目</h3><p class="m-hint">去左侧「偏好设置 → 展示管理」勾选想显示的游戏或工具即可。</p><button class="m-btn primary" id="vis-goto">打开展示管理</button></div></div>';
        var goto = document.getElementById('vis-goto');
        if (goto) goto.addEventListener('click', function () { state.tab = 'settings'; renderNav(); renderStage(); });
        return;
      }
      if (!state.item || !list.some(function (x) { return x.id === state.item; })) {
        state.item = list[0].id;
      }
      selectItem(state.item);
      return;
    }
    subEl.innerHTML = '';
    if (state.tab === 'stats') { document.getElementById('mp-title').textContent = '📈 摸鱼记录'; renderStats(); }
    else if (state.tab === 'help') { document.getElementById('mp-title').textContent = '❓ 使用帮助'; renderHelp(); }
    else { document.getElementById('mp-title').textContent = '⚙️ 偏好设置'; openSettings(); }
  }

  function row(k, v) { return '<div class="tool-kv"><span>' + k + '</span><b>' + v + '</b></div>'; }
  function renderHelp() {
    stage.innerHTML =
      '<div class="tool-wrap help-page"><h2 class="tool-title">❓ 三步上手</h2>' +
      '<p class="tool-desc">打开页面就是全屏办公界面，工作台默认隐藏，只有你知道怎么召唤它。</p>' +
      '<div class="tool-grid cols-3">' +
        '<div class="m-card"><b>① 召唤工作台</b><p class="m-hint" style="margin-top:8px">按 <b>Alt + M</b>，或点击伪装页状态栏最右侧的小圆点 <b>·</b>；Excel 名称框输入 <b>MOYU</b> 回车也可以。</p></div>' +
        '<div class="m-card"><b>② 选游戏 / 工具</b><p class="m-hint" style="margin-top:8px">左侧选「经典游戏」或「实用工具」，顶部一排标签可切换具体项目；按 <b>Alt + 1~9</b> 能直接打开对应游戏。</p></div>' +
        '<div class="m-card"><b>③ 一键保命</b><p class="m-hint" style="margin-top:8px">按 <b>Esc</b> 立即隐藏工作台、暂停计时与音效、切回纯伪装，并同步改写浏览器标题和图标，<b>不弹任何提示</b>。</p></div>' +
      '</div>' +
      '<div class="m-card" style="margin-top:12px"><b>关闭工作台 vs 一键保命（区别）</b>' +
        row('普通关闭：Alt + M / 右上角 ✕', '只收起工作台，回到当前伪装页；适合临时看一眼文档') +
        row('一键保命：Esc / Ctrl+Shift+M', '收起工作台 + 暂停所有游戏与计时 + 静态伪装标题与 favicon + 静默无提示') +
        row('保命强度（设置中可调）', '轻度 / 深度（切回默认壳并模拟操作）/ 影帝（再加一段假同步进度条）') +
        row('物理保命：鼠标极速甩到左上角', '来不及按键时，把鼠标从屏幕中间快速甩到左上角即可触发（可在设置关闭）') +
      '</div>' +
      '<div class="m-card" style="margin-top:12px"><b>快捷键一览</b>' +
        row('Esc（可自定义）', '一键保命切回纯伪装') +
        row('Ctrl + Shift + M（可自定义）', '备用保命快捷键') +
        row('Alt + M', '召唤 / 关闭摸鱼工作台') +
        row('Alt + 1 ~ Alt + 9', '直接打开对应序号的游戏') +
        row('Ctrl + / 或 Alt + K', '打开命令面板，输入关键字直达任意游戏/工具/伪装壳') +
        row('Alt + S', '把当前伪装界面直接导出为 PNG 图片（可用作假忙碌截图）') +
        row('Excel 名称框输入 MOYU + 回车', '彩蛋召唤入口') +
        row('↑ ↑ ↓ ↓ ← → ← → B A', 'Konami 彩蛋：「老板来了」模拟器') +
      '</div>' +
      '<div class="m-card" style="margin-top:12px"><b>伪装与设置</b>' +
        row('左侧「快速切换伪装」', '7 套内置外壳一键切换：Excel / VS Code / Word / Outlook / 日志 / 数据库 / BI 看板；还可上传自定义截图') +
        row('伪装页「导出报表」按钮', '弹出逼真导出进度条，走完顺势呼出工作台；Esc 会安全取消') +
        row('左侧「摸鱼记录」', '今日/累计时长、14 天趋势、14 个本地成就徽章（静默解锁，不弹窗）') +
        row('左侧「偏好设置」', '工作台内部页面：外观、保命、展示管理、场景预设、存档管理、配置导入导出') +
        row('场景预设', '日常摸鱼 / 高风险环境 / 演示借机，一键切换整套外壳、保命强度与显示项目') +
        row('展示管理', '逐项勾选要显示的游戏与工具，另支持「全部显示 / 仅常用 / 隐藏整活 / 恢复默认」') +
        row('自定义截图伪装壳', '上传任意工作界面截图（飞书 / 钉钉 / Jira 等）当伪装，右下角热区或 Alt+M 召唤') +
        row('左下角「保命」按钮', '与 Esc 等效，适合鼠标操作') +
        row('左下角「设置」按钮', '在工作台内部打开偏好设置页（不再弹抽屉）') +
      '</div>' +
      '<div class="m-card" style="margin-top:12px"><b>安全边界</b><p class="m-hint" style="margin:6px 0 0">' +
        '本项目纯前端、无后端、不联网，所有记录只存在本机 localStorage。它只防「路过瞟一眼」，打开浏览器开发者工具就能看到源码，请勿在企业明令禁止的场景使用。部分企业浏览器会拦截快捷键或失焦事件，不要把它当唯一防线。' +
      '</p></div></div>';
  }

  function renderStats() {
    var s = M.store.stats || {}, keys = Object.keys(s).sort().reverse().slice(0, 14);
    var today = s[M.util.todayKey()] || 0;
    var total = M.store.totalSeconds || 0;
    var recent = M.store.recent || [];
    var html = '<div class="tool-wrap"><h2 class="tool-title">摸鱼记录与成就（仅保存在本机浏览器）</h2>' +
      '<p class="tool-desc">不上传、不联网。数据存在 localStorage，清缓存即消失；成就静默解锁，不会弹窗暴露。</p>' +
      (M.achievements ? M.achievements.render() : '') +
      '<div class="tool-grid cols-3">' +
        '<div class="m-card"><div class="m-label">今日摸鱼</div><div class="m-stat">' + M.util.fmtDuration(today) + '</div></div>' +
        '<div class="m-card"><div class="m-label">累计摸鱼</div><div class="m-stat">' + M.util.fmtDuration(total) + '</div></div>' +
        '<div class="m-card"><div class="m-label">当前伪装壳</div><div class="m-stat" style="font-size:16px">' + esc(M.masks[M.getCurrentMask()].name) + '</div></div>' +
      '</div><div class="m-card" style="margin-top:12px"><b>最近使用</b><div class="m-row" style="margin-top:10px">' +
      (recent.length ? recent.map(function (r) {
        var p = r.split(':'), list = p[0] === 'games' ? M.games : M.tools;
        var it = list.find(function (x) { return x.id === p[1]; });
        return it ? '<button class="m-btn sm" data-recent="' + esc(r) + '">' + it.icon + ' ' + esc(it.name) + '</button>' : '';
      }).join('') : '<span class="m-hint">还没有使用记录</span>') + '</div></div>' +
      '<div class="m-card" style="margin-top:12px"><b>最近 14 天</b>' +
      (keys.length ? keys.map(function (k) {
        var v = s[k], max = Math.max.apply(null, keys.map(function (x) { return s[x]; })) || 1;
        return '<div class="tool-kv"><span>' + k + '</span><div style="flex:1;margin:0 14px;background:#f1f5f9;border-radius:4px;height:10px"><div style="width:' + Math.max(2, v / max * 100).toFixed(1) + '%;height:100%;background:#2563eb;border-radius:4px"></div></div><b>' + M.util.fmtDuration(v) + '</b></div>';
      }).join('') : '<p class="m-hint">暂无记录</p>') + '</div></div>';
    stage.innerHTML = html;
    stage.querySelectorAll('[data-recent]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = b.dataset.recent.split(':');
        state.tab = p[0]; state.item = p[1]; renderNav(); renderStage();
      });
    });
    if (M.achievements) { M.achievements.markSeen(); renderNav(); }
  }

  /* ===== 偏好设置（工作台内部页面） ===== */
  function openSettings() {
    var s = M.store;
    stage.innerHTML = '<div class="tool-wrap settings-page">' +
      '<div class="sd-section"><h4>伪装外壳</h4>' +
        '<label class="m-label">默认伪装界面</label><select class="m-select" id="set-mask" style="width:100%">' +
          Object.keys(M.masks).filter(function (id) {
            return id !== 'custom' || (s.customMask && s.customMask.img);
          }).map(function (id) {
            return '<option value="' + id + '"' + (s.mask === id ? ' selected' : '') + '>' + M.masks[id].icon + ' ' + esc(M.masks[id].name) + '</option>';
          }).join('') + '</select>' +
        '<p class="m-hint">' + esc(M.masks[s.mask] ? M.masks[s.mask].desc : '') + '</p>' +
        '<div class="m-row"><input type="file" id="set-customimg" accept="image/*" class="hidden" />' +
          '<button class="m-btn sm" id="set-upload">🖼 上传自定义伪装截图</button>' +
          (s.customMask && s.customMask.img ? '<button class="m-btn danger sm" id="set-clearimg">清除自定义壳</button>' : '') +
        '</div>' +
        '<p class="m-hint">上传一张真实工作界面截图，自动压缩后存到本机，作为「自定义截图」伪装壳；右下角热区或 Alt+M 可召唤工作台。</p>' +
        '<label class="m-label">自定义浏览器标签标题（留空则用伪装壳默认）</label>' +
        '<input class="m-input" id="set-title" style="width:100%" value="' + esc(s.customTitle) + '" placeholder="例如：2026年度预算执行情况.xlsx" />' +
        '<label class="m-label">自定义 favicon 图片地址（留空则用内置图标）</label>' +
        '<input class="m-input" id="set-favicon" style="width:100%" value="' + esc(s.customFavicon) + '" placeholder="https://... 或 data:image/..." />' +
      '</div>' +
      '<div class="sd-section"><h4>保命机制</h4>' +
        '<label class="m-label">主保命快捷键（默认 Esc）</label><input class="m-input" id="set-escape" value="' + esc(s.escapeKey) + '" placeholder="Escape" />' +
        '<label class="m-label">备用保命快捷键</label><input class="m-input" id="set-backup" value="' + esc(s.backupKey) + '" placeholder="Ctrl+Shift+M" />' +
        '<label class="m-label">保命强度</label><select class="m-select" id="set-escapelevel" style="width:100%">' +
          '<option value="light"' + (s.escapeLevel === 'light' ? ' selected' : '') + '>轻度 · 只收起工作台</option>' +
          '<option value="deep"' + (s.escapeLevel === 'deep' ? ' selected' : '') + '>深度 · 切回默认伪装并模拟正在操作</option>' +
          '<option value="actor"' + (s.escapeLevel === 'actor' ? ' selected' : '') + '>影帝 · 再加一段「正在同步数据」假进度</option>' +
        '</select>' +
        '<div class="sd-row"><span>纯伪装态自动模拟「正在干活」</span><label class="m-switch"><input type="checkbox" id="set-idle"' + (s.idleActivity !== false ? ' checked' : '') + '/><span></span></label></div>' +
        '<div class="sd-row"><span>安静模式（久无操作降低动作频率）</span><label class="m-switch"><input type="checkbox" id="set-quiet"' + (s.quietMode !== false ? ' checked' : '') + '/><span></span></label></div>' +
        '<label class="m-label">假加载 / 同步状态</label><select class="m-select" id="set-fakeload" style="width:100%">' +
          '<option value="off"' + (s.fakeLoading === false ? ' selected' : '') + '>关闭</option>' +
          '<option value="low"' + (s.fakeLoading !== false && s.fakeLoadingRate !== 'normal' ? ' selected' : '') + '>低频（20~45 秒随机）</option>' +
          '<option value="normal"' + (s.fakeLoading !== false && s.fakeLoadingRate === 'normal' ? ' selected' : '') + '>适中（10~20 秒随机）</option>' +
        '</select>' +
        '<div class="sd-row"><span>失焦自动切回伪装</span><label class="m-switch"><input type="checkbox" id="set-blur"' + (s.blurEscape ? ' checked' : '') + '/><span></span></label></div>' +
        '<div class="sd-row"><span>鼠标极速甩到左上角保命</span><label class="m-switch"><input type="checkbox" id="set-corner"' + (s.cornerEscape ? ' checked' : '') + '/><span></span></label></div>' +
        '<div class="sd-row"><span>多标签页同步伪装与保命</span><label class="m-switch"><input type="checkbox" id="set-tabsync"' + (s.tabSync !== false ? ' checked' : '') + '/><span></span></label></div>' +
        '<p class="m-hint">格式如 Esc / Ctrl+Q / Ctrl+Shift+M，保存时会自动检测与内置键（Alt+M、Alt+S、Ctrl+/、Alt+1~9）及浏览器保留键的冲突。部分企业浏览器会拦截按键或失焦事件，请勿将其作为唯一防线。</p>' +
      '</div>' +
      '<div class="sd-section"><h4>外观与声音</h4>' +
        '<label class="m-label">窗口按钮风格</label>' +
        '<select class="m-select" id="set-winstyle" style="width:100%">' +
          '<option value="windows"' + (s.windowStyle !== 'mac' ? ' selected' : '') + '>🪟 Windows（─ □ ×）</option>' +
          '<option value="mac"' + (s.windowStyle === 'mac' ? ' selected' : '') + '>🍎 macOS（红黄绿圆点）</option>' +
        '</select>' +
        '<label class="m-label">工作台主题（仅作用于工作台，不影响伪装壳）</label>' +
        '<select class="m-select" id="set-theme" style="width:100%">' +
          '<option value="light"' + (s.theme !== 'dark' ? ' selected' : '') + '>☀ 浅色 · 默认</option>' +
          '<option value="dark"' + (s.theme === 'dark' ? ' selected' : '') + '>🌙 暗色 · 夜间护眼</option>' +
        '</select>' +
        '<div class="sd-row"><span>工作台位置</span><div class="m-row"><button class="m-btn sm" id="set-max">最大化 / 还原</button><button class="m-btn sm" id="set-resetpos">居中重置</button></div></div>' +
        '<div class="sd-row"><span>关闭后保留右下角悬浮球</span><label class="m-switch"><input type="checkbox" id="set-bubble"' + (s.showBubble !== false ? ' checked' : '') + '/><span></span></label></div>' +
        '<div class="sd-row"><span>保命 (Esc) 时隐藏悬浮球</span><label class="m-switch"><input type="checkbox" id="set-bubbleesc"' + (s.hideBubbleOnEscape !== false ? ' checked' : '') + '/><span></span></label></div>' +
        '<div class="sd-row"><span>显示水印</span><label class="m-switch"><input type="checkbox" id="set-wm"' + (s.watermark ? ' checked' : '') + '/><span></span></label></div>' +
        '<label class="m-label">水印文字</label><input class="m-input" id="set-wmtext" style="width:100%" value="' + esc(s.watermarkText) + '" />' +
        '<div class="sd-row"><span>游戏音效（默认关闭）</span><label class="m-switch"><input type="checkbox" id="set-sound"' + (s.sound ? ' checked' : '') + '/><span></span></label></div>' +
        '<div class="sd-row"><span>模拟导出后自动打开工作台</span><label class="m-switch"><input type="checkbox" id="set-exportauto"' + (s.exportAutoOpen !== false ? ' checked' : '') + '/><span></span></label></div>' +
        '<label class="m-label">日志滚动间隔（毫秒，控制台外壳）</label><input class="m-input" type="number" min="250" max="5000" step="50" id="set-logspeed" value="' + s.logSpeed + '" style="width:100%" />' +
        '<label class="m-label">工作台不透明度：<b id="set-op-val">' + Math.round(s.opacity * 100) + '%</b></label>' +
        '<input type="range" id="set-opacity" min="0.65" max="1" step="0.05" value="' + s.opacity + '" style="width:100%" />' +
      '</div>' +
      '<div class="sd-section"><h4>分享与数据</h4>' +
        '<label class="m-label">导出内容范围</label>' +
        '<select class="m-select" id="set-export-scope" style="width:100%">' +
          '<option value="config">仅外观配置（推荐分享给朋友，不含成绩）</option>' +
          '<option value="saves">配置 + 游戏存档与草稿</option>' +
          '<option value="all">完整备份（配置 + 存档 + 成就统计）</option>' +
        '</select>' +
        '<div class="m-row"><button class="m-btn sm" id="set-share">🔗 复制分享链接</button><button class="m-btn sm" id="set-export">⬇ 导出</button><button class="m-btn sm" id="set-import">⬆ 导入</button></div>' +
        '<p class="m-hint">分享链接只携带伪装壳、标题、水印文字；导出文件按上方范围打包，导入时自动识别并恢复所含内容。</p>' +
        '<button class="m-btn danger sm" id="set-reset">清空全部本地数据与存档</button>' +
      '</div>' +
      '<div class="sd-section vis-wide"><h4>游戏存档管理</h4>' +
        '<p class="m-hint">可单独清除某款游戏的当前对局存档；最高分与难度偏好不受影响。</p>' +
        '<div class="save-grid" id="save-list"></div>' +
        '<div class="m-row" style="margin-top:10px"><button class="m-btn danger sm" id="save-clearall">清空全部游戏存档</button></div>' +
      '</div>' +
      '<div class="sd-section vis-wide"><h4>场景预设（一键切换整套配置）</h4>' +
        '<div class="profile-row">' +
          '<button class="profile-card" id="pf-daily"><b>🧑‍💻 日常摸鱼</b><span>轻度保命 · 悬浮球常驻 · 收起整活类</span></button>' +
          '<button class="profile-card" id="pf-risk"><b>🚨 高风险环境</b><span>Excel 壳 · 影帝保命 · 无悬浮球 · 安静模式</span></button>' +
          '<button class="profile-card" id="pf-demo"><b>📽 演示 / 借机</b><span>Excel 壳 · 深度保命 · 只显示正经工具</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="sd-section vis-wide"><h4>展示管理（自选工作台显示哪些项目）</h4>' +
        '<p class="m-hint">勾选后只显示选中的项目，工作台标签与命令面板同步生效；游戏存档和设置不会丢失。🎭 为整活类，💻 为开发类。</p>' +
        '<div class="m-row"><button class="m-btn sm" id="vis-all">全部显示</button>' +
          '<button class="m-btn sm" id="vis-common">仅常用</button>' +
          '<button class="m-btn sm" id="vis-nofun">隐藏整活</button>' +
          '<button class="m-btn sm" id="vis-reset">恢复默认</button></div>' +
        '<div id="vis-body"></div>' +
      '</div></div>';

    function bind(id, evt, fn) { var el = document.getElementById(id); if (el) el.addEventListener(evt, fn); }
    bind('set-mask', 'change', function (e) { switchMask(e.target.value); renderNav(); });
    bind('set-upload', 'click', function () { document.getElementById('set-customimg').click(); });
    bind('set-customimg', 'change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      try {
        var fr = new FileReader();
        fr.onload = function () {
          var img = new Image();
          img.onload = function () {
            var scale = Math.min(1, 1600 / img.width, 1000 / img.height);
            var c = document.createElement('canvas');
            c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            var url = c.toDataURL('image/webp', 0.82);
            if (url.indexOf('data:image/webp') !== 0) url = c.toDataURL('image/jpeg', 0.82);
            var prev = s.customMask;
            s.customMask = { img: url, title: f.name.replace(/\.[^.]+$/, '') };
            if (!M.save()) { s.customMask = prev; M.util.toast('图片过大，超出本地存储空间，请换一张更小的截图'); return; }
            M.mountMask('custom');
            openSettings(); renderNav();
            M.util.toast('已设为自定义伪装壳（' + Math.round(url.length / 1024) + ' KB）');
          };
          img.onerror = function () { M.util.toast('图片解析失败，请换一张图片'); };
          img.src = fr.result;
        };
        fr.onerror = function () { M.util.toast('图片读取失败，可能是浏览器权限限制'); };
        fr.readAsDataURL(f);
      } catch (err) { M.util.toast('文件读取受限，请改用本地服务打开'); }
    });
    bind('set-clearimg', 'click', function () {
      s.customMask = null;
      if (s.mask === 'custom') s.mask = 'excel';
      M.save(); M.mountMask(s.mask); openSettings(); renderNav();
      M.util.toast('已清除自定义伪装壳');
    });
    function updateMeta() {
      s.customTitle = document.getElementById('set-title').value.trim();
      s.customFavicon = document.getElementById('set-favicon').value.trim();
      M.save(); M.favicon.apply(M.getCurrentMask());
    }
    bind('set-title', 'change', updateMeta);
    bind('set-favicon', 'change', updateMeta);
    function bindHotkey(id, field, otherField, fallback, label) {
      bind(id, 'change', function (e) {
        var v = e.target.value.trim() || fallback;
        var warn = hotkeyWarn(v, s[otherField]);
        if (warn) { e.target.value = s[field]; M.util.toast('⚠ ' + warn); return; }
        s[field] = v; M.save();
        M.util.toast('已更新' + label + '：' + M.hotkey.describe(v));
      });
    }
    bindHotkey('set-escape', 'escapeKey', 'backupKey', 'Escape', '主保命快捷键');
    bindHotkey('set-backup', 'backupKey', 'escapeKey', 'Ctrl+Shift+M', '备用保命快捷键');
    bind('set-escapelevel', 'change', function (e) { s.escapeLevel = e.target.value; M.save(); });
    bind('set-idle', 'change', function (e) { s.idleActivity = e.target.checked; M.save(); });
    bind('set-quiet', 'change', function (e) { s.quietMode = e.target.checked; M.save(); });
    bind('set-fakeload', 'change', function (e) {
      s.fakeLoading = e.target.value !== 'off';
      s.fakeLoadingRate = e.target.value === 'normal' ? 'normal' : 'low';
      M.save(); if (M.rescheduleFakeLoading) M.rescheduleFakeLoading();
    });
    bind('set-blur', 'change', function (e) { s.blurEscape = e.target.checked; M.save(); });
    bind('set-corner', 'change', function (e) { s.cornerEscape = e.target.checked; M.save(); });
    bind('set-tabsync', 'change', function (e) { s.tabSync = e.target.checked; M.save(); });
    bind('set-wm', 'change', function (e) { s.watermark = e.target.checked; M.save(); M.mountMask(s.mask); renderNav(); });
    bind('set-wmtext', 'change', function (e) { s.watermarkText = e.target.value.trim(); M.save(); M.mountMask(s.mask); });
    bind('set-winstyle', 'change', function (e) { s.windowStyle = e.target.value; applyWindowStyle(); M.save(); });
    bind('set-theme', 'change', function (e) { s.theme = e.target.value; applyTheme(); M.save(); });
    bind('set-max', 'click', toggleMaximize);
    bind('set-resetpos', 'click', function () { s.panelLeft = null; s.panelTop = null; state.maximized = false; s.panelMaximized = false; applyPanelStyle(); applyMaximize(); M.save(); });
    bind('set-bubble', 'change', function (e) { s.showBubble = e.target.checked; if (!s.showBubble) bubble.classList.add('hidden'); M.save(); });
    bind('set-bubbleesc', 'change', function (e) { s.hideBubbleOnEscape = e.target.checked; M.save(); });
    bind('set-sound', 'change', function (e) { s.sound = e.target.checked; M.save(); });
    bind('set-exportauto', 'change', function (e) { s.exportAutoOpen = e.target.checked; M.save(); });
    bind('set-logspeed', 'change', function (e) { s.logSpeed = M.util.clamp(+e.target.value || 750, 250, 5000); M.save(); M.mountMask(s.mask); });
    bind('set-opacity', 'input', function (e) {
      s.opacity = +e.target.value; panel.style.opacity = s.opacity;
      document.getElementById('set-op-val').textContent = Math.round(s.opacity * 100) + '%';
      M.save();
    });
    bind('set-share', 'click', function () {
      var u = new URL(location.href);
      u.searchParams.set('mask', s.mask);
      if (s.customTitle) u.searchParams.set('title', s.customTitle);
      if (s.watermarkText) u.searchParams.set('wm', s.watermarkText);
      if (!s.watermark) u.searchParams.set('wmoff', '1');
      M.util.copy(u.toString());
    });
    bind('set-export', 'click', function () {
      var scope = (document.getElementById('set-export-scope') || {}).value || 'config';
      var cfg = {};
      Object.keys(M.store).forEach(function (k) {
        if (k !== 'stats' && k !== 'totalSeconds' && k !== 'recent') cfg[k] = M.store[k];
      });
      var pkg = { format: 'office-moyu-panel', version: 1, scope: scope, exportedAt: new Date().toISOString(), config: cfg };
      if (scope !== 'config') {
        var ns = M.storage.ns, saves = {}, stats = {};
        var statNames = { stats: 1, totalSeconds: 1, recent: 1 };
        for (var i = 0; i < localStorage.length; i++) {
          var key = localStorage.key(i);
          if (!key || key.indexOf(ns) !== 0) continue;
          var name = key.slice(ns.length);
          if (name === 'config') continue;
          var val = M.storage.get(name, null);
          if (val === null) continue;
          if (name.indexOf('ach:') === 0 || statNames[name]) stats[name] = val;
          else saves[name] = val;
        }
        if (scope === 'saves' || scope === 'all') pkg.saves = saves;
        if (scope === 'all') pkg.stats = stats;
      }
      var fname = scope === 'all' ? 'moyu-full-backup.json' : scope === 'saves' ? 'moyu-config-saves.json' : 'moyu-config.json';
      M.util.download(fname, JSON.stringify(pkg, null, 2));
      M.util.toast('已导出：' + (scope === 'all' ? '完整备份' : scope === 'saves' ? '配置 + 存档' : '仅外观配置'));
    });
    bind('set-import', 'click', function () {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json';
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var obj = JSON.parse(reader.result);
            var msg = '配置已导入';
            if (obj && obj.format === 'office-moyu-panel' && obj.config) {
              Object.assign(M.store, obj.config);
              if (obj.saves) Object.keys(obj.saves).forEach(function (k) { M.storage.set(k, obj.saves[k]); });
              if (obj.stats) Object.keys(obj.stats).forEach(function (k) { M.storage.set(k, obj.stats[k]); });
              var parts = ['配置'];
              if (obj.saves) parts.push('存档');
              if (obj.stats) parts.push('成就统计');
              msg = '已导入：' + parts.join(' + ');
            } else {
              Object.assign(M.store, obj); // 兼容早期纯配置 JSON
            }
            M.save();
            applyTheme(); applyPanelStyle();
            M.mountMask(M.store.mask); openSettings(); updateToday(); M.util.toast(msg);
          } catch (err) { M.util.toast('文件格式不正确'); }
        };
        reader.readAsText(f);
      };
      inp.click();
    });
    bind('set-reset', 'click', function () {
      if (!confirm('确定清空全部配置、游戏存档与摸鱼统计吗？此操作不可恢复。')) return;
      M.storage.clearAll();
      location.reload();
    });

    // 场景预设：一键切换整套外壳 + 保命强度 + 悬浮球 + 展示项目
    function applyProfile(name) {
      var s = M.store;
      if (name === 'daily') {
        s.escapeLevel = 'light'; s.showBubble = true; s.hideBubbleOnEscape = true;
        s.visibleItems = null; s.hiddenGroups = ['fun']; s.quietMode = true;
      } else if (name === 'risk') {
        s.mask = 'excel'; s.escapeLevel = 'actor'; s.showBubble = false; s.hideBubbleOnEscape = true;
        s.visibleItems = null; s.hiddenGroups = ['fun']; s.quietMode = true; s.cornerEscape = true;
      } else if (name === 'demo') {
        s.mask = 'excel'; s.escapeLevel = 'deep'; s.showBubble = false; s.hideBubbleOnEscape = true;
        var KEEP = ['shot-edit', 'quick-notes', 'color-picker', 'calculator', 'converter',
          'text-tools', 'todo', 'json', 'timestamp', 'cron'];
        s.visibleItems = M.tools.filter(function (t) { return KEEP.indexOf(t.id) >= 0; })
          .map(function (t) { return 'tools:' + t.id; });
        s.hiddenGroups = ['fun']; s.quietMode = true;
      }
      M.save();
      M.mountMask(s.mask);
      bubble.classList.toggle('hidden', s.showBubble === false);
      openSettings(); renderNav();
      M.util.toast('已切换场景预设：' + (name === 'daily' ? '日常摸鱼' : name === 'risk' ? '高风险环境' : '演示 / 借机'));
    }
    bind('pf-daily', 'click', function () { applyProfile('daily'); });
    bind('pf-risk', 'click', function () { applyProfile('risk'); });
    bind('pf-demo', 'click', function () { applyProfile('demo'); });

    // 展示管理：勾选具体项目或套用预设
    var COMMON = [
      'games:minesweeper', 'games:spider', 'games:snake', 'games:2048',
      'tools:color-picker', 'tools:lottery', 'tools:what-to-eat', 'tools:pomodoro',
      'tools:calculator', 'tools:converter', 'tools:todo', 'tools:json', 'tools:cron'
    ];
    function renderVisBody() {
      var host = document.getElementById('vis-body'); if (!host) return;
      function chips(tab, list) {
        return '<div class="vis-group"><b>' + (tab === 'games' ? '🎮 经典游戏' : '🧰 实用工具') + '</b><div class="vis-chips">' +
          list.map(function (it) {
            var on = M.isItemVisible(tab, it.id);
            var tag = it.group === 'fun' ? ' 🎭' : it.group === 'dev' ? ' 💻' : '';
            return '<label class="vis-item' + (on ? ' on' : '') + '"><input type="checkbox" data-vis="' + tab + ':' + esc(it.id) + '"' +
              (on ? ' checked' : '') + ' /><span>' + it.icon + ' ' + esc(it.name) + tag + '</span></label>';
          }).join('') + '</div></div>';
      }
      host.innerHTML = chips('games', M.games) + chips('tools', M.tools);
      host.querySelectorAll('[data-vis]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var arr = [];
          host.querySelectorAll('[data-vis]').forEach(function (x) { if (x.checked) arr.push(x.dataset.vis); });
          M.store.visibleItems = arr; M.save();
          cb.closest('.vis-item').classList.toggle('on', cb.checked);
          renderNav();
        });
      });
    }
    function applyPreset(mode) {
      if (mode === 'all') { M.store.visibleItems = null; M.store.hiddenGroups = []; }
      else if (mode === 'common') { M.store.visibleItems = COMMON.filter(function (k) {
        var p = k.split(':'); var list = p[0] === 'games' ? M.games : M.tools;
        return list.some(function (x) { return x.id === p[1]; });
      }); }
      else { M.store.visibleItems = null; M.store.hiddenGroups = ['fun']; }
      M.save(); renderNav(); openSettings();
    }
    bind('vis-all', 'click', function () { applyPreset('all'); });
    bind('vis-common', 'click', function () { applyPreset('common'); });
    bind('vis-nofun', 'click', function () { applyPreset('nofun'); });
    bind('vis-reset', 'click', function () { applyPreset('nofun'); });
    renderVisBody();

    // 单游戏存档独立清空
    var SAVE_GAMES = [
      ['minesweeper', '💣 扫雷', 'minesweeper:save'],
      ['spider', '🕷️ 蜘蛛纸牌', 'spider:save'],
      ['snake', '🐍 贪吃蛇', 'snake:save'],
      ['2048', '🔢 2048', '2048:save'],
      ['tetris', '🧱 俄罗斯方块', 'tetris:save'],
      ['gomoku', '⚫ 五子棋', 'gomoku:save'],
      ['breakout', '🧨 打砖块', 'breakout:save'],
      ['memory', '🃏 记忆翻牌', 'memory:save'],
      ['tictactoe', '⭕ 井字棋', 'tictactoe:save']
    ];
    function saveKeys(prefix) {
      var out = [], p = 'office-moyu-panel:' + prefix;
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(p) === 0) out.push(k);
      }
      return out;
    }
    function renderSaveList() {
      var host = document.getElementById('save-list'); if (!host) return;
      host.innerHTML = SAVE_GAMES.map(function (g) {
        var has = saveKeys(g[2]).length > 0;
        return '<div class="save-item"><span>' + g[1] + '</span><b>' + (has ? '有存档' : '无') + '</b>' +
          '<button class="m-btn sm' + (has ? '' : ' disabled') + '" data-clear="' + g[2] + '">清除</button></div>';
      }).join('');
      host.querySelectorAll('[data-clear]').forEach(function (b) {
        b.addEventListener('click', function () {
          saveKeys(b.dataset.clear).forEach(function (k) { localStorage.removeItem(k); });
          renderSaveList(); M.util.toast('已清除该游戏存档');
        });
      });
    }
    bind('save-clearall', 'click', function () {
      SAVE_GAMES.forEach(function (g) {
        saveKeys(g[2]).forEach(function (k) { localStorage.removeItem(k); });
      });
      renderSaveList(); M.util.toast('已清空全部游戏存档');
    });
    renderSaveList();
  }
  function closeSettings() {}
  M.openSettings = openSettings;
  M.closeSettings = closeSettings;

  function switchMask(id) {
    if (!M.masks[id]) return;
    M.store.mask = id; M.save();
    M.mountMask(id);
    renderNav();
  }

  /* ===== 面板显隐与保命 ===== */
  function applyTheme() {
    document.body.classList.toggle('moyu-dark', M.store.theme === 'dark');
  }
  function applyWindowStyle() {
    document.body.classList.toggle('win-windows', M.store.windowStyle !== 'mac');
    document.body.classList.toggle('win-mac', M.store.windowStyle === 'mac');
  }
  function applyMaximize() {
    var max = !!state.maximized;
    panel.classList.toggle('maximized', max);
    var b = document.getElementById('mp-max'), bm = document.getElementById('mp-max-mac');
    if (b) b.textContent = max ? '❐' : '□';
    if (bm) bm.title = max ? '还原' : '最大化 / 还原';
  }
  function toggleMaximize() {
    state.maximized = !state.maximized;
    M.store.panelMaximized = state.maximized;
    applyPanelStyle(); applyMaximize(); M.save();
  }
  function applyPanelStyle() {
    var w = Math.min(M.store.panelWidth, window.innerWidth - 24);
    var h = Math.min(M.store.panelHeight, window.innerHeight - 24);
    panel.style.width = w + 'px';
    panel.style.height = h + 'px';
    panel.style.opacity = M.store.opacity;
    if (M.store.panelLeft != null && M.store.panelTop != null) {
      panel.style.left = M.util.clamp(M.store.panelLeft, -w + 120, window.innerWidth - 120) + 'px';
      panel.style.top = M.util.clamp(M.store.panelTop, 0, window.innerHeight - 40) + 'px';
    } else {
      panel.style.left = '';
      panel.style.top = '';
    }
  }
  function openPanel(tab, item) {
    state.minimized = false;
    state.open = true;
    bubble.classList.add('hidden');
    panel.classList.remove('hidden');
    if (tab) state.tab = tab;
    if (item) state.item = item;
    applyPanelStyle();
    applyMaximize();
    renderNav();
    renderStage();
    updateToday();
    startStat();
    M.audio.click();
  }
  function closePanel() {
    state.open = false; state.minimized = false;
    stopStat();
    panel.classList.add('hidden');
    var hideOnPanic = state.panicking && M.store.hideBubbleOnEscape !== false;
    if (M.store.showBubble !== false && !hideOnPanic) bubble.classList.remove('hidden');
    else bubble.classList.add('hidden');
    clearStage();
    closeSettings();
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
  }
  function togglePanel() { if (isPanelOpen()) closePanel(); else openPanel(); }
  function escape() {
    document.querySelectorAll('.fake-loading').forEach(function (x) { x.remove(); });
    if (M.closeBossSim) M.closeBossSim();
    if (M.closeCommand) M.closeCommand();
    if (M.cancelFakeExport) M.cancelFakeExport();
    var wasOpen = state.open || state.minimized;
    state.panicking = true;
    closePanel();
    state.panicking = false;
    if (M.recordActivity) M.recordActivity('escape');
    var level = M.store.escapeLevel || 'light';
    if (level === 'deep' || level === 'actor') {
      var target = M.store.mask || 'excel';
      if (M.getCurrentMask() !== target) M.mountMask(target);
      if (M.triggerIdleAction) M.triggerIdleAction();
    }
    if (level === 'actor' && wasOpen && M.fakeExport) {
      M.fakeExport({
        title: '🔄 正在同步数据',
        filename: (M.masks[M.getCurrentMask()] || {}).title || '业务数据同步',
        autoOpen: false
      });
    }
  }
  M.openPanel = openPanel;
  M.closePanel = closePanel;
  M.togglePanel = togglePanel;
  M.escape = escape;

  // 标题栏按钮、悬浮球、拖拽与缩放
  function minimize() {
    state.minimized = true; panel.classList.add('hidden');
    if (M.store.showBubble !== false) bubble.classList.remove('hidden');
    stopStat();
  }
  ['mp-close', 'mp-close-mac'].forEach(function (id) {
    document.getElementById(id).addEventListener('click', function () {
      if (M.closeCommand) M.closeCommand();
      if (M.cancelFakeExport) M.cancelFakeExport();
      closePanel();
    });
  });
  ['mp-min', 'mp-min-mac'].forEach(function (id) {
    document.getElementById(id).addEventListener('click', minimize);
  });
  ['mp-max', 'mp-max-mac'].forEach(function (id) {
    document.getElementById(id).addEventListener('click', toggleMaximize);
  });
  bubble.addEventListener('click', function () { openPanel(); });
  // 点击工作台外部自动收起（普通关闭，保留悬浮球）
  document.addEventListener('mousedown', function (e) {
    if (!state.open && !state.minimized) return;
    if (e.target.closest && e.target.closest('#moyu-panel, #mp-bubble, .cmd-overlay, .boss-sim')) return;
    if (M.closeCommand) M.closeCommand();
    if (M.cancelFakeExport) M.cancelFakeExport();
    closePanel();
  });
  document.getElementById('mp-cmd-btn').addEventListener('click', function () { if (M.openCommand) M.openCommand(); });
  document.getElementById('mp-escape-btn').addEventListener('click', escape);
  document.getElementById('mp-settings-btn').addEventListener('click', function () {
    state.tab = 'settings'; renderNav(); renderStage();
  });
  (function draggable() {
    var bar = document.getElementById('mp-titlebar'), dragging = false, sx = 0, sy = 0, ox = 0, oy = 0;
    bar.addEventListener('dblclick', function (e) {
      if (e.target.closest('button')) return;
      toggleMaximize();
    });
    bar.addEventListener('mousedown', function (e) {
      if (e.target.closest('button') || state.maximized) return;
      dragging = true; sx = e.clientX; sy = e.clientY; ox = panel.offsetLeft; oy = panel.offsetTop;
    });
    document.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      panel.style.left = M.util.clamp(ox + e.clientX - sx, -panel.offsetWidth + 120, window.innerWidth - 120) + 'px';
      panel.style.top = M.util.clamp(oy + e.clientY - sy, 0, window.innerHeight - 40) + 'px';
    });
    document.addEventListener('mouseup', function () {
      if (!dragging) return;
      dragging = false;
      M.store.panelLeft = panel.offsetLeft;
      M.store.panelTop = panel.offsetTop;
      M.save();
    });
  })();
  (function resizable() {
    var rz = document.getElementById('mp-resizer'), dragging = false, sx = 0, sy = 0, ow = 0, oh = 0;
    rz.addEventListener('mousedown', function (e) {
      dragging = true; sx = e.clientX; sy = e.clientY; ow = panel.offsetWidth; oh = panel.offsetHeight;
      e.preventDefault();
    });
    document.addEventListener('mousemove', function (e) {
      if (!dragging) return;
      M.store.panelWidth = M.util.clamp(ow + e.clientX - sx, 520, window.innerWidth - 20);
      M.store.panelHeight = M.util.clamp(oh + e.clientY - sy, 400, window.innerHeight - 20);
      applyPanelStyle();
    });
    document.addEventListener('mouseup', function () { if (dragging) { dragging = false; M.save(); } });
  })();
  window.addEventListener('resize', applyPanelStyle);

  // 启动：挂载伪装壳并恢复主题、窗口风格与最大化状态
  applyTheme();
  applyWindowStyle();
  state.maximized = !!M.store.panelMaximized;
  applyMaximize();
  M.mountMask(M.store.mask);
  updateToday();
})(window.Moyu);
