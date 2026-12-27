/* 开发者工具：JSON、时间戳、Base64、正则、Cron、进制、密码生成 */
(function (M) {
  'use strict';
  var esc = M.util.esc;

  /* ============ JSON 格式化 ============ */
  M.registerTool({
    id: 'json', name: 'JSON 工具', icon: '{}', desc: '格式化、压缩、校验与转义',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '{} JSON 格式化与校验', '本地解析，不发送任何数据；支持格式化、压缩、JS 字符串转义与反转义');
      w.innerHTML +=
        '<div class="m-card"><textarea class="m-textarea" id="js-in" rows="10" style="width:100%;font-family:var(--mono-font)" placeholder=\'{"name":"moyu","enabled":true}\'></textarea>' +
          '<div class="m-row" style="margin-top:10px"><button class="m-btn primary sm" id="js-fmt">格式化</button><button class="m-btn sm" id="js-min">压缩</button>' +
          '<button class="m-btn sm" id="js-esc">转义为字符串</button><button class="m-btn sm" id="js-unesc">反转义</button>' +
          '<button class="m-btn sm" id="js-copy">复制结果</button><span class="m-hint" id="js-status" style="margin-left:auto"></span></div>' +
          '<textarea class="m-textarea" id="js-out" rows="10" style="width:100%;margin-top:10px;font-family:var(--mono-font)" placeholder="结果"></textarea></div>';
      function setOut(s, ok) {
        w.querySelector('#js-out').value = s;
        w.querySelector('#js-status').textContent = ok === undefined ? '' : (ok ? '✅ 合法 JSON' : '❌ 解析失败');
        w.querySelector('#js-status').style.color = ok === false ? '#dc2626' : '#16a34a';
      }
      w.querySelector('#js-fmt').addEventListener('click', function () {
        try { setOut(JSON.stringify(JSON.parse(w.querySelector('#js-in').value), null, 2), true); ctx.audio.click(); }
        catch (e) { setOut('解析失败：' + e.message, false); ctx.audio.fail(); }
      });
      w.querySelector('#js-min').addEventListener('click', function () {
        try { setOut(JSON.stringify(JSON.parse(w.querySelector('#js-in').value)), true); }
        catch (e) { setOut('解析失败：' + e.message, false); }
      });
      w.querySelector('#js-esc').addEventListener('click', function () { setOut(JSON.stringify(w.querySelector('#js-in').value)); });
      w.querySelector('#js-unesc').addEventListener('click', function () {
        try { setOut(JSON.parse(w.querySelector('#js-in').value)); } catch (e) { setOut('不是合法的 JSON 字符串：' + e.message, false); }
      });
      w.querySelector('#js-copy').addEventListener('click', function () { ctx.copy(w.querySelector('#js-out').value); });
      var incoming = M.handoff.take('json');
      if (incoming) {
        var formatted = JSON.stringify(incoming, null, 2);
        w.querySelector('#js-in').value = formatted;
        setOut(formatted, true);
      }
      return function () {};
    }
  });

  /* ============ 时间戳转换 ============ */
  M.registerTool({
    id: 'timestamp', name: '时间戳转换', icon: '🕒', desc: '秒/毫秒互转、多时区格式化',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🕒 时间戳转换', '自动识别秒 / 毫秒时间戳，支持当前时间、ISO 8601 与 UTC');
      w.innerHTML +=
        '<div class="m-card"><div class="m-row"><input class="m-input" id="ts-in" style="flex:1;font-family:var(--mono-font)" placeholder="输入 10 位秒或 13 位毫秒时间戳" />' +
          '<button class="m-btn primary sm" id="ts-now">当前时间</button><button class="m-btn sm" id="ts-parse">转换</button></div>' +
          '<div id="ts-res" style="margin-top:14px"></div></div>';
      function convert(v) {
        var n = Number(v);
        if (!v || isNaN(n)) { w.querySelector('#ts-res').innerHTML = '<p class="m-hint">请输入有效时间戳</p>'; return; }
        var ms = String(v).length <= 10 ? n * 1000 : n;
        var d = new Date(ms);
        if (isNaN(d.getTime())) { w.querySelector('#ts-res').innerHTML = '<p class="m-hint" style="color:#dc2626">时间超出有效范围</p>'; return; }
        function pad(x) { return String(x).padStart(2, '0'); }
        var local = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
        var utc = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + ' UTC';
        function kv(k, val) { return '<div class="tool-kv"><span>' + k + '</span><b>' + esc(val) + '</b></div>'; }
        w.querySelector('#ts-res').innerHTML =
          kv('本地时间', local) + kv('UTC 时间', utc) + kv('ISO 8601', d.toISOString()) +
          kv('秒时间戳', Math.floor(ms / 1000)) + kv('毫秒时间戳', ms) +
          kv('相对现在', Math.round((Date.now() - ms) / 1000) + ' 秒前');
      }
      w.querySelector('#ts-now').addEventListener('click', function () {
        var v = String(Date.now()); w.querySelector('#ts-in').value = v; convert(v);
      });
      w.querySelector('#ts-parse').addEventListener('click', function () { convert(w.querySelector('#ts-in').value.trim()); });
      w.querySelector('#ts-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') convert(this.value.trim()); });
      var now = String(Date.now()); w.querySelector('#ts-in').value = now; convert(now);
      return function () {};
    }
  });

  /* ============ Base64 / URL 编解码 ============ */
  M.registerTool({
    id: 'base64', name: 'Base64 / URL 编解码', icon: '🔐', desc: '支持中文 UTF-8 安全编解码',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🔐 Base64 / URL 编解码', 'UTF-8 安全，支持含中文的文本编解码');
      w.innerHTML +=
        '<div class="m-card"><textarea class="m-textarea" id="b64-in" rows="6" style="width:100%;font-family:var(--mono-font)" placeholder="输入待转换文本"></textarea>' +
          '<div class="m-row" style="margin-top:10px"><button class="m-btn primary sm" id="b64-enc">Base64 编码</button><button class="m-btn sm" id="b64-dec">Base64 解码</button>' +
          '<button class="m-btn sm" id="b64-uenc">URL 编码</button><button class="m-btn sm" id="b64-udec">URL 解码</button>' +
          '<button class="m-btn sm" id="b64-copy">复制结果</button></div>' +
          '<textarea class="m-textarea" id="b64-out" rows="6" style="width:100%;margin-top:10px;font-family:var(--mono-font)"></textarea></div>';
      function enc(s) { return btoa(String.fromCharCode.apply(null, new TextEncoder().encode(s))); }
      function dec(s) { return new TextDecoder().decode(Uint8Array.from(atob(s.trim()), function (c) { return c.charCodeAt(0); })); }
      function run(fn) {
        try { w.querySelector('#b64-out').value = fn(w.querySelector('#b64-in').value); ctx.audio.click(); }
        catch (e) { ctx.toast('转换失败：内容格式不正确'); }
      }
      w.querySelector('#b64-enc').addEventListener('click', function () { run(enc); });
      w.querySelector('#b64-dec').addEventListener('click', function () { run(dec); });
      w.querySelector('#b64-uenc').addEventListener('click', function () { run(encodeURIComponent); });
      w.querySelector('#b64-udec').addEventListener('click', function () { run(decodeURIComponent); });
      w.querySelector('#b64-copy').addEventListener('click', function () { ctx.copy(w.querySelector('#b64-out').value); });
      return function () {};
    }
  });

  /* ============ 正则测试 ============ */
  M.registerTool({
    id: 'regex', name: '正则测试器', icon: '.*', desc: '实时高亮匹配与捕获组',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '.* 正则表达式测试', '实时查看匹配数量、高亮结果和捕获分组');
      w.innerHTML +=
        '<div class="m-card"><div class="m-row"><span style="font-family:var(--mono-font)">/</span>' +
          '<input class="m-input" id="rx-pat" style="flex:1;font-family:var(--mono-font)" value="(\\d{4})-(\\d{2})-(\\d{2})" />' +
          '<span style="font-family:var(--mono-font)">/</span><input class="m-input" id="rx-flag" value="g" style="width:56px;font-family:var(--mono-font)" />' +
          '<span class="m-hint" id="rx-count"></span></div>' +
          '<textarea class="m-textarea" id="rx-text" rows="6" style="width:100%;margin-top:10px;font-family:var(--mono-font)">订单日期 2026-12-24，结算日期 2026-11-08，编号 SO20261224001</textarea>' +
          '<div class="tool-output" id="rx-hl" style="margin-top:10px"></div>' +
          '<div id="rx-groups" style="margin-top:10px"></div></div>';
      function test() {
        var pat = w.querySelector('#rx-pat').value, flag = w.querySelector('#rx-flag').value;
        var text = w.querySelector('#rx-text').value;
        try {
          var re = new RegExp(pat, flag);
          var matches = [], m, guard = 0;
          while ((m = re.exec(text)) !== null && guard++ < 500) {
            matches.push({ text: m[0], index: m.index, groups: m.slice(1) });
            if (!re.global) break;
            if (m[0] === '') re.lastIndex++;
          }
          w.querySelector('#rx-count').textContent = matches.length + ' 处匹配';
          w.querySelector('#rx-count').style.color = '#16a34a';
          var html = '', pos = 0;
          matches.forEach(function (x) {
            html += esc(text.slice(pos, x.index)) + '<mark style="background:#fde68a;border-radius:2px">' + esc(x.text) + '</mark>';
            pos = x.index + x.text.length;
          });
          w.querySelector('#rx-hl').innerHTML = html + esc(text.slice(pos));
          w.querySelector('#rx-groups').innerHTML = matches.slice(0, 10).map(function (x, i) {
            return '<div class="tool-kv"><span>#' + (i + 1) + ' @' + x.index + ' <b>' + esc(x.text) + '</b></span><span>' +
              (x.groups.length ? x.groups.map(function (g, k) { return '$' + (k + 1) + '=' + esc(g == null ? '' : g); }).join('  ') : '无捕获组') + '</span></div>';
          }).join('');
        } catch (e) {
          w.querySelector('#rx-count').textContent = '正则语法错误';
          w.querySelector('#rx-count').style.color = '#dc2626';
        }
      }
      ['#rx-pat', '#rx-flag', '#rx-text'].forEach(function (s) { w.querySelector(s).addEventListener('input', test); });
      test();
      return function () {};
    }
  });

  /* ============ Cron 表达式预览 ============ */
  M.registerTool({
    id: 'cron', name: 'Cron 表达式预览', icon: '⏰', desc: '5 段中文解释 + 未来执行时间',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '⏰ Cron 表达式预览', '标准 5 段格式：分 时 日 月 周；支持 *、,、-、/ 与中文说明');
      w.innerHTML +=
        '<div class="m-card"><div class="m-row"><input class="m-input" id="cr-in" style="flex:1;font-family:var(--mono-font)" value="*/15 9-18 * * 1-5" />' +
          '<button class="m-btn primary sm" id="cr-run">解析</button></div>' +
          '<div class="m-row" style="margin-top:8px">' +
            ['0 9 * * 1-5 工作日早9点', '*/5 * * * * 每5分钟', '0 0 1 * * 每月1日零点', '30 14 * * 0 每周日14:30'].map(function (s) {
              return '<button class="m-btn sm" data-ex="' + s.split(' ').slice(0, 5).join(' ') + '">' + s.split(' ').slice(5).join(' ') + '</button>';
            }).join('') + '</div>' +
          '<div id="cr-out" style="margin-top:14px"></div></div>';
      function parseField(f, min, max, names) {
        var vals = [];
        f.split(',').forEach(function (part) {
          var step = 1, base = part, slash = part.split('/');
          if (slash.length === 2) { base = slash[0]; step = parseInt(slash[1], 10) || 1; }
          var lo, hi;
          if (base === '*') { lo = min; hi = max; }
          else if (base.indexOf('-') >= 0) { var ab = base.split('-'); lo = +ab[0]; hi = +ab[1]; }
          else { lo = hi = +base; if (slash.length === 2) hi = max; }
          for (var v = lo; v <= hi; v += step) if (v >= min && v <= max) vals.push(v);
        });
        return Array.from(new Set(vals)).sort(function (a, b) { return a - b; });
      }
      function describe(f, type) {
        if (f === '*') return '每' + type;
        if (f.indexOf('/') >= 0 && f.split('/')[0] === '*') return '每 ' + f.split('/')[1] + ' ' + type;
        return type + ' ' + f;
      }
      function analyze() {
        var expr = w.querySelector('#cr-in').value.trim().split(/\s+/);
        if (expr.length !== 5) { w.querySelector('#cr-out').innerHTML = '<p class="m-hint" style="color:#dc2626">请输入 5 段表达式（分 时 日 月 周）</p>'; return; }
        var mi = parseField(expr[0], 0, 59), ho = parseField(expr[1], 0, 23), da = parseField(expr[2], 1, 31),
            mo = parseField(expr[3], 1, 12), we = parseField(expr[4], 0, 7);
        var desc = [describe(expr[4], '周'), describe(expr[3], '月'), describe(expr[2], '日'), describe(expr[1], '小时'), describe(expr[0], '分钟')].join(' · ');
        // 未来 5 次执行：最多向前推进 370 天，逐分钟检验
        var runs = [], cur = new Date(); cur.setSeconds(0, 0); cur.setMinutes(cur.getMinutes() + 1);
        var limit = Date.now() + 370 * 86400 * 1000;
        while (runs.length < 5 && cur.getTime() < limit) {
          var dow = cur.getDay();
          if (mo.indexOf(cur.getMonth() + 1) >= 0 && da.indexOf(cur.getDate()) >= 0 &&
              (we.indexOf(dow) >= 0 || we.indexOf(dow === 0 ? 7 : dow) >= 0) &&
              ho.indexOf(cur.getHours()) >= 0 && mi.indexOf(cur.getMinutes()) >= 0) {
            runs.push([cur.getFullYear(), cur.getMonth() + 1, cur.getDate()].join('-') + ' ' +
              String(cur.getHours()).padStart(2, '0') + ':' + String(cur.getMinutes()).padStart(2, '0'));
          }
          cur.setMinutes(cur.getMinutes() + 1);
        }
        function pad(n) { return String(n).padStart(2, '0'); }
        w.querySelector('#cr-out').innerHTML =
          '<div class="m-card" style="background:#f8fafc"><b>中文解释</b><div style="margin-top:6px">' + esc(desc) + '</div>' +
          '<div class="m-hint" style="margin-top:8px">分: ' + expr[0] + '　时: ' + expr[1] + '　日: ' + expr[2] + '　月: ' + expr[3] + '　周: ' + expr[4] + '（0/7=周日）</div></div>' +
          '<div class="m-card" style="margin-top:10px"><b>未来 5 次执行时间（本地时区）</b>' +
          (runs.length ? runs.map(function (r, i) { return '<div class="tool-kv"><span>' + (i + 1) + '.</span><b>' + r + '</b></div>'; }).join('') : '<p class="m-hint">未来一年内无匹配时间</p>') + '</div>';
      }
      w.querySelector('#cr-run').addEventListener('click', analyze);
      w.querySelector('#cr-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') analyze(); });
      w.querySelectorAll('[data-ex]').forEach(function (b) {
        b.addEventListener('click', function () { w.querySelector('#cr-in').value = b.dataset.ex; analyze(); });
      });
      analyze();
      return function () {};
    }
  });

  /* ============ 进制转换 ============ */
  M.registerTool({
    id: 'radix', name: '进制转换', icon: '0x', desc: '二进制 / 八进制 / 十进制 / 十六进制',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '0x 进制转换', '输入任意一种进制，实时得到其余三种结果');
      w.innerHTML +=
        '<div class="m-card"><div class="m-row"><span class="m-label">输入进制</span>' +
          '<select class="m-select" id="rd-from"><option value="10">十进制</option><option value="2">二进制</option><option value="8">八进制</option><option value="16">十六进制</option></select>' +
          '<input class="m-input" id="rd-val" value="2026" style="flex:1;font-family:var(--mono-font)" /></div>' +
          '<div id="rd-out" style="margin-top:14px"></div></div>';
      function convert() {
        var from = +w.querySelector('#rd-from').value, v = w.querySelector('#rd-val').value.trim();
        var n = parseInt(v, from);
        if (v === '' || isNaN(n)) { w.querySelector('#rd-out').innerHTML = '<p class="m-hint" style="color:#dc2626">输入不是合法的 ' + from + ' 进制数</p>'; return; }
        var items = [['二进制', n.toString(2)], ['八进制', n.toString(8)], ['十进制', String(n)], ['十六进制', n.toString(16).toUpperCase()]];
        var ch = '—';
        try { if (n >= 0 && n <= 0x10FFFF) ch = String.fromCodePoint(n); } catch (e) {}
        w.querySelector('#rd-out').innerHTML = items.map(function (x) {
          return '<div class="tool-kv"><span>' + x[0] + '</span><b data-copy="' + x[1] + '" style="cursor:pointer" title="点击复制">' + x[1] + '</b></div>';
        }).join('') + '<div class="tool-kv"><span>ASCII / Unicode 字符</span><b>' + esc(ch) + '</b></div>';
        w.querySelectorAll('[data-copy]').forEach(function (b) {
          b.addEventListener('click', function () { ctx.copy(b.dataset.copy); });
        });
      }
      w.querySelector('#rd-from').addEventListener('change', convert);
      w.querySelector('#rd-val').addEventListener('input', convert);
      convert();
      return function () {};
    }
  });

  /* ============ 密码生成器 ============ */
  M.registerTool({
    id: 'password', name: '密码生成器', icon: '🔑', desc: '自定义强度与字符组，批量生成',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🔑 随机密码生成器', '使用 crypto.getRandomValues 生成，本地运算，不上传');
      w.innerHTML +=
        '<div class="m-card"><div class="m-row">' +
          '<span class="m-label">长度</span><input class="m-input" id="pw-len" type="number" min="4" max="64" value="16" style="width:70px" />' +
          '<label class="m-switch"><input type="checkbox" id="pw-up" checked /><span></span></label><span class="m-label">大写</span>' +
          '<label class="m-switch"><input type="checkbox" id="pw-lo" checked /><span></span></label><span class="m-label">小写</span>' +
          '<label class="m-switch"><input type="checkbox" id="pw-num" checked /><span></span></label><span class="m-label">数字</span>' +
          '<label class="m-switch"><input type="checkbox" id="pw-sym" checked /><span></span></label><span class="m-label">符号</span>' +
          '<label class="m-switch"><input type="checkbox" id="pw-nosim" /><span></span></label><span class="m-label">排除易混字符</span>' +
          '</div><div class="m-row" style="margin-top:10px"><button class="m-btn primary" id="pw-gen">生成 5 条</button><button class="m-btn" id="pw-copy">复制全部</button></div>' +
          '<div class="tool-output" id="pw-out" style="margin-top:12px"></div></div>';
      function secureRand(max) {
        var arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        return arr[0] % max;
      }
      function gen() {
        var pool = '';
        if (w.querySelector('#pw-up').checked) pool += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (w.querySelector('#pw-lo').checked) pool += 'abcdefghijklmnopqrstuvwxyz';
        if (w.querySelector('#pw-num').checked) pool += '0123456789';
        if (w.querySelector('#pw-sym').checked) pool += '!@#$%^&*()-_=+[]{}?';
        if (!pool) { ctx.toast('至少勾选一类字符'); return; }
        if (w.querySelector('#pw-nosim').checked) pool = pool.replace(/[0O1lI|]/g, '');
        var len = M.util.clamp(+w.querySelector('#pw-len').value || 16, 4, 64);
        var out = [];
        for (var i = 0; i < 5; i++) {
          var s = '';
          for (var j = 0; j < len; j++) s += pool[secureRand(pool.length)];
          out.push(s);
        }
        w.querySelector('#pw-out').textContent = out.join('\n');
        ctx.audio.pop();
      }
      w.querySelector('#pw-gen').addEventListener('click', gen);
      w.querySelector('#pw-copy').addEventListener('click', function () { ctx.copy(w.querySelector('#pw-out').textContent); });
      gen();
      return function () {};
    }
  });
})(window.Moyu);
