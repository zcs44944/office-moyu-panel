/* 7 套办公伪装壳：Excel / IDE / Word / Console / Database / Dashboard / Mail + 自定义截图壳 */
(function (M) {
  'use strict';
  var esc = M.util.esc;
  var timers = [];
  var cleanups = [];
  var currentMask = null;
  var idleTimeout = null, lastInput = Date.now(), loadTimeout = null;

  function addTimer(fn, ms) { var id = setInterval(fn, ms); timers.push(id); return id; }
  // 伪装壳假内容草稿：轻量节流保存，cleanup 时强制落盘
  function draftSaver(key, getter) {
    var last = 0;
    return function (force) {
      var now = Date.now();
      if (!force && now - last < 400) return;
      last = now;
      try { M.storage.set('draft:' + key, getter()); } catch (e) {}
    };
  }
  function addListener(el, evt, fn, opt) { el.addEventListener(evt, fn, opt); cleanups.push(function () { el.removeEventListener(evt, fn, opt); }); }
  function destroy() {
    if (idleTimeout) { clearTimeout(idleTimeout); idleTimeout = null; }
    if (loadTimeout) { clearTimeout(loadTimeout); loadTimeout = null; }
    timers.forEach(clearInterval); timers = [];
    cleanups.forEach(function (f) { try { f(); } catch (e) {} }); cleanups = [];
    cancelFakeExport();
    currentMask = null;
  }
  function stealthBtn() {
    return '<button class="mask-stealth-btn" data-open-moyu title="工作台 (Alt+M)">·</button>';
  }
  function watermark() {
    if (!M.store.watermark) return '';
    var txt = esc(M.store.watermarkText || '内部业务资料 · 请勿外传');
    var out = '<div class="mask-watermark">';
    for (var y = 0; y < 5; y++) for (var x = 0; x < 5; x++) {
      out += '<span style="left:' + (x * 26 - 5) + '%;top:' + (y * 22 + 4) + '%">' + txt + '</span>';
    }
    return out + '</div>';
  }
  function bindStealth(root) {
    root.querySelectorAll('[data-open-moyu]').forEach(function (b) {
      addListener(b, 'click', function () { M.openPanel(); });
    });
    root.querySelectorAll('[data-fe-export]').forEach(function (b) {
      addListener(b, 'click', function () {
        M.fakeExport({ filename: b.dataset.feName || '业务报表导出.xlsx' });
      });
    });
  }

  /* 模拟「导出报表」进度弹窗：走完顺势呼出工作台 */
  var exportTimer = null, exportEl = null;
  function cancelFakeExport() {
    if (exportTimer) { clearInterval(exportTimer); exportTimer = null; }
    if (exportEl) { exportEl.remove(); exportEl = null; }
  }
  function fakeExport(opts) {
    cancelFakeExport();
    opts = opts || {};
    var filename = opts.filename || '2026年度经营数据分析表.xlsx';
    var pages = M.util.rand(6, 18), pct = 0;
    var root = document.getElementById('mask-root');
    var el = document.createElement('div');
    el.className = 'fe-mask';
    el.innerHTML =
      '<div class="fe-dialog">' +
        '<div class="fe-head"><span>' + esc(opts.title || '📤 导出进度') + '</span><span style="font-size:14px;color:#94a3b8">✕</span></div>' +
        '<div class="fe-body">' +
          '<div class="fe-file">文件：' + esc(filename) + '</div>' +
          '<div class="fe-bar"><i></i></div>' +
          '<div class="fe-meta"><span class="fe-phase">正在准备数据…</span><b class="fe-pct">0%</b></div>' +
        '</div>' +
        '<div class="fe-foot"><button class="m-btn sm" data-fe-cancel>取消</button></div>' +
      '</div>';
    root.appendChild(el);
    exportEl = el;
    function paint() {
      var phase = pct < 12 ? '正在连接数据源…' : pct < 28 ? '正在校验业务口径…' :
        pct < 82 ? ('正在生成工作表 ' + Math.min(pages, Math.ceil(pct / 82 * pages)) + ' / ' + pages + ' 页…') :
        pct < 95 ? '正在应用格式与水印…' : '即将完成…';
      el.querySelector('.fe-bar i').style.width = pct + '%';
      el.querySelector('.fe-phase').textContent = phase;
      el.querySelector('.fe-pct').textContent = pct + '%';
    }
    paint();
    exportTimer = setInterval(function () {
      pct = Math.min(100, pct + M.util.rand(4, 11));
      paint();
      if (pct >= 100) {
        cancelFakeExport();
        if (M.recordActivity) M.recordActivity('export');
        if (opts.autoOpen !== false && M.store.exportAutoOpen !== false) setTimeout(function () { M.openPanel(); }, 260);
      }
    }, 190);
    el.querySelector('[data-fe-cancel]').addEventListener('click', cancelFakeExport);
  }
  M.fakeExport = fakeExport;
  M.cancelFakeExport = cancelFakeExport;

  /* 纯伪装态下的「假动作」：不改动数据、不弹窗，仅让画面像有人在干活 */
  function triggerIdleAction() {
    if (!M.store.idleActivity) return;
    if (M.isPanelOpen && M.isPanelOpen()) return;
    var root = document.getElementById('mask-root');
    if (!root) return;
    var mask = currentMask;
    if (mask === 'excel') {
      var cells = root.querySelectorAll('.ex-grid td[data-cell]');
      if (!cells.length) return;
      var td = cells[M.util.rand(0, cells.length - 1)];
      root.querySelectorAll('.ex-grid td.sel').forEach(function (x) { x.classList.remove('sel'); });
      td.classList.add('sel');
      var id = td.dataset.cell;
      var nb = root.querySelector('#ex-namebox'), fi = root.querySelector('#ex-formulainput'), st = root.querySelector('#ex-selstat');
      if (nb) nb.textContent = id;
      if (fi) fi.value = td.textContent;
      if (st) st.textContent = '选中：' + id;
    } else if (mask === 'code') {
      var pos = root.querySelector('#cd-pos');
      if (pos) pos.textContent = '行 ' + M.util.rand(1, 26) + ', 列 ' + M.util.rand(1, 48);
    } else if (mask === 'word') {
      var sc = root.querySelector('.wd-scroll');
      if (sc) sc.scrollTop = M.util.clamp(sc.scrollTop + M.util.rand(-24, 24), 0, sc.scrollHeight);
      var wc = root.querySelector('#wd-count');
      if (wc) wc.textContent = M.util.rand(1260, 1320).toLocaleString();
    } else if (mask === 'mail') {
      var items = root.querySelectorAll('#ml-list .ml-item');
      if (items.length) items[M.util.rand(0, items.length - 1)].click();
    } else if (mask === 'db') {
      var timing = root.querySelector('#db-timing');
      if (timing) timing.textContent = '执行耗时 ' + (0.02 + Math.random() * 0.16).toFixed(3) + 's · 返回 36 行';
    } else if (mask === 'dashboard') {
      var rf = root.querySelector('#ds-refresh');
      if (rf) rf.textContent = nowTime();
    }
  }
  M.triggerIdleAction = triggerIdleAction;

  // 随机间隔的微动作调度；长时间无操作进入安静模式降低频率，避免机械节奏
  function scheduleIdle() {
    if (idleTimeout) clearTimeout(idleTimeout);
    var quiet = M.store.quietMode !== false && (Date.now() - lastInput > 120000);
    var delay = (quiet ? 9000 : 3200) + Math.random() * (quiet ? 7000 : 5200);
    idleTimeout = setTimeout(function () {
      triggerIdleAction();
      scheduleIdle();
    }, delay);
  }
  ['mousemove', 'mousedown', 'keydown'].forEach(function (evt) {
    window.addEventListener(evt, function () { lastInput = Date.now(); }, { passive: true });
  });

  var LOAD_TEXT = {
    excel: '正在刷新数据连接…', code: '正在保存工作区…', word: '正在同步云端文档…',
    mail: '正在收取新邮件…', console: '重连日志流…', db: '正在执行查询…', dashboard: '正在刷新数据集…'
  };
  function showFakeLoading() {
    var chip = document.createElement('div');
    chip.className = 'fake-loading';
    chip.innerHTML = '<i>⟳</i><span>' + (LOAD_TEXT[currentMask] || '正在同步…') + '</span>';
    document.body.appendChild(chip);
    setTimeout(function () { chip.remove(); }, 1400);
  }
  M.showFakeLoading = showFakeLoading;
  M.rescheduleFakeLoading = scheduleFakeLoading;
  function scheduleFakeLoading() {
    if (loadTimeout) clearTimeout(loadTimeout);
    var normal = M.store.fakeLoadingRate === 'normal';
    var delay = (normal ? 10000 : 20000) + Math.random() * (normal ? 10000 : 25000);
    loadTimeout = setTimeout(function () {
      if (M.store.fakeLoading !== false && !(M.isPanelOpen && M.isPanelOpen()) && !document.querySelector('.fe-mask')) showFakeLoading();
      scheduleFakeLoading();
    }, delay);
  }
  function nowTime() {
    var d = new Date();
    return [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':');
  }
  function stamp() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + nowTime();
  }
  function seeded(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /* ============ 1. Excel 报表 ============ */
  var UNITS = ['华东大区', '华南大区', '华北大区', '西南大区', '西北大区', '华中大区', '东北大区', '直营中心', '渠道一部', '渠道二部', '海外事业部', '政企客户部'];
  var LINES = ['企业版', '标准版', '专业版', '云服务', '集成实施', '运维支持', '数据产品'];
  var OWNERS = ['张伟', '李敏', '王磊', '陈静', '刘洋', '赵倩', '孙浩', '周婷', '吴昊', '郑凯'];
  function excelData(seed) {
    var r = seeded(seed), rows = [];
    for (var i = 0; i < 56; i++) {
      var budget = Math.round(120 + r() * 880);
      var actual = Math.round(budget * (0.72 + r() * 0.52));
      var cost = Math.round(actual * (0.48 + r() * 0.25));
      var rate = (actual / budget * 100).toFixed(1) + '%';
      var yoy = ((r() - 0.25) * 46).toFixed(1) + '%';
      var gross = (100 - cost / actual * 100).toFixed(1) + '%';
      rows.push([
        String(i + 1).padStart(3, '0'), UNITS[Math.floor(r() * UNITS.length)], LINES[Math.floor(r() * LINES.length)],
        budget.toLocaleString(), actual.toLocaleString(), rate, yoy, cost.toLocaleString(),
        (actual - cost).toLocaleString(), gross, Math.floor(20 + r() * 380), (82 + r() * 17).toFixed(1) + '%',
        OWNERS[Math.floor(r() * OWNERS.length)], i % 7 === 0 ? '重点跟进' : ''
      ]);
    }
    return rows;
  }
  function renderExcel(root) {
    var sheets = [
      { name: '经营汇总', seed: 2026, title: '2026 年度各业务单元经营指标汇总表（单位：万元）' },
      { name: 'Q4明细', seed: 4096, title: '2026 年第四季度收入与回款明细（单位：万元）' },
      { name: '预算执行', seed: 8192, title: '年度预算执行进度跟踪表' }
    ];
    var active = 0, sel = null;
    var head = ['序号', '业务单元', '产品线', '年度预算', '实际收入', '达成率', '同比', '成本', '毛利', '毛利率', '客户数', '回款率', '负责人', '备注'];
    var colLetters = 'ABCDEFGHIJKLMN'.split('');
    root.innerHTML =
      '<div class="mask-shell m-excel">' +
        '<div class="ex-titlebar"><span class="ex-logo">X</span><span class="ex-file" id="ex-filename">2026年度经营数据分析表.xlsx</span><span class="ex-right"><span id="ex-save">自动保存于 ' + nowTime() + '</span> · 已同步至 OneDrive · 兼容模式</span></div>' +
        '<div class="ex-ribbon-tabs"><div class="active">文件</div><div>开始</div><div>插入</div><div>页面布局</div><div>公式</div><div>数据</div><div>审阅</div><div>视图</div></div>' +
        '<div class="ex-ribbon">' +
          '<div class="ex-ribbon-group"><span class="ex-ribbon-btn"><i>📋</i>粘贴</span><span class="ex-ribbon-btn"><i>✂</i>剪切</span><span class="ex-ribbon-btn"><i>🖌</i>格式刷</span></div>' +
          '<div class="ex-ribbon-group"><span class="ex-ribbon-btn"><i>𝐁</i>加粗</span><span class="ex-ribbon-btn"><i>𝐈</i>倾斜</span><span class="ex-ribbon-btn"><i>💰</i>货币</span><span class="ex-ribbon-btn"><i>%</i>百分比</span><span class="ex-ribbon-btn"><i>≦</i>条件格式</span></div>' +
          '<div class="ex-ribbon-group"><span class="ex-ribbon-btn"><i>∑</i>自动求和</span><span class="ex-ribbon-btn"><i>📊</i>插入图表</span><span class="ex-ribbon-btn"><i>🔍</i>查找</span><span class="ex-ribbon-btn"><i>▦</i>筛选</span></div>' +
          '<div class="ex-ribbon-group" style="margin-left:auto"><span class="ex-ribbon-btn" data-fe-export data-fe-name="2026年度经营数据分析表.xlsx" title="导出报表"><i>📤</i>导出报表</span></div>' +
        '</div>' +
        '<div class="ex-formula"><div class="ex-namebox" id="ex-namebox">A1</div><span class="ex-fx">fx</span><input class="ex-formula-input" id="ex-formulainput" placeholder="输入值或公式（输入 MOYU 回车可打开工作台）" /></div>' +
        '<div class="ex-grid-wrap" id="ex-gridwrap"></div>' +
        '<div class="ex-sheetbar" id="ex-sheetbar"></div>' +
        '<div class="ex-statusbar"><span id="ex-selstat">就绪</span><span>平均值: —　计数: 0　求和: 0</span><span class="ex-right">100% <span>│</span> 简体中文 <span>│</span> ' + stealthBtn() + '</span></div>' +
      '</div>' + watermark();

    var gridwrap = root.querySelector('#ex-gridwrap');
    var sheetbar = root.querySelector('#ex-sheetbar');
    var namebox = root.querySelector('#ex-namebox');
    var finput = root.querySelector('#ex-formulainput');
    var dataCache = M.storage.get('draft:excel', null) || {};
    var saveExcel = draftSaver('excel', function () { return dataCache; });
    function getData() {
      if (!dataCache[active]) dataCache[active] = excelData(sheets[active].seed);
      return dataCache[active];
    }
    function draw() {
      var rows = getData(), s = sheets[active];
      root.querySelector('#ex-filename').textContent = '2026年度经营数据分析表.xlsx - ' + s.name;
      var html = '<table class="ex-grid"><thead><tr><th class="corner">◢</th>';
      colLetters.forEach(function (c) { html += '<th>' + c + '</th>'; });
      for (var i = 15; i < 20; i++) html += '<th>' + String.fromCharCode(65 + i) + '</th>';
      html += '</tr></thead><tbody>';
      html += '<tr><th>1</th><td class="head" colspan="14" style="font-size:13px">' + esc(s.title) + '</td></tr>';
      html += '<tr><th>2</th><td colspan="14" style="color:#888;font-size:11px">编制部门：经营分析部　｜　统计口径：合并报表（未审计）　｜　更新日期：' + stamp().slice(0, 10) + '</td></tr>';
      html += '<tr><th>3</th>';
      head.forEach(function (h) { html += '<td class="head">' + h + '</td>'; });
      html += '</tr>';
      rows.forEach(function (row, ri) {
        html += '<tr><th>' + (ri + 4) + '</th>';
        row.forEach(function (cell, ci) {
          var id = colLetters[ci] + (ri + 4);
          var isNum = [0, 3, 4, 5, 6, 7, 8, 9, 10, 11].indexOf(ci) >= 0;
          html += '<td class="' + (isNum ? 'num' : '') + (sel === id ? ' sel' : '') + '" data-cell="' + id + '" data-r="' + ri + '" data-c="' + ci + '">' + esc(cell) + '</td>';
        });
        html += '</tr>';
      });
      html += '</tbody></table>';
      gridwrap.innerHTML = html;
      sheetbar.innerHTML = sheets.map(function (sh, i) {
        return '<div class="ex-sheet' + (i === active ? ' active' : '') + '" data-sheet="' + i + '">' + sh.name + '</div>';
      }).join('') + '<div style="margin-left:auto;font-size:11px;color:#888;padding-right:6px">就绪</div>';
      sheetbar.querySelectorAll('[data-sheet]').forEach(function (el) {
        addListener(el, 'click', function () { active = +el.dataset.sheet; sel = null; namebox.textContent = 'A1'; finput.value = ''; draw(); });
      });
      gridwrap.querySelectorAll('[data-cell]').forEach(function (td) {
        addListener(td, 'click', function () {
          gridwrap.querySelectorAll('td.sel').forEach(function (x) { x.classList.remove('sel'); });
          td.classList.add('sel');
          sel = td.dataset.cell;
          namebox.textContent = sel;
          finput.value = td.textContent;
          root.querySelector('#ex-selstat').textContent = '选中：' + sel + '　｜　' + head[+td.dataset.c];
        });
      });
    }
    addListener(finput, 'keydown', function (e) {
      if (e.key !== 'Enter' || !sel) return;
      var v = finput.value.trim();
      if (v.toUpperCase() === 'MOYU') { M.openPanel(); finput.value = ''; return; }
      var td = gridwrap.querySelector('[data-cell="' + sel + '"]');
      if (td) { td.textContent = v; getData()[+td.dataset.r][+td.dataset.c] = v; saveExcel(true); }
      M.audio.click();
    });
    addListener(namebox, 'keydown', function (e) {
      if (e.key !== 'Enter') return;
      if (namebox.textContent.trim().toUpperCase() === 'MOYU') M.openPanel();
    });
    draw();
    addTimer(function () { var el = root.querySelector('#ex-save'); if (el) el.textContent = '自动保存于 ' + nowTime(); }, 30000);
    return function () { saveExcel(true); };
  }

  /* ============ 2. IDE / VS Code ============ */
  var CODE_FILES = {
    'src/main.ts': {
      icon: '🟦', code:
`import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { setupStore } from './store'

const app = createApp(App)
setupStore(app)
app.use(router)
app.mount('#app')

// TODO: 补充埋点上报逻辑（Q4 迭代）
console.info('[bootstrap] application ready', import.meta.env.MODE)`
    },
    'src/api/order.ts': {
      icon: '🟨', code:
`import request from '@/utils/request'
import type { OrderQuery, OrderVO, PageResult } from '@/types/order'

export function queryOrders(params: OrderQuery): Promise<PageResult<OrderVO>> {
  return request.get<PageResult<OrderVO>>('/api/v2/orders', { params })
}

export function exportOrders(params: OrderQuery): Promise<Blob> {
  return request.post('/api/v2/orders/export', params, { responseType: 'blob' })
}

// 订单状态同步：仅允许 PENDING -> PAID -> SETTLED
export function syncOrderStatus(orderId: string, status: string) {
  return request.patch(\`/api/v2/orders/\${orderId}/status\`, { status })
}`
    },
    'src/utils/validate.ts': {
      icon: '🟨', code:
`export function isValidAmount(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 1_000_000_000
}

export function normalizeCode(input: string): string {
  return input.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
}

export function calcApprovalRate(actual: number, budget: number): number {
  if (!budget) return 0
  return Math.round((actual / budget) * 1000) / 10
}`
    },
    'package.json': {
      icon: '📦', code:
`{
  "name": "enterprise-report-portal",
  "version": "2.4.1",
  "private": true,
  "scripts": {
    "dev": "vite --host 0.0.0.0",
    "build": "vue-tsc --noEmit && vite build",
    "test": "vitest run --coverage",
    "lint": "eslint src --ext .ts,.vue --fix"
  },
  "dependencies": {
    "vue": "^3.4.21",
    "vue-router": "^4.3.0",
    "pinia": "^2.1.7",
    "echarts": "^5.5.0"
  }
}`
    },
    'README.md': {
      icon: '📄', code:
`# 经营分析 portal

## 本地启动
npm install
npm run dev

## 目录说明
- src/api      接口封装
- src/views    页面视图
- src/store    全局状态
- src/utils    通用工具

## 发布记录
- v2.4.1  修复导出报表分页问题
- v2.4.0  新增季度对比视图`
    }
  };
  function colorizeCode(s) {
    var e = esc(s);
    e = e.replace(/\b(import|export|from|const|let|return|if|type|interface|function|Promise|true|false|null)\b/g, '<span class="tok-k">$1</span>');
    e = e.replace(/\b(\d+)\b/g, '<span class="tok-n">$1</span>');
    return e;
  }
  function highlight(code) {
    var re = /(\/\/.*$)|('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`)/g;
    return code.split('\n').map(function (line) {
      var out = '', last = 0, m;
      re.lastIndex = 0;
      while ((m = re.exec(line)) !== null) {
        out += colorizeCode(line.slice(last, m.index)) +
          '<span class="tok-' + (m[1] ? 'c' : 's') + '">' + esc(m[0]) + '</span>';
        last = re.lastIndex;
      }
      return out + colorizeCode(line.slice(last));
    }).join('\n');
  }
  function renderCode(root) {
    var files = Object.keys(CODE_FILES), active = 'src/main.ts';
    root.innerHTML =
      '<div class="mask-shell m-code">' +
        '<div class="cd-titlebar"><div class="cd-menu"><span>文件</span><span>编辑</span><span>选择</span><span>查看</span><span>终端</span><span>帮助</span></div><div class="cd-title">report-portal — Visual Studio Code</div><div style="font-size:11px;color:#888">—　□　×</div></div>' +
        '<div class="cd-middle">' +
          '<div class="cd-activity"><span class="active">▤</span><span>🔍</span><span>⑂</span><span>▷</span><span>▦</span><span style="margin-top:auto">⚙</span></div>' +
          '<div class="cd-explorer"><div class="cd-panel-title">资源管理器</div><div class="cd-tree" id="cd-tree"></div></div>' +
          '<div class="cd-editor">' +
            '<div class="cd-tabs" id="cd-tabs"></div>' +
            '<div class="cd-code-wrap"><div class="cd-gutter" id="cd-gutter"></div><pre class="cd-code" id="cd-code" contenteditable="true" spellcheck="false"></pre><div class="cd-minimap" id="cd-minimap"></div></div>' +
          '</div>' +
        '</div>' +
        '<div class="cd-terminal"><div class="cd-terminal-tabs"><b>终端</b><span>问题</span><span>输出</span><span>调试控制台</span></div><div class="cd-terminal-body" id="cd-term"></div></div>' +
        '<div class="cd-statusbar"><span>⑂ main*</span><span>⚠ 0　✕ 0</span><div class="right"><span id="cd-pos">行 1, 列 1</span><span>空格: 2</span><span>UTF-8</span><span>TypeScript</span>' + stealthBtn() + '</div></div>' +
      '</div>' + watermark();

    var tree = root.querySelector('#cd-tree'), tabs = root.querySelector('#cd-tabs');
    var codeEl = root.querySelector('#cd-code'), gutter = root.querySelector('#cd-gutter');
    var term = root.querySelector('#cd-term'), minimap = root.querySelector('#cd-minimap');
    var edited = M.storage.get('draft:code', {}) || {};
    var saveCode = draftSaver('code', function () { return edited; });
    function currentCode() { return edited[active] != null ? edited[active] : CODE_FILES[active].code; }
    function paint() {
      var code = currentCode(), lines = code.split('\n');
      codeEl.innerHTML = highlight(code);
      gutter.innerHTML = lines.map(function (_, i) { return i + 1; }).join('<br>');
      minimap.innerHTML = Array.from({ length: Math.min(46, lines.length) }, function (_, i) {
        return '<i style="width:' + (25 + (i * 37) % 65) + '%;margin-left:' + ((i * 13) % 12) + 'px"></i>';
      }).join('');
      tree.innerHTML = '<div class="cd-tree-row" style="color:#fff;font-weight:600">▾ REPORT-PORTAL</div>' +
        files.map(function (f) {
          return '<div class="cd-tree-row' + (f === active ? ' active' : '') + '" data-file="' + esc(f) + '"><span class="ico">' + CODE_FILES[f].icon + '</span>' + esc(f.split('/').pop()) + '</div>';
        }).join('');
      tabs.innerHTML = files.map(function (f) {
        return '<div class="cd-tab' + (f === active ? ' active' : '') + '" data-file="' + esc(f) + '"><span>' + CODE_FILES[f].icon + '</span>' + esc(f.split('/').pop()) + (edited[f] != null ? ' ●' : '') + '</div>';
      }).join('');
      root.querySelectorAll('[data-file]').forEach(function (el) {
        addListener(el, 'click', function () { active = el.dataset.file; paint(); });
      });
    }
    addListener(codeEl, 'input', function () { edited[active] = codeEl.innerText; saveCode(); });
    var termLines = [
      '<span class="ok">➜</span> report-portal git:(main) npm run dev',
      '> report-portal@2.4.1 dev',
      '> vite --host 0.0.0.0',
      '',
      '  <span class="ok">VITE v5.2.8</span>  ready in 412 ms',
      '  ➜  Local:   http://localhost:5173/',
      '  ➜  Network: http://192.168.1.108:5173/',
      '<span class="warn">[vite] hmr update /src/api/order.ts</span>'
    ];
    function appendTerm(line) {
      termLines.push(line);
      if (termLines.length > 60) termLines.shift();
      term.innerHTML = termLines.join('<br>');
      term.scrollTop = term.scrollHeight;
    }
    appendTerm('');
    var more = [
      '<span class="ok">✓</span> 12:04:31 [INFO] GET /api/v2/orders 200 34ms',
      '<span class="warn">[vite] hmr update /src/views/Dashboard.vue</span>',
      '<span class="ok">✓</span> 12:04:48 [INFO] POST /api/v2/orders/export 200 128ms',
      '<span class="ok">➜</span> report-portal git:(main) <span class="ok">✓</span> tests passed (24/24)'
    ];
    var ti = 0;
    addTimer(function () { appendTerm(more[ti++ % more.length]); }, 6500);
    paint();
    return function () { saveCode(true); };
  }

  /* ============ 3. Word 需求文档 ============ */
  function renderWord(root) {
    root.innerHTML =
      '<div class="mask-shell m-word">' +
        '<div class="wd-titlebar"><span style="font-weight:800">W</span><span id="wd-save">2026Q4_业务中台需求规格说明书_v3.2.docx — 已保存 ' + nowTime() + '</span><span class="right">共享 · 批注 2 · 修订：关闭</span></div>' +
        '<div class="wd-ribbon">' +
          '<div class="wd-ribbon-group"><div class="wd-ribbon-row"><b>粘贴</b><b>剪切</b><b>复制</b></div><div style="text-align:center">剪贴板</div></div>' +
          '<div class="wd-ribbon-group"><div class="wd-ribbon-row"><b>正文</b><b>标题 1</b><b>标题 2</b><b>𝐁</b><b>𝐈</b><b>𝐔</b></div><div style="text-align:center">字体与段落</div></div>' +
          '<div class="wd-ribbon-group"><div class="wd-ribbon-row"><b>☰ 项目符号</b><b>① 编号</b><b>▦ 表格</b><b>📎 附件</b></div><div style="text-align:center">插入</div></div>' +
          '<div class="wd-ribbon-group"><div class="wd-ribbon-row"><b>审阅</b><b>修订</b><b>比较</b><b data-fe-export data-fe-name="2026Q4_业务中台需求规格说明书_v3.2.pdf">导出 PDF</b></div><div style="text-align:center">审阅与共享</div></div>' +
        '</div>' +
        '<div class="wd-main">' +
          '<div class="wd-nav"><h4>导航窗格</h4><a class="active" href="#w1">1. 项目概述</a><a href="#w2">2. 业务目标与范围</a><a href="#w3">3. 功能需求</a><a href="#w4">4. 数据口径说明</a><a href="#w5">5. 里程碑与排期</a><a href="#w6">6. 风险与依赖</a></div>' +
          '<div class="wd-scroll"><article class="wd-paper" id="wd-paper" contenteditable="true" spellcheck="false">' +
            '<h1>2026 年第四季度业务中台需求规格说明书</h1>' +
            '<div class="wd-meta">文档版本：V3.2　｜　编制：产品与经营分析联合项目组　｜　密级：内部　｜　最后更新：' + stamp().slice(0, 10) + '</div>' +
            '<h2 id="w1">1. 项目概述</h2>' +
            '<p>为支撑第四季度多业务线协同与经营指标统一归集，拟对现有业务中台进行能力增强，重点解决跨部门数据口径不一致、报表导出耗时长、审批链路不透明等问题。本规格说明书作为研发、测试与验收的基准依据。</p>' +
            '<h2 id="w2">2. 业务目标与范围</h2>' +
            '<p>本期建设覆盖订单归集、预算执行跟踪、经营看板与导出中心四个模块；不涉及底层账务系统的改造，历史数据以只读方式接入。量化目标如下：</p>' +
            '<table><tr><th>指标项</th><th>当前基线</th><th>目标值</th><th>验收方式</th></tr>' +
            '<tr><td>报表生成耗时（P95）</td><td>18.6 s</td><td>≤ 5 s</td><td>压测报告</td></tr>' +
            '<tr><td>指标口径一致率</td><td>91.2%</td><td>≥ 99.5%</td><td>抽样核对</td></tr>' +
            '<tr><td>月度人工核对工时</td><td>42 h</td><td>≤ 10 h</td><td>试运行统计</td></tr></table>' +
            '<h2 id="w3">3. 功能需求</h2>' +
            '<h3>3.1 经营指标汇总</h3><p>系统应按业务单元、产品线、时间维度聚合预算、实际收入、成本与回款数据，支持达成率、同比、毛利率的自动计算，并保留手工调整留痕。</p>' +
            '<h3>3.2 导出与分享</h3><p>支持按当前筛选条件导出 Excel 与 PDF；导出任务异步执行，完成后通过站内消息通知，文件保留 7 天并带水印。</p>' +
            '<h2 id="w4">4. 数据口径说明</h2><p>所有金额字段统一以万元为单位，保留两位小数；达成率 = 实际收入 ÷ 年度预算 × 100%；回款率按自然月归集，不含预收账款。</p>' +
            '<h2 id="w5">5. 里程碑与排期</h2>' +
            '<table><tr><th>阶段</th><th>交付内容</th><th>计划时间</th><th>责任人</th></tr>' +
            '<tr><td>M1 需求冻结</td><td>本规格说明书评审通过</td><td>10/12</td><td>产品组</td></tr>' +
            '<tr><td>M2 联调验收</td><td>核心接口与看板上线</td><td>11/08</td><td>研发组</td></tr>' +
            '<tr><td>M3 灰度发布</td><td>三个大区试运行</td><td>12/01</td><td>项目组</td></tr></table>' +
            '<h2 id="w6">6. 风险与依赖</h2><p>依赖数据中台于 M1 前完成历史口径清洗；若账务系统接口延期，将先用离线快照保障看板展示。变更需经联合项目组评审后记录至版本历史。</p>' +
          '</article></div>' +
        '</div>' +
        '<div class="wd-status"><span>第 1 页，共 6 页　｜　字数：<span id="wd-count">1,286</span></span><span>中文（中国）</span><span class="right">100%　│　' + stealthBtn() + '</span></div>' +
      '</div>' + watermark();
    var paper = root.querySelector('#wd-paper');
    var savedDoc = M.storage.get('draft:word', null);
    if (savedDoc) paper.innerHTML = savedDoc;
    var saveWord = draftSaver('word', function () { return paper.innerHTML; });
    addListener(paper, 'input', function () {
      root.querySelector('#wd-count').textContent = paper.innerText.replace(/\s/g, '').length.toLocaleString();
      saveWord();
    });
    root.querySelectorAll('.wd-nav a').forEach(function (a) {
      addListener(a, 'click', function (e) {
        e.preventDefault();
        root.querySelectorAll('.wd-nav a').forEach(function (x) { x.classList.remove('active'); });
        a.classList.add('active');
        var t = root.querySelector(a.getAttribute('href'));
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    addTimer(function () { var el = root.querySelector('#wd-save'); if (el) el.textContent = '2026Q4_业务中台需求规格说明书_v3.2.docx — 已保存 ' + nowTime(); }, 30000);
    return function () { saveWord(true); };
  }

  /* ============ 4. 服务器日志控制台 ============ */
  var LOG_TPL = [
    ['INFO', 'GET /api/v2/orders?page=1&size=20 -> 200 (18ms) trace_id=8f3a91c2'],
    ['INFO', 'POST /api/v2/report/snapshot -> 201 (142ms) rows=1284'],
    ['SQL', 'SELECT unit_code, SUM(actual_amount) FROM t_order GROUP BY unit_code [42ms]'],
    ['INFO', 'Redis GET cache:report:q4:summary HIT (2ms)'],
    ['WARN', 'slow query detected: 312ms threshold=200ms path=/api/v2/analytics/trend'],
    ['INFO', 'health check passed: mysql=ok redis=ok mq=ok disk=62%'],
    ['INFO', 'mq consumer [order-sync] offset=482391 lag=0 (6ms)'],
    ['INFO', 'PUT /api/v2/approval/AP2026120088 -> 200 (31ms) operator=zhang.wei'],
    ['ERROR', 'connection reset by peer 10.24.7.19:5432, retrying (1/3)'],
    ['INFO', 'scheduled job [daily-aggregate] finished in 1.82s, affected=356'],
    ['INFO', 'GET /actuator/prometheus -> 200 (9ms)'],
    ['WARN', 'memory usage 78.4% of heap, gc pause 24ms']
  ];
  function renderConsole(root) {
    root.innerHTML =
      '<div class="mask-shell m-console">' +
        '<div class="lg-titlebar"><span>🖥 prod-app-03 — SSH: ops@10.24.7.19:22 — tail -f /var/log/app/server.log</span><span class="right">UTF-8　│　80×24　│　' + stamp().slice(0, 10) + '</span></div>' +
        '<div class="lg-toolbar"><span class="live">LIVE TAIL</span><span>环境：production</span><span>节点：app-03 / 10.24.7.19</span><span>级别：INFO+</span><span style="margin-left:auto">刷新频率 ' + M.store.logSpeed + 'ms</span></div>' +
        '<div class="lg-stream" id="lg-stream"></div>' +
        '<div class="lg-input-row"><span>ops@app-03:~$</span><input id="lg-cmd" autocomplete="off" placeholder="输入命令（help / status / tail / clear / top）" /></div>' +
        '<div class="lg-status"><span>连接正常 · 已接收 <span id="lg-count">0</span> 行</span><span>CPU 18.6%　MEM 62.3%　DISK 41%</span><span class="right">session #4021　│　' + stealthBtn() + '</span></div>' +
      '</div>' + watermark();
    var stream = root.querySelector('#lg-stream'), cmd = root.querySelector('#lg-cmd');
    var count = 0;
    function push(level, msg) {
      var d = new Date();
      var ts = [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':') + '.' + String(d.getMilliseconds()).padStart(3, '0');
      var div = document.createElement('div');
      div.className = 'lg-line';
      div.innerHTML = '<span class="ts">' + ts + '</span> <span class="' + level + '">' + level + '</span> <span class="msg">' + esc(msg) + '</span>';
      stream.appendChild(div);
      count++;
      root.querySelector('#lg-count').textContent = count;
      if (stream.children.length > 220) stream.removeChild(stream.firstChild);
      stream.scrollTop = stream.scrollHeight;
    }
    for (var i = 0; i < 22; i++) {
      var t = LOG_TPL[i % LOG_TPL.length]; push(t[0], t[1]);
    }
    addTimer(function () {
      var t = M.util.pick(LOG_TPL); push(t[0], t[1]);
    }, Math.max(250, M.store.logSpeed || 750));
    addListener(cmd, 'keydown', function (e) {
      if (e.key !== 'Enter') return;
      var v = cmd.value.trim(); cmd.value = '';
      if (!v) return;
      push('INFO', '$ ' + v);
      var c = v.toLowerCase();
      if (c === 'help') push('INFO', '可用命令: help, status, top, tail, clear, date, whoami');
      else if (c === 'status') push('INFO', 'service=RUNNING uptime=18d 06h 12m healthy=3/3 qps=142 latency_p95=38ms');
      else if (c === 'top') push('INFO', 'PID   USER    %CPU %MEM COMMAND  |  1842 ops 12.4 18.2 java -jar app.jar');
      else if (c === 'tail') push('INFO', 'tail -n 50 /var/log/app/server.log (见上方实时流)');
      else if (c === 'clear') stream.innerHTML = '';
      else if (c === 'date') push('INFO', stamp());
      else if (c === 'whoami') push('INFO', 'ops (uid=1001) groups=app-ops,log-read');
      else if (c === 'moyu') M.openPanel();
      else push('WARN', 'bash: ' + v.split(' ')[0] + ': command not found');
    });
    return function () {};
  }

  /* ============ 5. 数据库查询面板 ============ */
  var DB_TABLES = {
    't_order': ['id', 'order_no', 'unit_code', 'amount', 'status', 'created_at'],
    't_budget': ['id', 'fiscal_year', 'unit_code', 'budget_amount', 'used_amount', 'updated_at'],
    't_customer': ['id', 'customer_name', 'industry', 'level', 'owner', 'created_at'],
    't_approval': ['id', 'biz_no', 'approver', 'result', 'comment', 'handle_time']
  };
  function renderDb(root) {
    root.innerHTML =
      '<div class="mask-shell m-db">' +
        '<div class="db-top"><span>⛁ DataGrip — prod_report@10.24.7.31:3306 / report_db</span><span class="right">连接：生产只读副本　│　字符集 utf8mb4</span></div>' +
        '<div class="db-main">' +
          '<div class="db-side"><h4>数据库连接</h4><div class="db-conn">▾ report_db (prod_ro)</div>' +
            Object.keys(DB_TABLES).map(function (t) { return '<div class="db-tbl" data-tbl="' + t + '">▤ ' + t + '</div>'; }).join('') +
            '<h4>视图</h4><div class="db-tbl">▦ v_quarter_summary</div><div class="db-tbl">▦ v_unit_achievement</div></div>' +
          '<div class="db-content">' +
            '<div class="db-editor-bar"><span class="m-tag">SQL 编辑器</span><button class="m-btn primary sm" id="db-run">▶ 执行 (Ctrl+Enter)</button><button class="m-btn sm" id="db-explain">解释执行计划</button><span style="margin-left:auto;font-size:11px;color:#94a3b8">只读事务</span></div>' +
            '<textarea class="db-sql" id="db-sql" spellcheck="false">SELECT id, order_no, unit_code, amount, status, created_at\nFROM t_order\nWHERE created_at >= \'2026-10-01\'\nORDER BY created_at DESC\nLIMIT 50;</textarea>' +
            '<div class="db-result-head"><span id="db-resinfo">结果集</span><span style="margin-left:auto;cursor:pointer" data-fe-export data-fe-name="report_db_query_result.csv">导出结果 ▾</span></div>' +
            '<div class="db-result-wrap" id="db-result"></div>' +
          '</div>' +
        '</div>' +
        '<div class="db-status"><span>已连接 · prod_report@10.24.7.31</span><span id="db-timing">执行耗时 0.042s · 返回 0 行</span><span class="right">MySQL 8.0.36　│　' + stealthBtn() + '</span></div>' +
      '</div>' + watermark();
    var sqlEl = root.querySelector('#db-sql'), resultWrap = root.querySelector('#db-result');
    var savedSql = M.storage.get('draft:sql', null);
    if (savedSql) sqlEl.value = savedSql;
    var saveSql = draftSaver('sql', function () { return sqlEl.value; });
    addListener(sqlEl, 'input', saveSql);
    var rnd = seeded(3306);
    function run() {
      var sql = sqlEl.value;
      var m = sql.match(/from\s+([a-z_][a-z0-9_]*)/i);
      var table = (m && DB_TABLES[m[1]]) ? m[1] : 't_order';
      var cols = DB_TABLES[table], rows = [];
      for (var i = 0; i < 36; i++) {
        var row = {};
        cols.forEach(function (c) {
          if (c === 'id') row[c] = 10000 + Math.floor(rnd() * 89999);
          else if (c === 'order_no') row[c] = 'SO26' + String(100000 + Math.floor(rnd() * 899999));
          else if (c === 'unit_code') row[c] = 'BU-' + String(100 + Math.floor(rnd() * 20));
          else if (c === 'amount' || /amount/.test(c)) row[c] = (rnd() * 480 + 12).toFixed(2);
          else if (c === 'status' || c === 'result') row[c] = M.util.pick(['PAID', 'SETTLED', 'APPROVED', 'PENDING']);
          else if (c === 'fiscal_year') row[c] = 2026;
          else if (/time|at$/.test(c)) row[c] = '2026-' + M.util.rand(10, 12) + '-' + String(M.util.rand(1, 28)).padStart(2, '0') + ' ' + String(M.util.rand(9, 19)).padStart(2, '0') + ':' + String(M.util.rand(0, 59)).padStart(2, '0') + ':' + String(M.util.rand(0, 59)).padStart(2, '0');
          else if (c === 'customer_name') row[c] = M.util.pick(['华创科技', '鼎盛实业', '远航集团', '中新数据', '博联信息', '嘉禾商贸']) + '有限公司';
          else if (c === 'approver' || c === 'owner') row[c] = M.util.pick(['张伟', '李敏', '王磊', '陈静']);
          else if (c === 'level') row[c] = M.util.pick(['A', 'B', 'C']);
          else if (c === 'industry') row[c] = M.util.pick(['制造业', '互联网', '能源', '零售']);
          else row[c] = '—';
        });
        rows.push(row);
      }
      var html = '<table class="db-result"><thead><tr><th>#</th>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>';
      rows.forEach(function (r, i) {
        html += '<tr><td style="color:#94a3b8">' + (i + 1) + '</td>' + cols.map(function (c) { return '<td>' + esc(r[c]) + '</td>'; }).join('') + '</tr>';
      });
      resultWrap.innerHTML = html + '</tbody></table>';
      root.querySelector('#db-resinfo').textContent = table + ' · ' + rows.length + ' 行';
      root.querySelector('#db-timing').textContent = '执行耗时 ' + (0.02 + rnd() * 0.16).toFixed(3) + 's · 返回 ' + rows.length + ' 行';
      M.audio.click();
    }
    addListener(root.querySelector('#db-run'), 'click', run);
    addListener(root.querySelector('#db-explain'), 'click', function () {
      resultWrap.innerHTML = '<table class="db-result"><thead><tr><th>id</th><th>select_type</th><th>table</th><th>type</th><th>key</th><th>rows</th><th>Extra</th></tr></thead><tbody>' +
        '<tr><td>1</td><td>SIMPLE</td><td>t_order</td><td>range</td><td>idx_created_at</td><td>1284</td><td>Using index condition</td></tr></tbody></table>';
      root.querySelector('#db-resinfo').textContent = '执行计划 (EXPLAIN)';
    });
    addListener(sqlEl, 'keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); } });
    root.querySelectorAll('[data-tbl]').forEach(function (el) {
      addListener(el, 'click', function () {
        var t = el.dataset.tbl;
        sqlEl.value = 'SELECT *\nFROM ' + t + '\nLIMIT 50;';
        saveSql(true);
        run();
      });
    });
    run();
    return function () { saveSql(true); };
  }

  /* ============ 6. BI 数据看板 ============ */
  function linePath(vals, w, h) {
    var max = Math.max.apply(null, vals) * 1.15, min = 0;
    return vals.map(function (v, i) {
      var x = (i / (vals.length - 1)) * (w - 40) + 20;
      var y = h - 20 - ((v - min) / (max - min)) * (h - 45);
      return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }).join(' ');
  }
  function renderDash(root) {
    var periods = {
      '本月': { kpi: ['¥ 1,284.6 万', '96.8%', '¥ 218.3 万', '342 家'], delta: ['+12.4%', '+3.2%', '+8.1%', '+19 家'], line: [62, 78, 71, 90, 84, 102, 96, 118, 112, 134], bar: [68, 82, 75, 94, 88, 102] },
      '上季度': { kpi: ['¥ 3,642.1 万', '98.2%', '¥ 612.8 万', '918 家'], delta: ['+9.7%', '+1.8%', '+6.4%', '+57 家'], line: [180, 196, 210, 198, 224, 232, 240, 255, 248, 268], bar: [220, 245, 238, 260, 252, 278] },
      '本年度': { kpi: ['¥ 13,908.4 万', '101.3%', '¥ 2,406.5 万', '3,126 家'], delta: ['+16.2%', '+4.5%', '+11.3%', '+214 家'], line: [720, 810, 860, 920, 1010, 1080, 1160, 1240, 1320, 1390], bar: [880, 960, 1020, 1120, 1210, 1340] }
    };
    var active = '本月';
    var labels = ['经营收入走势（万元）', '各业务单元收入对比', '区域', '华东', '华南', '华北', '西南', '华中', '西北'];
    root.innerHTML =
      '<div class="mask-shell m-dash">' +
        '<div class="ds-top"><h3>📊 经营分析驾驶舱</h3><span class="m-tag">数据截至 ' + stamp().slice(0, 10) + ' 08:00</span>' +
          '<div class="filters"><span>统计周期</span><span id="ds-periods"></span><button class="m-btn sm" id="ds-export" data-fe-export data-fe-name="经营分析驾驶舱_明细报表.xlsx">导出报表</button></div></div>' +
        '<div class="ds-body">' +
          '<div class="ds-kpis" id="ds-kpis"></div>' +
          '<div class="ds-charts"><div class="ds-card"><h4>经营收入走势（近 10 周）</h4><svg id="ds-line" viewBox="0 0 600 190"></svg></div>' +
          '<div class="ds-card"><h4>各业务单元对比</h4><svg id="ds-bar" viewBox="0 0 260 190"></svg></div></div>' +
          '<div class="ds-card"><h4>明细数据预览</h4><table class="ds-table" id="ds-table"></table></div>' +
        '</div>' +
        '<div class="ds-status"><span>数据源：report_db · 最近刷新 <b id="ds-refresh">' + nowTime() + '</b></span><span>口径：合并报表</span><span class="right">行级权限：华东大区　│　' + stealthBtn() + '</span></div>' +
      '</div>' + watermark();
    function draw() {
      var d = periods[active];
      var names = ['累计收入', '预算达成率', '毛利额', '活跃客户'];
      root.querySelector('#ds-kpis').innerHTML = names.map(function (n, i) {
        return '<div class="ds-kpi"><div class="k-label">' + n + '</div><div class="k-val">' + d.kpi[i] + '</div><div class="k-delta' + (i === 1 ? '' : '') + '">环比 ' + d.delta[i] + '</div></div>';
      }).join('');
      var path = linePath(d.line, 600, 190);
      var pts = d.line.map(function (v, i) { return [ (i / (d.line.length - 1)) * 560 + 20, 170 - (v / (Math.max.apply(null, d.line) * 1.15)) * 150 ]; });
      root.querySelector('#ds-line').innerHTML =
        '<line x1="20" y1="170" x2="580" y2="170" stroke="#e2e8f0"/>' +
        '<line x1="20" y1="110" x2="580" y2="110" stroke="#f1f5f9"/>' +
        '<line x1="20" y1="50" x2="580" y2="50" stroke="#f1f5f9"/>' +
        '<path d="' + path + '" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<path d="' + path + ' L580 170 L20 170 Z" fill="rgba(37,99,235,.08)"/>' +
        pts.map(function (p) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="#2563eb"/>'; }).join('');
      var maxBar = Math.max.apply(null, d.bar);
      root.querySelector('#ds-bar').innerHTML = d.bar.map(function (v, i) {
        var bh = v / maxBar * 130, x = 16 + i * 40;
        return '<rect x="' + x + '" y="' + (170 - bh).toFixed(1) + '" width="24" height="' + bh.toFixed(1) + '" rx="3" fill="' + (i === 5 ? '#2563eb' : '#93c5fd') + '"/>' +
          '<text x="' + (x + 12) + '" y="186" font-size="10" fill="#94a3b8" text-anchor="middle">' + labels[3 + i] + '</text>';
      }).join('');
      var rnd = seeded(active.length * 7919);
      var th = ['业务单元', '产品线', '预算(万)', '实际(万)', '达成率', '同比', '负责人'];
      var rows = [];
      for (var i = 0; i < 8; i++) {
        var budget = Math.round(180 + rnd() * 600), actual = Math.round(budget * (0.8 + rnd() * 0.4));
        rows.push([UNITS[i], LINES[i % LINES.length], budget.toLocaleString(), actual.toLocaleString(), (actual / budget * 100).toFixed(1) + '%', ((rnd() - .2) * 30).toFixed(1) + '%', OWNERS[i]]);
      }
      root.querySelector('#ds-table').innerHTML = '<thead><tr>' + th.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>';
      root.querySelector('#ds-periods').innerHTML = Object.keys(periods).map(function (p) {
        return '<button class="m-btn sm' + (p === active ? ' primary' : '') + '" data-p="' + p + '">' + p + '</button>';
      }).join(' ');
      root.querySelectorAll('[data-p]').forEach(function (b) {
        addListener(b, 'click', function () { active = b.dataset.p; draw(); });
      });
    }
    draw();
    addTimer(function () { var el = root.querySelector('#ds-refresh'); if (el) el.textContent = nowTime(); }, 30000);
    return function () {};
  }

  /* ============ 7. 邮件客户端（Outlook 风格） ============ */
  var MAILS = [
    { from: '林晓雯 <lin.xiaowen@corp.com>', to: '我', time: '09:42', subject: '【周报】经营分析部第 50 周工作汇总', unread: true, folder: 'inbox',
      body: '各位好：\n\n附件为经营分析部第 50 周工作汇总，本周重点完成以下事项：\n1. 完成 Q4 各业务单元收入与回款口径核对，差异已收敛至 0.3% 以内；\n2. 季度经营看板 V2.4 上线试运行，报表平均生成耗时由 18.6s 降至 4.2s；\n3. 配合财务部完成年度预算执行进度复核。\n\n下周一 10:00 召开季度复盘会，请提前准备各自模块材料。\n\n林晓雯\n经营分析部' },
    { from: '财务共享中心 <finance@corp.com>', to: '我', time: '09:15', subject: '关于 Q4 预算调整审批流程的通知', unread: true, folder: 'inbox',
      body: '您好：\n\n根据年度预算管理要求，Q4 预算调整申请请于本周五 17:00 前在 OA 系统提交，并经部门负责人与财务 BP 双签。逾期将并入次年预算统筹。\n\n审批链路：申请人 → 部门负责人 → 财务 BP → 分管副总\n\n如有疑问请联系分机 8021。\n\n财务共享中心' },
    { from: '张伟 <zhang.wei@corp.com>', to: '我', time: '昨天', subject: 'Re: 华东大区 12 月回款明细核对', unread: false, folder: 'inbox',
      body: '收到，已按你给的口径重新导出。\n\n华东大区 12 月回款合计 1,284.6 万元，其中预收账款 96.2 万元已单独标注，未计入本月回款率。明细见附件第二个工作表。\n\n麻烦复核后回复确认，谢谢！\n\n张伟' },
    { from: '会议邀请 <calendar@corp.com>', to: '我', time: '昨天', subject: '会议邀请：2026Q4 经营复盘会（周三 10:00）', unread: false, folder: 'inbox',
      body: '会议主题：2026Q4 经营复盘与次年目标拆解\n时间：本周三 10:00 - 11:30\n地点：3 楼第二会议室 / 腾讯会议 842-661-290\n参会人：经营分析部、财务部、各业务单元负责人\n\n议程：\n10:00-10:20  Q4 经营指标回顾\n10:20-10:50  重点偏差归因分析\n10:50-11:30  次年目标与资源排布\n\n请提前 5 分钟入会。' },
    { from: '法务部 <legal@corp.com>', to: '我', time: '周一', subject: '供应商年度框架协议用印确认', unread: false, folder: 'inbox',
      body: '您好：\n\n与「华创信息技术有限公司」的 2027 年度框架协议已完成法务审核，条款无重大风险，现进入用印流程。\n\n合同编号：HT-2026-1284\n用印类型：公章 + 法人章\n请确认附件中第 7.2 条结算周期表述与业务约定一致后回复。\n\n法务合规部' },
    { from: 'IT 运维 <ops@corp.com>', to: '全体同事', time: '周一', subject: '【系统维护】报表平台周六 22:00-23:30 升级通知', unread: false, folder: 'inbox',
      body: '各位同事：\n\n报表平台将于本周六 22:00 - 23:30 进行数据库索引优化与版本升级，期间看板与导出功能可能短暂不可用，OA 与邮件不受影响。\n\n升级后若遇缓存异常，请强制刷新页面（Ctrl+F5）。\n\nIT 运维部' },
    { from: '我', to: '陈静 <chen.jing@corp.com>', time: '上周五', subject: '12 月经营分析材料初稿', unread: false, folder: 'sent',
      body: '陈静你好：\n\n12 月经营分析材料初稿已整理完毕，包含各业务单元达成率、同比与毛利结构三部分，详见附件。\n\n如有需要补充的维度请随时告诉我，我周一下午前修订。\n\n谢谢！' },
    { from: '我', to: '张伟', time: '草稿', subject: 'Q1 数据口径确认', unread: false, folder: 'draft',
      body: '张伟：\n\n关于明年 Q1 回款率统计口径，想再确认一下是否沿用自然月归集……（待补充）' }
  ];
  function renderMail(root) {
    var folder = 'inbox', active = 0, composing = false;
    var mails = M.storage.get('draft:mail-sent', []).concat(MAILS);
    root.innerHTML =
      '<div class="mask-shell m-mail">' +
        '<div class="ml-titlebar"><span style="font-weight:800">✉</span><span>收件箱 — Outlook</span>' +
          '<span class="ml-search">🔍 搜索邮件和联系人</span><span style="opacity:.9;font-size:11px">zcs44944 · 已登录</span></div>' +
        '<div class="ml-ribbon">' +
          '<div class="ml-tool primary" id="ml-new"><i>✉</i>新建邮件</div>' +
          '<div class="ml-tool" id="ml-reply"><i>↩</i>回复</div>' +
          '<div class="ml-tool" id="ml-forward"><i>↪</i>转发</div>' +
          '<div class="ml-tool" id="ml-export" data-fe-export data-fe-name="邮件列表_2026Q4.eml"><i>📤</i>导出</div>' +
          '<div class="ml-tool"><i>🗑</i>删除</div><div class="ml-tool"><i>📁</i>归档</div>' +
          '<div class="ml-tool"><i>⭐</i>标记</div><div class="ml-tool"><i>🏷</i>分类</div>' +
        '</div>' +
        '<div class="ml-main">' +
          '<div class="ml-folders"><div class="ml-account">📧 work@corp.com</div><div id="ml-folders"></div></div>' +
          '<div class="ml-list"><div class="ml-list-head" id="ml-listhead">收件箱</div><div id="ml-list"></div></div>' +
          '<div class="ml-read" id="ml-read"></div>' +
        '</div>' +
        '<div class="ml-status"><span>已同步 <b id="ml-sync">' + nowTime() + '</b></span><span>连接安全 · TLS 1.3</span>' +
          '<span class="right">磁盘配额 2.4 GB / 50 GB　│　' + stealthBtn() + '</span></div>' +
      '</div>' + watermark();
    var FOLDERS = [
      { id: 'inbox', name: '收件箱', icon: '📥' }, { id: 'draft', name: '草稿箱', icon: '📝' },
      { id: 'sent', name: '已发送', icon: '📤' }, { id: 'deleted', name: '已删除', icon: '🗑' }
    ];
    function visible() { return mails.filter(function (m, i) { return m.folder === folder || (folder === 'deleted' && i === 99); }); }
    function drawFolders() {
      root.querySelector('#ml-folders').innerHTML = FOLDERS.map(function (f) {
        var n = mails.filter(function (m) { return m.folder === f.id; }).length;
        return '<div class="ml-folder' + (f.id === folder ? ' active' : '') + '" data-f="' + f.id + '">' +
          '<span>' + f.icon + ' ' + f.name + '</span>' + (n ? '<span>' + n + '</span>' : '') + '</div>';
      }).join('');
      root.querySelectorAll('[data-f]').forEach(function (el) {
        addListener(el, 'click', function () { folder = el.dataset.f; composing = false; active = 0; drawFolders(); drawList(); drawRead(); });
      });
    }
    function drawList() {
      var list = visible();
      root.querySelector('#ml-listhead').textContent = FOLDERS.find(function (f) { return f.id === folder; }).name + '（' + list.length + '）';
      root.querySelector('#ml-list').innerHTML = list.map(function (m, i) {
        return '<div class="ml-item' + (m.unread ? ' unread' : '') + (i === active && !composing ? ' active' : '') + '" data-i="' + i + '">' +
          '<div class="r1"><b>' + esc(m.from.split(' <')[0]) + '</b><span>' + esc(m.time) + '</span></div>' +
          '<div class="sub">' + esc(m.subject) + '</div>' +
          '<div class="prev">' + esc(m.body.replace(/\n/g, ' ').slice(0, 46)) + '…</div></div>';
      }).join('') || '<div class="m-hint" style="padding:16px">此文件夹为空</div>';
      root.querySelectorAll('[data-i]').forEach(function (el) {
        addListener(el, 'click', function () {
          active = +el.dataset.i; composing = false;
          var m = visible()[active]; if (m) m.unread = false;
          drawList(); drawRead();
        });
      });
    }
    function drawRead() {
      var box = root.querySelector('#ml-read');
      if (composing) {
        box.innerHTML = '<div class="ml-compose"><h2>新邮件</h2>' +
          '<input id="ml-to" placeholder="收件人：" /><input id="ml-sub" placeholder="主题：" />' +
          '<div class="m-row" style="margin-bottom:12px"><button class="m-btn primary sm" id="ml-send">发送</button>' +
          '<button class="m-btn sm" id="ml-discard">放弃</button></div>' +
          '<div class="ml-body" contenteditable="true" spellcheck="false" id="ml-compose-body"><p>您好：</p><p><br></p><p>此致<br>敬礼</p></div></div>';
        var cd = M.storage.get('draft:mail-compose', null) || {};
        var toEl = box.querySelector('#ml-to'), subEl = box.querySelector('#ml-sub'), cbody = box.querySelector('#ml-compose-body');
        if (cd.to) toEl.value = cd.to;
        if (cd.sub) subEl.value = cd.sub;
        if (cd.body) cbody.innerHTML = cd.body;
        function saveCompose() {
          M.storage.set('draft:mail-compose', { to: toEl.value, sub: subEl.value, body: cbody.innerHTML });
        }
        addListener(toEl, 'input', saveCompose);
        addListener(subEl, 'input', saveCompose);
        addListener(cbody, 'input', saveCompose);
        addListener(box.querySelector('#ml-send'), 'click', function () {
          var to = toEl.value.trim() || '收件人';
          var sub = subEl.value.trim() || '（无主题）';
          mails.unshift({ from: '我', to: to, time: '刚刚', subject: sub, unread: false, folder: 'sent', body: cbody.innerText });
          M.storage.set('draft:mail-sent', mails.filter(function (x) { return x.folder === 'sent'; }).slice(0, 20));
          M.storage.remove('draft:mail-compose');
          composing = false; folder = 'sent'; active = 0; drawFolders(); drawList(); drawRead();
        });
        addListener(box.querySelector('#ml-discard'), 'click', function () {
          M.storage.remove('draft:mail-compose');
          composing = false; drawList(); drawRead();
        });
        return;
      }
      var m = visible()[active];
      if (!m) { box.innerHTML = '<div class="m-hint" style="padding:30px">选择一封邮件查看内容</div>'; return; }
      box.innerHTML = '<h2>' + esc(m.subject) + '</h2>' +
        '<div class="ml-meta"><div><b>' + esc(m.from) + '</b></div><div>收件人：' + esc(m.to) + '　｜　' + esc(m.time) + '</div></div>' +
        '<div class="ml-body" contenteditable="true" spellcheck="false">' + m.body.split('\n').map(esc).join('<br>') + '</div>';
    }
    addListener(root.querySelector('#ml-new'), 'click', function () { composing = true; drawList(); drawRead(); });
    addListener(root.querySelector('#ml-reply'), 'click', function () {
      var m = visible()[active]; composing = true; drawList(); drawRead();
      if (m) {
        root.querySelector('#ml-to').value = m.from;
        root.querySelector('#ml-sub').value = 'Re: ' + m.subject.replace(/^Re:\s*/, '');
        root.querySelector('#ml-sub').dispatchEvent(new Event('input'));
      }
    });
    addListener(root.querySelector('#ml-forward'), 'click', function () {
      var m = visible()[active]; composing = true; drawList(); drawRead();
      if (m) {
        root.querySelector('#ml-sub').value = 'Fwd: ' + m.subject;
        root.querySelector('#ml-sub').dispatchEvent(new Event('input'));
      }
    });
    addTimer(function () { var el = root.querySelector('#ml-sync'); if (el) el.textContent = nowTime(); }, 30000);
    drawFolders(); drawList(); drawRead();
    return function () {};
  }

  function renderCustom(root) {
    var cfg = M.store.customMask || {};
    root.innerHTML = '<div class="mask-shell m-custom" style="background-image:url(&quot;' + (cfg.img || '') + '&quot;)">' +
      '<div class="cm-hotzone" id="cm-hotzone" title="点击打开工作台"></div></div>' + watermark();
    bindStealth(root);
    addListener(root.querySelector('#cm-hotzone'), 'click', function () { M.openPanel(); });
    return function () {};
  }

  M.masks = {
    custom: { id: 'custom', name: '自定义截图', icon: '🖼', title: '业务系统', desc: '上传一张工作界面截图作为伪装壳，右下角热区点击召唤', render: renderCustom },
    mail: { id: 'mail', name: 'Outlook 邮件客户端', icon: '📧', title: '收件箱 — Outlook', desc: '商务款 · 邮件列表/文件夹可切换、正文与新建邮件可编辑', render: renderMail },
    excel: { id: 'excel', name: 'Excel 经营报表', icon: '📗', title: '2026年度经营数据分析表.xlsx', desc: '大众款 · 单元格可选中、公式栏可编辑，输入 MOYU 回车打开工作台', render: renderExcel },
    code: { id: 'code', name: 'VS Code 代码编辑器', icon: '💻', title: 'report-portal — Visual Studio Code', desc: '程序员款 · 文件树可切换、代码可编辑、终端实时滚动', render: renderCode },
    word: { id: 'word', name: 'Word 需求文档', icon: '📘', title: '2026Q4_业务中台需求规格说明书_v3.2.docx', desc: '产品/运营款 · 正文可编辑、左侧目录可跳转', render: renderWord },
    console: { id: 'console', name: '服务器日志控制台', icon: '⌨️', title: 'prod-app-03 — tail -f server.log', desc: '运维款 · 实时滚动日志，支持 help/status/top 等模拟命令', render: renderConsole },
    db: { id: 'db', name: '数据库查询面板', icon: '🗄️', title: 'DataGrip — prod_report / report_db', desc: '开发款 · 可编写 SQL 并查看模拟结果集', render: renderDb },
    dashboard: { id: 'dashboard', name: 'BI 经营看板', icon: '📊', title: '经营分析驾驶舱 - 数据报表平台', desc: '管理层款 · KPI 卡片、趋势图、明细表', render: renderDash }
  };

  M.mountMask = function (id) {
    destroy();
    if (id === 'custom' && !(M.store.customMask && M.store.customMask.img)) id = 'excel';
    var mask = M.masks[id] || M.masks.excel;
    var root = document.getElementById('mask-root');
    cleanups = cleanups.concat(mask.render(root) || []);
    bindStealth(root);
    M.favicon.apply(mask.id);
    currentMask = mask.id;
    scheduleIdle();
    scheduleFakeLoading();
    if (M.recordActivity) M.recordActivity('mask', mask.id);
    M.bus.emit('mask', mask.id);
  };
  M.getCurrentMask = function () { return currentMask; };
  M.destroyMask = destroy;
})(window.Moyu);
