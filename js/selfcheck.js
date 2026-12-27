/* 自检模式：打开 index.html?selfcheck=1 时遍历全部伪装壳与模块，输出检查结果 */
(function (M) {
  'use strict';
  if (!/selfcheck=1/.test(location.search)) return;

  window.addEventListener('load', function () {
    var ns = M.storage.ns, snap = {}, prevMask = M.getCurrentMask && M.getCurrentMask();
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(ns) === 0) snap[k] = localStorage.getItem(k);
      }
    } catch (e) {}

    var results = [], errs = [];
    function check(name, ok, detail) {
      results.push({ name: name, ok: !!ok, detail: detail || '' });
      if (!ok) errs.push(name + (detail ? '（' + detail + '）' : ''));
    }

    check('核心对象 Moyu', !!M && !!M.store && !!M.handoff);
    check('快捷键 / 命令面板 / 保命', !!(M.hotkey && M.openCommand && M.escape));

    var maskIds = Object.keys(M.masks || {});
    maskIds.forEach(function (id) {
      try {
        M.mountMask(id);
        var html = document.getElementById('mask-root').innerHTML;
        check('伪装壳 ' + id, html.length > 400, '渲染 ' + html.length + ' 字符');
      } catch (e) { check('伪装壳 ' + id, false, e.message); }
    });

    var mods = (M.games || []).map(function (g) { return ['games', g.id, g.name]; })
      .concat((M.tools || []).map(function (t) { return ['tools', t.id, t.name]; }));
    mods.forEach(function (m) {
      try {
        M.openPanel(m[0], m[1]);
        var txt = document.getElementById('mp-stage').innerText || '';
        check((m[0] === 'games' ? '游戏 ' : '工具 ') + m[2], txt.indexOf('模块加载失败') < 0 && txt.length > 20,
          txt.indexOf('模块加载失败') >= 0 ? '模块加载失败' : '');
      } catch (e) { check((m[0] === 'games' ? '游戏 ' : '工具 ') + m[2], false, e.message); }
    });

    try { M.openPanel('help'); check('使用帮助页', document.getElementById('mp-stage').innerText.indexOf('三步上手') >= 0); }
    catch (e) { check('使用帮助页', false, e.message); }
    try { M.openPanel('settings'); check('偏好设置页', !!document.getElementById('set-export-scope')); }
    catch (e) { check('偏好设置页', false, e.message); }

    try { M.escape(); } catch (e) {}
    try { M.mountMask(prevMask || 'excel'); } catch (e) {}
    try {
      Object.keys(snap).forEach(function (k) { localStorage.setItem(k, snap[k]); });
      for (var j = 0; j < localStorage.length; j++) {
        var key = localStorage.key(j);
        if (key && key.indexOf(ns) === 0 && !(key in snap)) localStorage.removeItem(key);
      }
    } catch (e) {}

    var pass = results.filter(function (r) { return r.ok; }).length;
    var overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.92);color:#f8fafc;display:flex;align-items:center;justify-content:center;font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;padding:24px';
    var box = document.createElement('div');
    box.style.cssText = 'background:#fff;color:#0f172a;border-radius:10px;width:min(760px,96vw);max-height:86vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.4)';
    var header = document.createElement('div');
    header.style.cssText = 'padding:16px 20px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;gap:12px';
    header.innerHTML = '<b style="font-size:16px">' + (errs.length ? '❌ 自检未通过' : '✅ 自检全部通过') + '</b>' +
      '<span style="color:#64748b;font-size:12.5px">' + pass + ' / ' + results.length + ' 项 · ' +
      maskIds.length + ' 套伪装壳 · ' + M.games.length + ' 款游戏 · ' + M.tools.length + ' 个工具</span>' +
      '<button style="margin-left:auto;border:none;background:#2563eb;color:#fff;padding:6px 14px;border-radius:6px;cursor:pointer;font-size:12.5px" id="sc-close">关闭</button>';
    var body = document.createElement('div');
    body.style.cssText = 'padding:12px 20px 20px;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px 14px;font-size:12.5px';
    results.forEach(function (r) {
      var row = document.createElement('div');
      row.textContent = (r.ok ? '✅ ' : '❌ ') + r.name + (r.detail ? ' · ' + r.detail : '');
      row.style.color = r.ok ? '#166534' : '#b91c1c';
      body.appendChild(row);
    });
    if (errs.length) {
      var sum = document.createElement('div');
      sum.style.cssText = 'grid-column:1/-1;margin-top:10px;padding:10px;background:#fef2f2;border-radius:6px;color:#991b1b';
      sum.textContent = '失败项：' + errs.join('；');
      body.appendChild(sum);
    }
    box.appendChild(header); box.appendChild(body); overlay.appendChild(box);
    document.body.appendChild(overlay);
    overlay.querySelector('#sc-close').addEventListener('click', function () { overlay.remove(); });
    document.body.setAttribute('data-selfcheck', errs.length ? 'FAIL:' + errs.length : 'PASS:' + results.length);
  });
})(window.Moyu);
