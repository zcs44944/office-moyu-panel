/* 实用工具补充：截图标注打码台、图片压缩转换、常用话术、秒表与倒计时 */
(function (M) {
  'use strict';
  var esc = M.util.esc;

  /* ===== 1. 截图标注打码台 ===== */
  M.registerTool({
    id: 'shot-edit', name: '截图标注打码', icon: '🖌', desc: '粘贴截图后马赛克、涂鸦、加文字，导出 PNG',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🖌 截图标注打码', '按 Ctrl+V 直接粘贴剪贴板截图，或选择本地图片；打码 / 涂鸦 / 加文字后导出 PNG。全程本地处理，不上传。');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-col">' +
            '<div class="m-card"><div class="m-row"><button class="m-btn primary sm" id="se-pick">📂 选择图片</button>' +
              '<button class="m-btn sm" id="se-paste">📋 从剪贴板粘贴</button>' +
              '<input type="file" id="se-file" accept="image/*" class="hidden" /></div>' +
              '<p class="m-hint" style="margin:8px 0 0">提示：先复制好截图，打开本工具后按 <b>Ctrl + V</b> 即可直接载入。</p></div>' +
            '<div class="m-card"><b>标注工具</b>' +
              '<div class="m-row" style="margin-top:8px">' +
                '<button class="m-btn sm primary" data-tool="mosaic">🧱 马赛克</button>' +
                '<button class="m-btn sm" data-tool="pen">✏️ 红笔涂鸦</button>' +
                '<button class="m-btn sm" data-tool="text">🔤 加文字</button>' +
              '</div>' +
              '<div class="m-row" style="margin-top:10px"><span class="m-label">文字</span><input class="m-input" id="se-text" value="机密 / 打码" style="flex:1" />' +
                '<span class="m-label">字号</span><input class="m-input" id="se-size" type="number" min="10" max="48" value="18" style="width:60px" /></div>' +
              '<div class="m-row" style="margin-top:10px"><button class="m-btn sm" id="se-undo">↩ 撤销</button>' +
                '<button class="m-btn sm" id="se-clear">清空标注</button>' +
                '<button class="m-btn sm" id="se-to-compress">→ 图片压缩</button>' +
                '<button class="m-btn primary sm" id="se-save" style="margin-left:auto">⬇ 导出 PNG</button></div>' +
            '</div>' +
          '</div>' +
          '<div class="m-card se-stage" id="se-stage"><p class="m-hint" style="margin:auto;text-align:center">还没有图片<br>按 Ctrl+V 粘贴或点左侧选择图片</p></div>' +
        '</div>';
      var canvas = null, g = null, mode = 'mosaic', drawing = false, lastX = 0, lastY = 0, history = [], base = null;
      var stage = w.querySelector('#se-stage');
      function pushHistory() {
        if (!canvas || !g) return;
        history.push(g.getImageData(0, 0, canvas.width, canvas.height));
        if (history.length > 12) history.shift();
      }
      function loadImage(src) {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, 760 / img.width, 480 / img.height);
          canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
          canvas.style.cssText = 'max-width:100%;height:auto;display:block;border:1px solid var(--border);border-radius:4px;cursor:crosshair';
          g = canvas.getContext('2d');
          g.drawImage(img, 0, 0, canvas.width, canvas.height);
          base = g.getImageData(0, 0, canvas.width, canvas.height);
          history = [];
          stage.innerHTML = ''; stage.appendChild(canvas);
        };
        img.onerror = function () { ctx.toast('图片读取失败，请换一张图片重试'); };
        try { img.src = src; } catch (e) { ctx.toast('当前浏览器不支持载入该图片'); }
      }
      function loadFile(f) {
        if (!f || !/^image\//.test(f.type)) { ctx.toast('请选择图片文件'); return; }
        try {
          var fr = new FileReader();
          fr.onload = function () { loadImage(fr.result); };
          fr.onerror = function () { ctx.toast('文件读取失败，可能是浏览器权限限制'); };
          fr.readAsDataURL(f);
        } catch (e) { ctx.toast('文件读取受限，请改用粘贴截图'); }
      }
      function onPaste(e) {
        var items = e.clipboardData && e.clipboardData.items;
        if (!items) { ctx.toast('剪贴板不可访问，请点「选择图片」载入'); return; }
        for (var i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image/') === 0) {
            e.preventDefault(); loadFile(items[i].getAsFile()); return;
          }
        }
        ctx.toast('剪贴板中没有图片，请先截图或选择本地图片');
      }
      document.addEventListener('paste', onPaste);
      function pos(e) {
        var r = canvas.getBoundingClientRect();
        return { x: Math.round((e.clientX - r.left) * canvas.width / r.width), y: Math.round((e.clientY - r.top) * canvas.height / r.height) };
      }
      function mosaic(x0, y0, x1, y1) {
        var bs = 12, x = Math.min(x0, x1), y = Math.min(y0, y1), ww = Math.abs(x1 - x0), hh = Math.abs(y1 - y0);
        for (var by = y; by < y + hh; by += bs) for (var bx = x; bx < x + ww; bx += bs) {
          var bw = Math.min(bs, x + ww - bx), bh = Math.min(bs, y + hh - by);
          var d = g.getImageData(Math.min(bx + (bw >> 1), canvas.width - 1), Math.min(by + (bh >> 1), canvas.height - 1), 1, 1).data;
          g.fillStyle = 'rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')';
          g.fillRect(bx, by, bw, bh);
        }
      }
      stage.addEventListener('mousedown', function (e) {
        if (!canvas) return;
        var p = pos(e);
        if (mode === 'text') {
          var txt = w.querySelector('#se-text').value.trim(), sz = M.util.clamp(+w.querySelector('#se-size').value || 18, 10, 48);
          if (!txt) return;
          pushHistory();
          g.font = 'bold ' + sz + 'px sans-serif';
          var tw = g.measureText(txt).width;
          g.fillStyle = 'rgba(220,38,38,.9)'; g.fillRect(p.x - 4, p.y - sz - 2, tw + 8, sz + 8);
          g.fillStyle = '#fff'; g.fillText(txt, p.x, p.y);
          return;
        }
        pushHistory(); drawing = true; lastX = p.x; lastY = p.y;
      });
      stage.addEventListener('mousemove', function (e) {
        if (!drawing || !canvas) return;
        var p = pos(e);
        if (mode === 'mosaic') mosaic(lastX, lastY, p.x, p.y);
        else {
          g.strokeStyle = '#dc2626'; g.lineWidth = 3; g.lineCap = 'round';
          g.beginPath(); g.moveTo(lastX, lastY); g.lineTo(p.x, p.y); g.stroke();
        }
        lastX = p.x; lastY = p.y;
      });
      document.addEventListener('mouseup', function () { drawing = false; });
      w.querySelector('#se-pick').addEventListener('click', function () { w.querySelector('#se-file').click(); });
      w.querySelector('#se-file').addEventListener('change', function (e) { loadFile(e.target.files[0]); });
      w.querySelector('#se-paste').addEventListener('click', function () { ctx.toast('请按 Ctrl + V 粘贴剪贴板中的截图'); });
      w.querySelectorAll('[data-tool]').forEach(function (b) {
        b.addEventListener('click', function () {
          mode = b.dataset.tool;
          w.querySelectorAll('[data-tool]').forEach(function (x) { x.classList.toggle('primary', x === b); });
        });
      });
      w.querySelector('#se-undo').addEventListener('click', function () {
        if (!history.length) return;
        g.putImageData(history.pop(), 0, 0);
      });
      w.querySelector('#se-clear').addEventListener('click', function () {
        if (!canvas || !base) return;
        pushHistory(); g.putImageData(base, 0, 0);
      });
      w.querySelector('#se-to-compress').addEventListener('click', function () {
        if (!canvas) { ctx.toast('请先载入一张图片'); return; }
        try {
          canvas.toBlob(function (blob) {
            if (!blob) { ctx.toast('生成图片失败，请重试'); return; }
            M.handoff.set('image', new File([blob], 'annotated.png', { type: 'image/png' }));
            M.openPanel('tools', 'image-compress');
            ctx.toast('已把标注后的图片带入压缩工具');
          }, 'image/png');
        } catch (e) { ctx.toast('当前浏览器不支持图片转换，请改用导出 PNG'); }
      });
      w.querySelector('#se-save').addEventListener('click', function () {
        if (!canvas) { ctx.toast('请先载入一张图片'); return; }
        try { canvas.toBlob(function (blob) {
          if (!blob) { ctx.toast('导出失败，请重试或换用本地服务打开'); return; }
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'annotated-' + Date.now() + '.png';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
          ctx.toast('已导出标注后的 PNG');
        }, 'image/png'); } catch (e) { ctx.toast('当前浏览器不支持导出图片，请改用本地服务打开'); }
      });
      return function () { drawing = false; document.removeEventListener('paste', onPaste); };
    }
  });

  /* ===== 2. 图片压缩与格式转换 ===== */
  M.registerTool({
    id: 'image-compress', name: '图片压缩转换', icon: '🖼', desc: '本地转 WebP/JPEG/PNG，调质量并对比体积',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🖼 图片压缩与格式转换', '拖入或选择图片，转成 WebP / JPEG / PNG 并调整质量，实时显示体积变化。纯浏览器本地处理。');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-col">' +
            '<div class="m-card ic-drop" id="ic-drop"><b>把图片拖到这里，或点击选择文件</b>' +
              '<p class="m-hint" style="margin-top:6px">支持 PNG / JPG / WebP / GIF</p>' +
              '<input type="file" id="ic-file" accept="image/*" class="hidden" /></div>' +
            '<div class="m-card"><div class="m-row"><span class="m-label">输出格式</span>' +
              '<select class="m-select sm" id="ic-type"><option value="image/webp" selected>WebP（体积最小）</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG（无损）</option></select>' +
              '<span class="m-label">质量</span><input type="range" id="ic-q" min="0.3" max="1" step="0.05" value="0.8" />' +
              '<b id="ic-qv">80%</b></div>' +
              '<div class="m-row" style="margin-top:10px"><button class="m-btn primary" id="ic-save" disabled>⬇ 下载转换后的图片</button></div></div>' +
          '</div>' +
          '<div class="m-card"><b>转换结果</b><div id="ic-preview" style="margin-top:10px;min-height:180px;display:flex;align-items:center;justify-content:center;background:var(--surface-2);border-radius:6px;overflow:hidden">' +
            '<span class="m-hint">等待选择图片…</span></div>' +
            '<div class="tool-kv"><span>原图体积</span><b id="ic-before">—</b></div>' +
            '<div class="tool-kv"><span>转换后</span><b id="ic-after">—</b></div>' +
            '<div class="tool-kv"><span>节省</span><b id="ic-ratio">—</b></div></div>' +
        '</div>';
      var srcImg = null, srcName = '', lastBlob = null, srcSize = 0;
      function fmt(n) { return n > 1024 * 1024 ? (n / 1024 / 1024).toFixed(2) + ' MB' : (n / 1024).toFixed(1) + ' KB'; }
      function convert() {
        if (!srcImg) return;
        try {
          var type = w.querySelector('#ic-type').value, q = +w.querySelector('#ic-q').value;
          var c = document.createElement('canvas'); c.width = srcImg.naturalWidth; c.height = srcImg.naturalHeight;
          c.getContext('2d').drawImage(srcImg, 0, 0);
          c.toBlob(function (blob) {
            if (!blob) { ctx.toast('当前浏览器不支持该格式转换，可换 WebP 或 JPEG'); return; }
            lastBlob = blob;
            w.querySelector('#ic-after').textContent = fmt(blob.size);
            w.querySelector('#ic-ratio').textContent = srcSize ? Math.max(0, Math.round((1 - blob.size / srcSize) * 100)) + '%' : '—';
            w.querySelector('#ic-save').disabled = false;
          }, type, q);
        } catch (e) { ctx.toast('图片转换失败，可能是浏览器策略限制'); }
      }
      function load(f) {
        if (!f || !/^image\//.test(f.type)) { ctx.toast('请选择图片文件'); return; }
        srcSize = f.size; srcName = f.name.replace(/\.[^.]+$/, '');
        w.querySelector('#ic-before').textContent = fmt(srcSize);
        try {
          var fr = new FileReader();
          fr.onload = function () {
            var img = new Image();
            img.onload = function () {
              srcImg = img;
              var box = w.querySelector('#ic-preview');
              box.innerHTML = '<img src="' + fr.result + '" style="max-width:100%;max-height:220px;object-fit:contain" />';
              convert();
            };
            img.onerror = function () { ctx.toast('图片解析失败，请换一张图片'); };
            img.src = fr.result;
          };
          fr.onerror = function () { ctx.toast('文件读取失败，可能是浏览器权限限制'); };
          fr.readAsDataURL(f);
        } catch (e) { ctx.toast('文件读取受限，请改用本地服务打开'); }
      }
      var drop = w.querySelector('#ic-drop');
      drop.addEventListener('click', function () { w.querySelector('#ic-file').click(); });
      w.querySelector('#ic-file').addEventListener('change', function (e) { load(e.target.files[0]); });
      drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.style.borderColor = '#2563eb'; });
      drop.addEventListener('dragleave', function () { drop.style.borderColor = ''; });
      drop.addEventListener('drop', function (e) { e.preventDefault(); drop.style.borderColor = ''; load(e.dataTransfer.files[0]); });
      w.querySelector('#ic-type').addEventListener('change', convert);
      w.querySelector('#ic-q').addEventListener('input', function (e) { w.querySelector('#ic-qv').textContent = Math.round(e.target.value * 100) + '%'; convert(); });
      w.querySelector('#ic-save').addEventListener('click', function () {
        if (!lastBlob) return;
        var ext = w.querySelector('#ic-type').value === 'image/png' ? 'png' : w.querySelector('#ic-type').value === 'image/jpeg' ? 'jpg' : 'webp';
        var a = document.createElement('a'); a.href = URL.createObjectURL(lastBlob);
        a.download = srcName + '-min.' + ext;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
      });
      var incoming = M.handoff.take('image');
      if (incoming) load(incoming);
      return function () {};
    }
  });

  /* ===== 3. 常用话术 / 快捷短语 ===== */
  var DEFAULT_NOTES = [
    '收到，马上处理～',
    '好的，我核对一下数据后同步给你',
    '这个需求我先排一下期，稍后给结论',
    '已提交，麻烦帮忙 review 一下',
    '稍等，我确认下接口字段再回复',
    '正在开会，会后第一时间回复您'
  ];
  M.registerTool({
    id: 'quick-notes', name: '常用话术', icon: '📌', desc: '工作回复一键复制，可自定义增删改',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '📌 常用话术 / 快捷短语', '把常打的工作回复存起来，点一下即复制；也可存邮箱、工号、模板链接。只保存在本机');
      var items = ctx.load('notes:items', null) || DEFAULT_NOTES.slice();
      w.innerHTML +=
        '<div class="m-card">' +
          '<div class="m-row"><input class="m-input" id="qn-in" placeholder="输入一条常用话术，回车添加" style="flex:1" />' +
          '<button class="m-btn primary sm" id="qn-add">添加</button><button class="m-btn sm" id="qn-default">恢复默认</button></div>' +
          '<div id="qn-list" style="margin-top:12px"></div>' +
        '</div>';
      function render() {
        w.querySelector('#qn-list').innerHTML = items.length
          ? items.map(function (t, i) {
              return '<div class="tool-kv"><span style="flex:1">' + esc(t) + '</span><span class="m-row">' +
                '<button class="m-btn sm" data-copy="' + i + '">复制</button>' +
                '<button class="m-btn danger sm" data-del="' + i + '">删除</button></span></div>';
            }).join('')
          : '<p class="m-hint">还没有话术，在上面添加一条吧。</p>';
        w.querySelectorAll('[data-copy]').forEach(function (b) {
          b.addEventListener('click', function () { ctx.copy(items[+b.dataset.copy]); });
        });
        w.querySelectorAll('[data-del]').forEach(function (b) {
          b.addEventListener('click', function () {
            items.splice(+b.dataset.del, 1); ctx.save('notes:items', items); render();
          });
        });
      }
      function add() {
        var inp = w.querySelector('#qn-in'), v = inp.value.trim();
        if (!v) return;
        items.push(v.slice(0, 300)); ctx.save('notes:items', items); inp.value = ''; render();
      }
      w.querySelector('#qn-add').addEventListener('click', add);
      w.querySelector('#qn-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') add(); });
      w.querySelector('#qn-default').addEventListener('click', function () {
        items = DEFAULT_NOTES.slice(); ctx.save('notes:items', items); render(); ctx.toast('已恢复默认话术');
      });
      render();
      return function () {};
    }
  });

  /* ===== 4. 秒表与倒计时 ===== */
  M.registerTool({
    id: 'stopwatch', name: '秒表与倒计时', icon: '⏱', desc: '计圈秒表 + 自定义倒计时提醒',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '⏱ 秒表与倒计时', '比番茄钟更灵活的计时：秒表可计圈，倒计时到点响铃提醒（静默保命时自动暂停）');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-card"><div class="m-row"><b>秒表</b><span class="m-stat" id="sw-time" style="margin-left:auto">00:00.0</span></div>' +
            '<div class="m-row" style="margin-top:10px"><button class="m-btn primary sm" id="sw-toggle">开始</button>' +
            '<button class="m-btn sm" id="sw-lap">计圈</button><button class="m-btn sm" id="sw-reset">重置</button></div>' +
            '<div class="m-hint" id="sw-laps" style="margin-top:10px">暂无计圈</div></div>' +
          '<div class="m-card"><div class="m-row"><b>倒计时</b><span class="m-stat" id="cd-time" style="margin-left:auto">05:00</span></div>' +
            '<div class="m-row" style="margin-top:10px"><span class="m-label">分钟</span><input class="m-input" id="cd-min" type="number" min="1" max="180" value="5" style="width:70px" />' +
            '<button class="m-btn primary sm" id="cd-toggle">开始</button><button class="m-btn sm" id="cd-reset">重置</button></div>' +
            '<p class="m-hint" style="margin-top:10px">到点会响铃并提示；按 Esc 保命时会安静暂停。</p></div>' +
        '</div>';
      var swMs = 0, swRun = false, swStart = 0, laps = [];
      var cdSec = 300, cdRun = false, cdEnd = 0, cdTotal = 300;
      var timer = setInterval(function () {
        if (swRun) {
          swMs = Date.now() - swStart;
          var t = Math.floor(swMs / 100), ms = swMs % 1000 / 100;
          var el = w.querySelector('#sw-time');
          if (el) el.textContent = ctx.fmtTime(Math.floor(swMs / 1000)) + '.' + ms;
        }
        if (cdRun) {
          cdSec = Math.max(0, Math.round((cdEnd - Date.now()) / 1000));
          var e2 = w.querySelector('#cd-time'); if (e2) e2.textContent = ctx.fmtTime(cdSec);
          if (cdSec <= 0) { cdRun = false; ctx.audio.alarm(); ctx.toast('⏱ 倒计时结束'); syncCd(); }
        }
      }, 100);
      function syncCd() { w.querySelector('#cd-toggle').textContent = cdRun ? '暂停' : '开始'; }
      function renderLaps() {
        w.querySelector('#sw-laps').innerHTML = laps.length
          ? laps.map(function (t, i) { return '<div>第 ' + (laps.length - i) + ' 圈 · ' + t + '</div>'; }).join('')
          : '暂无计圈';
      }
      w.querySelector('#sw-toggle').addEventListener('click', function () {
        swRun = !swRun;
        if (swRun) swStart = Date.now() - swMs;
        this.textContent = swRun ? '暂停' : '开始';
      });
      w.querySelector('#sw-lap').addEventListener('click', function () {
        if (!swRun && !swMs) return;
        laps.unshift(ctx.fmtTime(Math.floor(swMs / 1000)) + '.' + Math.floor(swMs % 1000 / 100));
        renderLaps();
      });
      w.querySelector('#sw-reset').addEventListener('click', function () {
        swRun = false; swMs = 0; laps = [];
        w.querySelector('#sw-time').textContent = '00:00.0'; w.querySelector('#sw-toggle').textContent = '开始'; renderLaps();
      });
      w.querySelector('#cd-toggle').addEventListener('click', function () {
        if (cdRun) { cdRun = false; } else {
          if (cdSec <= 0) { cdTotal = M.util.clamp(+w.querySelector('#cd-min').value || 5, 1, 180) * 60; cdSec = cdTotal; }
          cdEnd = Date.now() + cdSec * 1000; cdRun = true;
        }
        syncCd();
      });
      w.querySelector('#cd-reset').addEventListener('click', function () {
        cdRun = false; cdTotal = M.util.clamp(+w.querySelector('#cd-min').value || 5, 1, 180) * 60; cdSec = cdTotal;
        w.querySelector('#cd-time').textContent = ctx.fmtTime(cdSec); syncCd();
      });
      w.querySelector('#cd-min').addEventListener('change', function () {
        cdRun = false; cdTotal = M.util.clamp(+this.value || 5, 1, 180) * 60; cdSec = cdTotal;
        w.querySelector('#cd-time').textContent = ctx.fmtTime(cdSec); syncCd();
      });
      return function () {
        clearInterval(timer);
        if (swRun) swMs = Date.now() - swStart;
        if (cdRun) cdSec = Math.max(0, Math.round((cdEnd - Date.now()) / 1000));
      };
    }
  });
})(window.Moyu);
