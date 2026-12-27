/* 日常工具：计算器、单位换算、文本处理、待办清单、骰子与随机数 */
(function (M) {
  'use strict';
  var esc = M.util.esc;

  /* ============ 计算器 ============ */
  M.registerTool({
    id: 'calculator', name: '计算器', icon: '🧮', desc: '表达式计算、键盘输入与历史记录',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🧮 计算器', '支持四则运算、括号、百分号与幂运算（^），可直接键盘输入');
      var hist = ctx.load('calc:hist', []);
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-card"><div class="tool-output" id="ca-out" style="min-height:70px;display:flex;align-items:center;justify-content:flex-end;font-size:26px">0</div>' +
            '<input class="m-input" id="ca-expr" style="width:100%;margin-top:10px;font-family:var(--mono-font)" placeholder="输入表达式，如 (120+80)*0.85" />' +
            '<div class="m-row" style="margin-top:10px"><button class="m-btn primary" id="ca-eq">计算 =</button><button class="m-btn" id="ca-clear">清空</button><button class="m-btn" id="ca-copy">复制结果</button></div>' +
            '<div id="ca-pad" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px"></div>' +
          '</div>' +
          '<div class="m-card"><b>历史记录</b><div id="ca-hist" class="m-hint" style="margin-top:8px"></div></div>' +
        '</div>';
      var keys = ['7','8','9','/','4','5','6','*','1','2','3','-','0','.','(','+','%',')','^','⌫'];
      w.querySelector('#ca-pad').innerHTML = keys.map(function (k) { return '<button class="m-btn" data-k="' + k + '">' + k + '</button>'; }).join('');
      function calc(expr) {
        if (!/^[0-9+\-*/().%\s^]+$/.test(expr)) throw new Error('包含非法字符');
        var js = expr.replace(/\^/g, '**').replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
        var v = Function('"use strict";return (' + js + ')')();
        if (typeof v !== 'number' || !isFinite(v)) throw new Error('结果无效');
        return Math.round(v * 1e10) / 1e10;
      }
      function evaluate() {
        var expr = w.querySelector('#ca-expr').value.trim();
        if (!expr) return;
        try {
          var v = calc(expr);
          w.querySelector('#ca-out').textContent = v;
          hist.unshift(expr + ' = ' + v); hist = hist.slice(0, 30);
          ctx.save('calc:hist', hist);
          w.querySelector('#ca-hist').innerHTML = hist.map(function (h) { return '<div>' + esc(h) + '</div>'; }).join('');
          ctx.audio.click();
        } catch (e) { w.querySelector('#ca-out').textContent = '表达式错误'; ctx.audio.fail(); }
      }
      w.querySelectorAll('[data-k]').forEach(function (b) {
        b.addEventListener('click', function () {
          var inp = w.querySelector('#ca-expr');
          if (b.dataset.k === '⌫') inp.value = inp.value.slice(0, -1);
          else inp.value += b.dataset.k;
          inp.focus();
        });
      });
      w.querySelector('#ca-eq').addEventListener('click', evaluate);
      w.querySelector('#ca-expr').addEventListener('keydown', function (e) { if (e.key === 'Enter') evaluate(); });
      w.querySelector('#ca-clear').addEventListener('click', function () {
        w.querySelector('#ca-expr').value = ''; w.querySelector('#ca-out').textContent = '0';
      });
      w.querySelector('#ca-copy').addEventListener('click', function () { ctx.copy(w.querySelector('#ca-out').textContent); });
      w.querySelector('#ca-hist').innerHTML = hist.map(function (h) { return '<div>' + esc(h) + '</div>'; }).join('');
      return function () {};
    }
  });

  /* ============ 单位换算 ============ */
  M.registerTool({
    id: 'converter', name: '单位换算', icon: '📏', desc: '长度/重量/温度/面积/体积/存储/时间/速度',
    mount: function (parent, ctx) {
      var GROUPS = {
        '长度': { m: 1, km: 1000, cm: 0.01, mm: 0.001, '英寸': 0.0254, '英尺': 0.3048, '英里': 1609.344, '市里': 500 },
        '重量': { kg: 1, g: 0.001, t: 1000, '斤': 0.5, '两': 0.05, lb: 0.453592, oz: 0.0283495 },
        '面积': { '㎡': 1, '公顷': 10000, '平方公里': 1000000, '亩': 666.6667, '平方英尺': 0.092903 },
        '体积': { L: 1, mL: 0.001, '立方米': 1000, '加仑(美)': 3.78541, '杯': 0.236588 },
        '数据存储': { B: 1, KB: 1024, MB: 1048576, GB: 1073741824, TB: 1099511627776 },
        '时间': { s: 1, min: 60, h: 3600, d: 86400, 周: 604800 },
        '速度': { 'm/s': 1, 'km/h': 1 / 3.6, 'mph': 0.44704, '节': 0.514444 }
      };
      var w = M.toolWrap(parent, '📏 单位换算', '常用公制 / 英制 / 市制单位即时换算，支持温度单独计算');
      w.innerHTML +=
        '<div class="m-card"><div class="m-row">' +
          '<select class="m-select" id="cv-group">' + Object.keys(GROUPS).concat('温度').map(function (g) { return '<option>' + g + '</option>'; }).join('') + '</select>' +
          '<input class="m-input" id="cv-val" type="number" value="1" style="width:130px" />' +
          '<select class="m-select" id="cv-from"></select>' +
          '<button class="m-btn sm" id="cv-swap">⇄ 交换</button>' +
          '<select class="m-select" id="cv-to"></select>' +
          '</div><div class="m-stat" id="cv-res" style="margin-top:16px">—</div>' +
          '<div class="m-hint" id="cv-extra" style="margin-top:8px"></div></div>';
      function fillUnits() {
        var g = w.querySelector('#cv-group').value;
        var units = g === '温度' ? ['°C', '°F', 'K'] : Object.keys(GROUPS[g]);
        w.querySelector('#cv-from').innerHTML = units.map(function (u) { return '<option>' + u + '</option>'; }).join('');
        w.querySelector('#cv-to').innerHTML = units.map(function (u) { return '<option>' + u + '</option>'; }).join('');
        if (units.length > 1) w.querySelector('#cv-to').selectedIndex = 1;
        convert();
      }
      function convert() {
        var g = w.querySelector('#cv-group').value, v = parseFloat(w.querySelector('#cv-val').value);
        var f = w.querySelector('#cv-from').value, t = w.querySelector('#cv-to').value;
        if (isNaN(v)) { w.querySelector('#cv-res').textContent = '—'; return; }
        var out;
        if (g === '温度') {
          var c = f === '°C' ? v : f === '°F' ? (v - 32) * 5 / 9 : v - 273.15;
          out = t === '°C' ? c : t === '°F' ? c * 9 / 5 + 32 : c + 273.15;
        } else out = v * GROUPS[g][f] / GROUPS[g][t];
        var s = Math.abs(out) < 0.0001 && out !== 0 ? out.toExponential(4) : String(Math.round(out * 1e8) / 1e8);
        w.querySelector('#cv-res').textContent = s + ' ' + t;
        w.querySelector('#cv-extra').textContent = v + ' ' + f + ' = ' + s + ' ' + t;
      }
      w.querySelector('#cv-group').addEventListener('change', fillUnits);
      ['#cv-val', '#cv-from', '#cv-to'].forEach(function (sel) {
        w.querySelector(sel).addEventListener('input', convert);
        w.querySelector(sel).addEventListener('change', convert);
      });
      w.querySelector('#cv-swap').addEventListener('click', function () {
        var a = w.querySelector('#cv-from'), b = w.querySelector('#cv-to'), tmp = a.value;
        a.value = b.value; b.value = tmp; convert();
      });
      fillUnits();
      return function () {};
    }
  });

  /* ============ 文本处理 ============ */
  M.registerTool({
    id: 'text-tools', name: '文本处理', icon: '📝', desc: '字数统计、去重、排序、去空行、加行号、词频',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '📝 文本处理小工具', '粘贴文本后即可统计或一键处理，结果不上传、不保存');
      w.innerHTML +=
        '<div class="m-card">' +
          '<textarea class="m-textarea" id="tx-in" rows="9" style="width:100%" placeholder="在这里粘贴文本..."></textarea>' +
          '<div class="m-row" style="margin-top:10px">' +
            ['去重行','排序','逆序','删除空行','去首尾空格','加行号','转大写','转小写','中文逗号转英文','统计词频'].map(function (op) {
              return '<button class="m-btn sm" data-op="' + op + '">' + op + '</button>';
            }).join('') +
          '</div>' +
          '<div class="m-row" style="margin-top:10px"><button class="m-btn sm" id="tx-copy">复制结果</button><button class="m-btn sm" id="tx-clear">清空</button>' +
          '<span class="m-hint" id="tx-stat" style="margin-left:auto"></span></div>' +
          '<textarea class="m-textarea" id="tx-out" rows="9" style="width:100%;margin-top:10px" placeholder="处理结果"></textarea>' +
        '</div>';
      function stat() {
        var s = w.querySelector('#tx-in').value;
        var lines = s.split('\n');
        w.querySelector('#tx-stat').textContent = '字符 ' + s.length + ' · 中文字 ' + (s.match(/[\u4e00-\u9fa5]/g) || []).length +
          ' · 行数 ' + lines.length + ' · 非空行 ' + lines.filter(function (l) { return l.trim(); }).length;
      }
      w.querySelector('#tx-in').addEventListener('input', stat);
      w.querySelectorAll('[data-op]').forEach(function (b) {
        b.addEventListener('click', function () {
          var s = w.querySelector('#tx-in').value, lines = s.split('\n'), out = s, op = b.dataset.op;
          if (op === '去重行') out = Array.from(new Set(lines)).join('\n');
          else if (op === '排序') out = lines.slice().sort(function (a, b2) { return a.localeCompare(b2, 'zh-CN'); }).join('\n');
          else if (op === '逆序') out = lines.slice().reverse().join('\n');
          else if (op === '删除空行') out = lines.filter(function (l) { return l.trim(); }).join('\n');
          else if (op === '去首尾空格') out = lines.map(function (l) { return l.trim(); }).join('\n');
          else if (op === '加行号') out = lines.map(function (l, i) { return (i + 1) + '. ' + l; }).join('\n');
          else if (op === '转大写') out = s.toUpperCase();
          else if (op === '转小写') out = s.toLowerCase();
          else if (op === '中文逗号转英文') out = s.replace(/，/g, ',').replace(/。/g, '.').replace(/：/g, ':');
          else if (op === '统计词频') {
            var words = s.match(/[A-Za-z0-9_]+|[\u4e00-\u9fa5]/g) || [], count = {};
            words.forEach(function (x) { count[x] = (count[x] || 0) + 1; });
            out = Object.keys(count).sort(function (a, b2) { return count[b2] - count[a]; })
              .slice(0, 60).map(function (k) { return k + '\t' + count[k]; }).join('\n');
          }
          w.querySelector('#tx-out').value = out; ctx.audio.click();
        });
      });
      w.querySelector('#tx-copy').addEventListener('click', function () { ctx.copy(w.querySelector('#tx-out').value); });
      w.querySelector('#tx-clear').addEventListener('click', function () {
        w.querySelector('#tx-in').value = ''; w.querySelector('#tx-out').value = ''; stat();
      });
      var incoming = M.handoff.take('text');
      if (incoming) w.querySelector('#tx-in').value = incoming;
      stat();
      return function () {};
    }
  });

  /* ============ 待办清单 ============ */
  M.registerTool({
    id: 'todo', name: '待办清单', icon: '✅', desc: '本地保存、优先级、进度统计',
    mount: function (parent, ctx) {
      var items = ctx.load('todo:items', []);
      var w = M.toolWrap(parent, '✅ 待办清单', '本地保存，关掉页面也不会丢；适合临时记事儿');
      w.innerHTML +=
        '<div class="m-card"><div class="m-row">' +
          '<input class="m-input" id="td-text" style="flex:1" placeholder="要做什么？回车添加" />' +
          '<select class="m-select" id="td-pri"><option value="1">普通</option><option value="2">重要</option><option value="3">紧急</option></select>' +
          '<button class="m-btn primary" id="td-add">添加</button></div>' +
          '<div class="m-row" style="margin-top:10px"><span class="m-hint" id="td-sum"></span>' +
          '<button class="m-btn sm" id="td-clear" style="margin-left:auto">清除已完成</button></div>' +
          '<div id="td-list" style="margin-top:12px"></div></div>';
      var PRI = { 1: '<span class="m-tag">普通</span>', 2: '<span class="m-tag" style="color:#b45309;background:#fef3c7">重要</span>', 3: '<span class="m-tag" style="color:#dc2626;background:#fee2e2">紧急</span>' };
      function render() {
        var done = items.filter(function (x) { return x.done; }).length;
        w.querySelector('#td-sum').textContent = '共 ' + items.length + ' 项，已完成 ' + done + ' 项 (' + (items.length ? Math.round(done / items.length * 100) : 0) + '%)';
        w.querySelector('#td-list').innerHTML = items.length ? items.map(function (it, i) {
          return '<div class="tool-kv"><div class="m-row" style="flex:1">' +
            '<input type="checkbox" data-toggle="' + i + '"' + (it.done ? ' checked' : '') + ' />' +
            '<span style="' + (it.done ? 'text-decoration:line-through;color:#94a3b8' : '') + '">' + esc(it.text) + '</span>' + PRI[it.pri] + '</div>' +
            '<button class="m-btn sm danger" data-del="' + i + '">删除</button></div>';
        }).join('') : '<p class="m-hint">还没有待办，添加一条吧</p>';
        w.querySelectorAll('[data-toggle]').forEach(function (el) {
          el.addEventListener('change', function () { items[+el.dataset.toggle].done = el.checked; ctx.save('todo:items', items); render(); });
        });
        w.querySelectorAll('[data-del]').forEach(function (el) {
          el.addEventListener('click', function () { items.splice(+el.dataset.del, 1); ctx.save('todo:items', items); render(); });
        });
      }
      function add() {
        var inp = w.querySelector('#td-text'), v = inp.value.trim();
        if (!v) return;
        items.unshift({ text: v, pri: +w.querySelector('#td-pri').value, done: false });
        inp.value = ''; ctx.save('todo:items', items); ctx.audio.pop(); render();
      }
      w.querySelector('#td-add').addEventListener('click', add);
      w.querySelector('#td-text').addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
      w.querySelector('#td-clear').addEventListener('click', function () {
        items = items.filter(function (x) { return !x.done; }); ctx.save('todo:items', items); render();
      });
      render();
      return function () {};
    }
  });

  /* ============ 骰子与随机数 ============ */
  M.registerTool({
    id: 'dice', name: '骰子与随机数', icon: '🎯', desc: '多面骰、随机整数/小数、随机抽样',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🎯 骰子与随机数', '掷骰子、生成随机区间或抽样，全部使用浏览器本地随机');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-card"><b>🎲 掷骰子</b>' +
            '<div class="m-row" style="margin-top:10px"><span class="m-label">个数</span><input class="m-input" id="dc-num" type="number" min="1" max="10" value="2" style="width:64px" />' +
            '<span class="m-label">面数</span><select class="m-select" id="dc-sides"><option>4</option><option selected>6</option><option>8</option><option>10</option><option>12</option><option>20</option><option>100</option></select>' +
            '<button class="m-btn primary" id="dc-roll">掷一下</button></div>' +
            '<div id="dc-faces" style="font-size:34px;margin:18px 0;min-height:48px">⚀ ⚁</div>' +
            '<div class="m-hint" id="dc-sum"></div>' +
          '</div>' +
          '<div class="m-card"><b>🔢 随机数生成</b>' +
            '<div class="m-row" style="margin-top:10px"><span class="m-label">从</span><input class="m-input" id="dc-min" type="number" value="1" style="width:90px" />' +
            '<span class="m-label">到</span><input class="m-input" id="dc-max" type="number" value="100" style="width:90px" />' +
            '<span class="m-label">生成</span><input class="m-input" id="dc-cnt" type="number" min="1" max="100" value="1" style="width:64px" /> 个</div>' +
            '<div class="m-row" style="margin-top:10px"><button class="m-btn" id="dc-int">随机整数</button><button class="m-btn" id="dc-dec">随机小数</button><button class="m-btn" id="dc-copy">复制结果</button></div>' +
            '<div class="tool-output" id="dc-out" style="margin-top:10px">—</div>' +
          '</div>' +
        '</div>';
      var DICE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
      function roll() {
        var n = M.util.clamp(+w.querySelector('#dc-num').value || 1, 1, 10), s = +w.querySelector('#dc-sides').value;
        var vals = [], faces = [];
        for (var i = 0; i < n; i++) {
          var v = ctx.rand(1, s); vals.push(v);
          faces.push(s === 6 ? DICE[v] : '<span style="display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border:1px solid #cbd5e1;border-radius:7px;background:#fff;font-size:18px;font-weight:700">' + v + '</span>');
        }
        w.querySelector('#dc-faces').innerHTML = faces.join(' ');
        w.querySelector('#dc-sum').textContent = vals.join(' + ') + (n > 1 ? ' = ' + vals.reduce(function (a, b) { return a + b; }, 0) : '');
        ctx.audio.pop();
      }
      function gen(decimal) {
        var a = parseFloat(w.querySelector('#dc-min').value), b = parseFloat(w.querySelector('#dc-max').value);
        if (isNaN(a) || isNaN(b)) { ctx.toast('请输入有效范围'); return; }
        if (a > b) { var t = a; a = b; b = t; }
        var cnt = M.util.clamp(+w.querySelector('#dc-cnt').value || 1, 1, 100), out = [];
        for (var i = 0; i < cnt; i++) out.push(decimal ? (a + Math.random() * (b - a)).toFixed(4) : ctx.rand(Math.ceil(a), Math.floor(b)));
        w.querySelector('#dc-out').textContent = out.join('\n');
      }
      w.querySelector('#dc-roll').addEventListener('click', roll);
      w.querySelector('#dc-int').addEventListener('click', function () { gen(false); });
      w.querySelector('#dc-dec').addEventListener('click', function () { gen(true); });
      w.querySelector('#dc-copy').addEventListener('click', function () { ctx.copy(w.querySelector('#dc-out').textContent); });
      roll();
      return function () {};
    }
  });
})(window.Moyu);
