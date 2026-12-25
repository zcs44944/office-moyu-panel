/* 轻量工具补充：Base64 图片编解码、Markdown 速记预览、随机测试数据 */
(function (M) {
  'use strict';
  var esc = M.util.esc;

  /* ===== 1. Base64 图片编解码 ===== */
  M.registerTool({
    id: 'img-base64', name: 'Base64 图片', icon: '🆎', desc: '图片转 Data URL / Base64 字符串还原图片',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🆎 Base64 图片编解码', '图片 ↔ Base64 互转，纯本地处理，常用于接口联调、内嵌图标、Mock 数据。');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-col">' +
            '<div class="m-card"><b>图片 → Base64</b>' +
              '<div class="m-row" style="margin-top:8px"><input type="file" id="ib-file" accept="image/*" class="hidden" />' +
              '<button class="m-btn primary sm" id="ib-pick">📂 选择图片</button>' +
              '<button class="m-btn sm" id="ib-copy">📋 复制 Data URL</button></div>' +
              '<textarea class="m-textarea" id="ib-out" rows="7" style="width:100%;margin-top:10px" placeholder="转换结果（data:image/...;base64,...）"></textarea>' +
            '</div>' +
          '</div>' +
          '<div class="m-col">' +
            '<div class="m-card"><b>Base64 → 图片</b>' +
              '<textarea class="m-textarea" id="ib-in" rows="5" style="width:100%;margin-top:8px" placeholder="粘贴 Base64 或 Data URL…"></textarea>' +
              '<div class="m-row" style="margin-top:8px"><button class="m-btn primary sm" id="ib-decode">还原预览</button>' +
              '<button class="m-btn sm" id="ib-download" disabled>⬇ 下载图片</button></div>' +
              '<div id="ib-preview" style="margin-top:10px;min-height:90px;display:flex;align-items:center;justify-content:center;background:var(--surface-2);border-radius:6px"><span class="m-hint">等待输入…</span></div>' +
            '</div>' +
          '</div>' +
        '</div>';
      var lastSrc = '';
      w.querySelector('#ib-pick').addEventListener('click', function () { w.querySelector('#ib-file').click(); });
      w.querySelector('#ib-file').addEventListener('change', function (e) {
        var f = e.target.files[0]; if (!f) return;
        try {
          var fr = new FileReader();
          fr.onload = function () { w.querySelector('#ib-out').value = fr.result; ctx.toast('已转换为 Base64（' + fmtSize(fr.result.length) + '）'); };
          fr.onerror = function () { ctx.toast('文件读取失败，可能是浏览器权限限制'); };
          fr.readAsDataURL(f);
        } catch (err) { ctx.toast('文件读取受限，请改用本地服务打开'); }
      });
      w.querySelector('#ib-copy').addEventListener('click', function () {
        var v = w.querySelector('#ib-out').value.trim();
        if (!v) { ctx.toast('请先选择图片'); return; }
        ctx.copy(v);
      });
      function decode() {
        var raw = w.querySelector('#ib-in').value.trim().replace(/\s+/g, '');
        if (!raw) return;
        var src = raw.indexOf('data:image/') === 0 ? raw : 'data:image/png;base64,' + raw.replace(/^base64,/, '');
        var img = new Image();
        img.onload = function () {
          lastSrc = src;
          w.querySelector('#ib-preview').innerHTML = '<img src="' + src + '" style="max-width:100%;max-height:160px;object-fit:contain" />';
          w.querySelector('#ib-download').disabled = false;
        };
        img.onerror = function () { ctx.toast('Base64 内容不是有效图片'); };
        img.src = src;
      }
      w.querySelector('#ib-decode').addEventListener('click', decode);
      w.querySelector('#ib-download').addEventListener('click', function () {
        if (!lastSrc) return;
        var a = document.createElement('a'); a.href = lastSrc; a.download = 'decoded-' + Date.now() + '.png';
        document.body.appendChild(a); a.click(); a.remove();
      });
      return function () {};
    }
  });
  function fmtSize(n) { return n > 1024 * 1024 ? (n / 1024 / 1024).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB'; }

  /* ===== 2. Markdown 速记预览 ===== */
  M.registerTool({
    id: 'markdown', name: 'Markdown 速记', icon: '📝', desc: '轻量实时预览，本地保存草稿',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '📝 Markdown 速记', '边写边看，支持标题、粗体、列表、引用、代码块、表格与链接；草稿自动保存在本机。');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-card"><div class="m-row"><b>Markdown</b><button class="m-btn sm" id="md-clear" style="margin-left:auto">清空</button></div>' +
            '<textarea class="m-textarea" id="md-src" rows="14" style="width:100%;margin-top:8px" placeholder="# 周报要点&#10;&#10;- 完成 Q4 数据核对&#10;- **待办**：确认口径"></textarea></div>' +
          '<div class="m-card"><b>预览</b><div class="md-preview" id="md-out" style="margin-top:8px"></div></div>' +
        '</div>';
      var src = w.querySelector('#md-src'), out = w.querySelector('#md-out');
      var timer = null;
      function save() {
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () { ctx.save('markdown:draft', src.value); }, 300);
      }
      function inline(s) {
        return esc(s)
          .replace(/`([^`]+)`/g, '<code>$1</code>')
          .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
          .replace(/\*([^*]+)\*/g, '<em>$1</em>')
          .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
      }
      function render() {
        var lines = src.value.split('\n'), html = '', inCode = false, codeBuf = [];
        lines.forEach(function (line) {
          if (/^```/.test(line.trim())) {
            if (inCode) { html += '<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>'; codeBuf = []; }
            inCode = !inCode; return;
          }
          if (inCode) { codeBuf.push(line); return; }
          if (/^#{1,4}\s/.test(line)) {
            var lv = line.match(/^(#+)/)[1].length;
            html += '<h' + lv + '>' + inline(line.replace(/^#+\s/, '')) + '</h' + lv + '>';
          } else if (/^[-*]\s/.test(line)) html += '<div class="md-li">• ' + inline(line.replace(/^[-*]\s/, '')) + '</div>';
          else if (/^>\s?/.test(line)) html += '<blockquote>' + inline(line.replace(/^>\s?/, '')) + '</blockquote>';
          else if (/^---+$/.test(line.trim())) html += '<hr />';
          else if (/^\|.*\|$/.test(line) && !/^\|[\s:|-]+\|$/.test(line)) {
            html += '<div class="md-tr">' + line.replace(/^\||\|$/g, '').split('|').map(function (c) {
              return '<span>' + inline(c.trim()) + '</span>';
            }).join('') + '</div>';
          } else if (line.trim()) html += '<p>' + inline(line) + '</p>';
        });
        if (inCode) html += '<pre><code>' + esc(codeBuf.join('\n')) + '</code></pre>';
        out.innerHTML = html || '<span class="m-hint">在左侧写点什么…</span>';
      }
      src.value = ctx.load('markdown:draft', '');
      src.addEventListener('input', function () { render(); save(); });
      w.querySelector('#md-clear').addEventListener('click', function () {
        src.value = ''; ctx.save('markdown:draft', ''); render();
      });
      render();
      return function () { if (timer) { clearTimeout(timer); ctx.save('markdown:draft', src.value); } };
    }
  });
  M.addCss('markdown', `
  .md-preview{font-size:13px;line-height:1.7;color:var(--text);min-height:120px;max-height:340px;overflow:auto}
  .md-preview h1,.md-preview h2,.md-preview h3,.md-preview h4{margin:8px 0 6px;line-height:1.3}
  .md-preview h1{font-size:20px}.md-preview h2{font-size:17px}.md-preview h3{font-size:15px}
  .md-preview p{margin:4px 0}
  .md-preview code{background:var(--surface-2);padding:1px 4px;border-radius:3px;font-family:var(--mono-font);font-size:12px}
  .md-preview pre{background:var(--surface-2);border:1px solid var(--border);border-radius:6px;padding:10px;overflow:auto}
  .md-preview pre code{background:none;padding:0}
  .md-preview blockquote{margin:6px 0;padding:2px 10px;border-left:3px solid var(--accent);color:var(--muted)}
  .md-preview .md-li{padding-left:6px}
  .md-preview .md-tr{display:flex;gap:8px;border-bottom:1px dashed var(--border);padding:3px 0;font-size:12px}
  .md-preview .md-tr span{flex:1}
  .md-preview hr{border:none;border-top:1px solid var(--border);margin:10px 0}
  `);

  /* ===== 3. 随机测试数据生成 ===== */
  M.registerTool({
    id: 'mock-data', name: '随机测试数据', icon: '🧪', desc: '一键生成 IP / 端口 / UUID / 脱敏手机号 / 订单号',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🧪 随机测试数据', '本地生成常用测试数据，适合接口联调、Mock 与脱敏演示；点条目即可复制。');
      var TYPES = [
        ['IPv4', function () { return [ctx.rand(10, 192), ctx.rand(0, 255), ctx.rand(0, 255), ctx.rand(1, 254)].join('.'); }],
        ['端口', function () { return String(ctx.rand(1024, 65535)); }],
        ['UUID', function () {
          var h = '0123456789abcdef', p = function (n) { var s = ''; for (var i = 0; i < n; i++) s += h[ctx.rand(0, 15)]; return s; };
          return p(8) + '-' + p(4) + '-4' + p(3) + '-a' + p(3) + '-' + p(12);
        }],
        ['脱敏手机号', function () { return '1' + ctx.pick(['3', '5', '7', '8', '9']) + '****' + String(ctx.rand(1000, 9999)); }],
        ['订单号', function () { return 'SO26' + String(ctx.rand(100000, 999999)) + String(ctx.rand(100, 999)); }],
        ['MAC 地址', function () {
          var h = '0123456789ABCDEF', a = []; for (var i = 0; i < 6; i++) a.push(h[ctx.rand(0, 15)] + h[ctx.rand(0, 15)]);
          return a.join(':');
        }],
        ['时间戳(ms)', function () { return String(Date.now() - ctx.rand(0, 86400000 * 30)); }]
      ];
      w.innerHTML +=
        '<div class="m-card"><div class="m-row"><button class="m-btn primary sm" id="mk-gen">🔄 生成一批</button>' +
          '<button class="m-btn sm" id="mk-copy">📋 复制全部</button></div>' +
          '<div id="mk-list" style="margin-top:12px"></div></div>';
      function gen() {
        w.querySelector('#mk-list').innerHTML = TYPES.map(function (t) {
          var v = t[1]();
          return '<div class="tool-kv"><span>' + t[0] + '</span><b data-copy="' + esc(v) + '" style="cursor:pointer" title="点击复制">' + esc(v) + '</b></div>';
        }).join('');
        w.querySelectorAll('[data-copy]').forEach(function (el) {
          el.addEventListener('click', function () { ctx.copy(el.dataset.copy); });
        });
      }
      w.querySelector('#mk-gen').addEventListener('click', gen);
      w.querySelector('#mk-copy').addEventListener('click', function () {
        var lines = Array.from(w.querySelectorAll('#mk-list .tool-kv')).map(function (r) {
          return r.querySelector('span').textContent + ': ' + r.querySelector('b').textContent;
        });
        ctx.copy(lines.join('\n'));
      });
      gen();
      return function () {};
    }
  });
})(window.Moyu);
