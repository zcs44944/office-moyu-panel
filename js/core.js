/* 核心：命名空间 / 本地存储 / 状态 / 工具函数 */
(function (global) {
  'use strict';
  var NS = 'office-moyu-panel:';
  var DEFAULTS = {
    mask: 'excel',
    customTitle: '',
    customFavicon: '',
    customMask: null,     // { img: dataURL, title: string } 用户上传的自定义伪装截图
    watermark: true,
    watermarkText: '内部业务资料 · 请勿外传',
    escapeKey: 'Escape',
    backupKey: 'Ctrl+Shift+M',
    escapeLevel: 'light', // light 轻度 / deep 深度 / actor 影帝模式
    idleActivity: true,   // 纯伪装态下自动模拟「正在干活」的微动作
    quietMode: true,      // 长时间无操作后自动降频，避免机械节奏
    fakeLoading: true,    // 纯伪装态低频出现「正在加载/同步」假状态
    fakeLoadingRate: 'low', // low: 20~45s / normal: 10~20s
    tabSync: true,        // 多标签页同步伪装壳、标题与保命状态
    blurEscape: false,
    cornerEscape: true,
    sound: false,
    logSpeed: 750,
    panelWidth: 920,
    panelHeight: 630,
    panelLeft: null,      // null = 居中，拖拽后保存像素位置
    panelTop: null,
    panelMaximized: false,
    windowStyle: 'windows', // windows / mac，标题栏窗口按钮风格
    theme: 'light',       // light / dark，仅作用于工作台浮层，不影响伪装壳
    showBubble: true,     // 普通关闭后保留右下角悬浮球
    hideBubbleOnEscape: true, // 保命时隐藏悬浮球，避免暴露
    opacity: 1,
    showQuickHint: true,
    stats: {}, // { '2026-12-24': { seconds: 120 } }
    totalSeconds: 0,
    recent: [], // 最近打开的游戏/工具 id
    visibleItems: null,   // null = 按 hiddenGroups 过滤；数组 = 自定义展示白名单
    hiddenGroups: ['fun'] // 默认收起整活类工具，设置里可一键恢复
  };

  function safeGet(key, fallback) {
    try { var v = localStorage.getItem(NS + key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(NS + key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }
  function safeRemove(key) {
    try { localStorage.removeItem(NS + key); } catch (e) {}
  }
  function clearAll() {
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(NS) === 0) keys.push(k);
      }
      keys.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
  }

  var store = Object.assign({}, DEFAULTS, safeGet('config', {}));
  // URL 分享参数覆盖（优先级最高，但只覆盖允许的字段）
  try {
    var sp = new URLSearchParams(location.search);
    if (sp.has('mask')) store.mask = sp.get('mask');
    if (sp.has('title')) store.customTitle = sp.get('title').slice(0, 80);
    if (sp.has('wm')) store.watermarkText = sp.get('wm').slice(0, 60);
    if (sp.has('wmoff')) store.watermark = sp.get('wmoff') !== '1';
  } catch (e) {}

  var listeners = {};
  var bus = {
    on: function (evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); },
    emit: function (evt, data) { (listeners[evt] || []).forEach(function (fn) { try { fn(data); } catch (e) { console.error(e); } }); }
  };

  function save() { var ok = safeSet('config', store); bus.emit('config', store); return ok; }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addMoyuSeconds(sec) {
    var k = todayKey();
    store.stats[k] = (store.stats[k] || 0) + sec;
    store.totalSeconds = (store.totalSeconds || 0) + sec;
    // 每 15 秒落盘一次，避免频繁写
    if (!addMoyuSeconds._t) addMoyuSeconds._t = Date.now();
    if (Date.now() - addMoyuSeconds._t > 15000) { addMoyuSeconds._t = Date.now(); save(); }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function rand(lo, hi) { return Math.floor(Math.random() * (hi - lo + 1)) + lo; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }
  function fmtDuration(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60);
    return h > 0 ? (h + ' 小时 ' + m + ' 分钟') : (m + ' 分钟');
  }
  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { toast('已复制到剪贴板'); })
        .catch(function () { fallbackCopy(text); });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('已复制到剪贴板'); } catch (e) { toast('复制失败，请手动选择'); }
    document.body.removeChild(ta);
  }
  function download(name, text) {
    var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function toast(msg) {
    var box = document.getElementById('toast-box');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () { el.remove(); }, 2200);
  }

  // 游戏存档器：节流写入 + 卸载时强制落盘，保证 Esc 保命／刷新后能续局
  function gameSave(id) {
    var key = id + ':save';
    var pending = null, timer = null;
    function flush() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (pending !== null) { safeSet(key, pending); pending = null; }
    }
    return {
      load: function () { return safeGet(key, null); },
      save: function (data) {
        pending = data;
        if (!timer) timer = setTimeout(flush, 300);
      },
      flush: flush,
      clear: function () { if (timer) { clearTimeout(timer); timer = null; } pending = null; safeRemove(key); }
    };
  }

  // 统一的模块运行上下文（游戏与工具都拿到一致的 API）
  function makeCtx() {
    return {
      audio: null, // 由 audio.js 填充
      save: safeSet,
      load: safeGet,
      remove: safeRemove,
      gameSave: gameSave,
      esc: esc,
      toast: toast,
      copy: copy,
      download: download,
      rand: rand,
      pick: pick,
      shuffle: shuffle,
      fmtTime: fmtTime,
      escape: function () { global.Moyu.escape(); },
      close: function () { global.Moyu.closePanel(); },
      getStore: function () { return store; },
      saveStore: save
    };
  }

  function isItemVisible(tab, id) {
    var v = store.visibleItems;
    if (Array.isArray(v)) return v.indexOf(tab + ':' + id) >= 0;
    var list = tab === 'games' ? global.Moyu.games : global.Moyu.tools;
    var item = list.find(function (x) { return x.id === id; });
    return !(item && item.group && (store.hiddenGroups || []).indexOf(item.group) >= 0);
  }

  // 工具间轻量数据交接（一次性消费，不落盘）
  var handoff = {};
  function setHandoff(key, data) { handoff[key] = data; }
  function takeHandoff(key) {
    if (!(key in handoff)) return null;
    var data = handoff[key]; delete handoff[key]; return data;
  }

  global.Moyu = {
    VERSION: '1.0.0',
    handoff: { set: setHandoff, take: takeHandoff },
    isItemVisible: isItemVisible,
    DEFAULTS: DEFAULTS,
    store: store,
    save: save,
    bus: bus,
    storage: { ns: NS, get: safeGet, set: safeSet, remove: safeRemove, clearAll: clearAll },
    masks: {},
    games: [],
    tools: [],
    ctx: makeCtx(),
    util: {
      esc: esc, clamp: clamp, rand: rand, pick: pick, shuffle: shuffle,
      fmtTime: fmtTime, fmtDuration: fmtDuration, copy: copy, download: download,
      toast: toast, todayKey: todayKey, addMoyuSeconds: addMoyuSeconds
    }
  };
})(window);
