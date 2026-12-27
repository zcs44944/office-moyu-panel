/* 颜色工具：屏幕取色器 + HEX/RGB/HSL 转换 + 渐变生成器 */
(function (M) {
  'use strict';
  M.addCss('color', `
  .co-swatch{width:100%;height:110px;border-radius:8px;border:1px solid #dfe3e8;position:relative;overflow:hidden}
  .co-swatch .co-label{position:absolute;left:12px;bottom:10px;font-family:var(--mono-font);font-size:15px;font-weight:700}
  .co-palette{display:grid;grid-template-columns:repeat(12,1fr);gap:6px}
  .co-chip{height:28px;border-radius:5px;border:1px solid rgba(0,0,0,.1);cursor:pointer}
  .co-chip:hover{transform:scale(1.08)}
  .co-scale{display:grid;grid-template-columns:repeat(11,1fr);gap:3px}
  .co-scale div{height:26px;border-radius:3px}
  .co-grad-preview{height:150px;border-radius:8px;border:1px solid #dfe3e8}
  `);
  var PRESET = ['#ef4444','#f97316','#f59e0b','#eab308','#84cc16','#22c55e','#10b981','#14b8a6','#06b6d4','#3b82f6','#6366f1','#a855f7','#d946ef','#ec4899','#1e293b','#475569','#94a3b8','#e2e8f0','#ffffff','#000000','#2563eb','#0f766e','#7c3aed','#b45309'];
  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgb2hex(r, g, b) {
    return '#' + [r, g, b].map(function (x) { return M.util.clamp(Math.round(x), 0, 255).toString(16).padStart(2, '0'); }).join('').toUpperCase();
  }
  function rgb2hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, h = 0, s = 0, l = (max + min) / 2;
    if (d) {
      s = d / (1 - Math.abs(2 * l - 1));
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h = Math.round(h * 60); if (h < 0) h += 360;
    }
    return [h, Math.round(s * 100), Math.round(l * 100)];
  }
  function hsl2hex(h, s, l) {
    s /= 100; l /= 100;
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
    var r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return rgb2hex((r + m) * 255, (g + m) * 255, (b + m) * 255);
  }
  function contrast(rgb1, rgb2) {
    function lum(c) {
      var a = c.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
      return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
    }
    var l1 = lum(rgb1), l2 = lum(rgb2);
    return ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
  }
  function mix(hex, target, ratio) {
    var a = hex2rgb(hex), b = hex2rgb(target);
    return rgb2hex(a[0] + (b[0] - a[0]) * ratio, a[1] + (b[1] - a[1]) * ratio, a[2] + (b[2] - a[2]) * ratio);
  }

  M.registerTool({
    id: 'color-picker', name: '取色与换算', icon: '🎨', desc: '屏幕吸管、HEX/RGB/HSL 互转、对比度与色阶',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🎨 取色与色彩换算', '支持屏幕吸管（Chrome/Edge 113+）、色卡取色、颜色格式互转与无障碍对比度检测');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-col">' +
            '<div class="co-swatch" id="co-swatch"><span class="co-label" id="co-label"></span></div>' +
            '<div class="m-row"><input type="color" class="m-input" id="co-native" style="width:52px;height:34px;padding:2px" />' +
              '<input class="m-input" id="co-hex" style="flex:1;font-family:var(--mono-font)" placeholder="#2563EB" />' +
              '<button class="m-btn primary sm" id="co-eye">🖱 屏幕吸色</button></div>' +
            '<div class="m-hint" id="co-note">点击「屏幕吸色」后可在桌面任意位置取色；若浏览器不支持，可用右侧色卡或系统取色工具。</div>' +
            '<div class="m-card"><b>常用色卡</b><div class="co-palette" style="margin-top:10px" id="co-palette"></div></div>' +
          '</div>' +
          '<div class="m-col">' +
            '<div class="m-card"><b>颜色数值</b><div id="co-values" style="margin-top:8px"></div></div>' +
            '<div class="m-card"><b>明暗色阶</b><div class="co-scale" id="co-scale" style="margin-top:8px"></div></div>' +
            '<div class="m-card"><b>无障碍对比度 (WCAG)</b><div id="co-contrast" style="margin-top:8px"></div></div>' +
          '</div>' +
        '</div>';
      var swatch = w.querySelector('#co-swatch'), hexInput = w.querySelector('#co-hex'), native = w.querySelector('#co-native');
      function render(hex) {
        hex = rgb2hex.apply(null, hex2rgb(hex));
        var rgb = hex2rgb(hex), hsl = rgb2hsl.apply(null, rgb);
        swatch.style.background = hex; swatch.querySelector('.co-label').textContent = hex;
        swatch.querySelector('.co-label').style.color = contrast(rgb, [255, 255, 255]) > 3 ? '#fff' : '#111';
        hexInput.value = hex; native.value = hex.toLowerCase();
        function kv(k, v) { return '<div class="tool-kv"><span>' + k + '</span><b>' + v + '</b></div>'; }
        w.querySelector('#co-values').innerHTML =
          kv('HEX', hex) + kv('RGB', 'rgb(' + rgb.join(', ') + ')') +
          kv('HSL', 'hsl(' + hsl[0] + ', ' + hsl[1] + '%, ' + hsl[2] + '%)') +
          '<div class="m-row" style="margin-top:10px"><button class="m-btn sm" data-copy="' + hex + '">复制 HEX</button>' +
          '<button class="m-btn sm" data-copy="rgb(' + rgb.join(', ') + ')">复制 RGB</button>' +
          '<button class="m-btn sm" data-copy="hsl(' + hsl[0] + ', ' + hsl[1] + '%, ' + hsl[2] + '%)">复制 HSL</button>' +
          '<button class="m-btn sm" data-handoff="text" data-color="' + hex + '">→ 文本处理</button>' +
          '<button class="m-btn sm" data-handoff="json" data-color="' + hex + '" data-rgb="rgb(' + rgb.join(', ') + ')" data-hsl="hsl(' + hsl[0] + ', ' + hsl[1] + '%, ' + hsl[2] + '%)">→ JSON</button></div>';
        var scale = '';
        for (var i = 5; i >= 1; i--) scale += '<div style="background:' + mix(hex, '#ffffff', i / 6) + '" title="+' + (i * 15) + '%"></div>';
        scale += '<div style="background:' + hex + '"></div>';
        for (var j = 1; j <= 5; j++) scale += '<div style="background:' + mix(hex, '#000000', j / 6) + '" title="-' + (j * 15) + '%"></div>';
        w.querySelector('#co-scale').innerHTML = scale;
        var cw = contrast(rgb, [255, 255, 255]), cb = contrast(rgb, [0, 0, 0]);
        w.querySelector('#co-contrast').innerHTML =
          '<div class="tool-kv"><span>与白色文字</span><b>' + cw + ':1 ' + (+cw >= 4.5 ? '✅ AA' : '⚠️ 偏低') + '</b></div>' +
          '<div class="tool-kv"><span>与黑色文字</span><b>' + cb + ':1 ' + (+cb >= 4.5 ? '✅ AA' : '⚠️ 偏低') + '</b></div>';
        w.querySelectorAll('[data-copy]').forEach(function (b) {
          b.addEventListener('click', function () { ctx.copy(b.dataset.copy); });
        });
        w.querySelectorAll('[data-handoff]').forEach(function (b) {
          b.addEventListener('click', function () {
            var isJson = b.dataset.handoff === 'json';
            var payload = isJson
              ? { color: b.dataset.color, rgb: b.dataset.rgb, hsl: b.dataset.hsl }
              : b.dataset.color;
            M.handoff.set(b.dataset.handoff, payload);
            M.openPanel('tools', isJson ? 'json' : 'text-tools');
            ctx.toast('已把颜色带入' + (isJson ? 'JSON 工具' : '文本处理'));
          });
        });
      }
      w.querySelector('#co-palette').innerHTML = PRESET.map(function (c) {
        return '<div class="co-chip" style="background:' + c + '" data-c="' + c + '" title="' + c + '"></div>';
      }).join('');
      w.querySelectorAll('[data-c]').forEach(function (el) {
        el.addEventListener('click', function () { render(el.dataset.c); ctx.audio.pop(); });
      });
      native.addEventListener('input', function (e) { render(e.target.value); });
      hexInput.addEventListener('change', function (e) {
        var v = e.target.value.trim();
        if (/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(v)) render(v); else { ctx.toast('HEX 格式不正确'); render(hexInput.dataset.last || '#2563EB'); }
        hexInput.dataset.last = hexInput.value;
      });
      hexInput.dataset.last = '#2563EB';
      w.querySelector('#co-eye').addEventListener('click', async function () {
        if (!window.EyeDropper) {
          ctx.toast('当前浏览器不支持屏幕吸管，请用 HEX 输入或色卡取色');
          return;
        }
        try {
          var res = await new window.EyeDropper().open();
          render(res.sRGBHex); ctx.audio.click();
        } catch (e) {
          if (e && e.name !== 'AbortError') ctx.toast('屏幕吸管调用失败，请改用 HEX 输入或色卡');
        }
      });
      render('#2563EB');
      return function () {};
    }
  });

  M.registerTool({
    id: 'gradient', name: '渐变生成器', icon: '🌈', desc: '双色/三色 CSS 渐变，角度可调',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🌈 CSS 渐变生成器', '调好角度与颜色，一键复制可直接粘贴的 CSS 代码');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-col"><div class="co-grad-preview" id="gd-preview"></div>' +
            '<div class="m-row"><span class="m-label">角度</span><input type="range" id="gd-angle" min="0" max="360" value="135" style="flex:1" /><b id="gd-angle-val">135°</b></div>' +
            '<div class="m-row"><label class="m-label">颜色 1</label><input type="color" id="gd-c1" value="#2563eb" />' +
              '<label class="m-label">颜色 2</label><input type="color" id="gd-c2" value="#06b6d4" />' +
              '<label class="m-label">颜色 3</label><input type="color" id="gd-c3" value="#a855f7" />' +
              '<label class="m-switch"><input type="checkbox" id="gd-c3on" /><span></span></label><span class="m-label">启用三色</span></div>' +
            '<div class="m-row"><button class="m-btn sm" id="gd-random">🎲 随机灵感</button><button class="m-btn primary sm" id="gd-copy">复制 CSS</button></div>' +
          '</div>' +
          '<div class="m-card"><b>生成的 CSS</b><div class="tool-output" id="gd-code" style="margin-top:10px"></div>' +
            '<p class="m-hint" style="margin-top:10px">可用于按钮、封面、PPT 背景或前端页面调试。</p></div>' +
        '</div>';
      function build() {
        var angle = +w.querySelector('#gd-angle').value;
        var c1 = w.querySelector('#gd-c1').value, c2 = w.querySelector('#gd-c2').value, c3 = w.querySelector('#gd-c3').value;
        var css = 'linear-gradient(' + angle + 'deg, ' + c1 + ', ' + c2 + (w.querySelector('#gd-c3on').checked ? ', ' + c3 : '') + ')';
        w.querySelector('#gd-preview').style.background = css;
        w.querySelector('#gd-code').textContent = 'background: ' + css + ';';
        w.querySelector('#gd-angle-val').textContent = angle + '°';
      }
      w.querySelectorAll('input').forEach(function (el) { el.addEventListener('input', build); });
      w.querySelector('#gd-random').addEventListener('click', function () {
        w.querySelectorAll('input[type=color]').forEach(function (el) { el.value = ctx.pick(PRESET); });
        w.querySelector('#gd-angle').value = ctx.rand(0, 360); build(); ctx.audio.pop();
      });
      w.querySelector('#gd-copy').addEventListener('click', function () { ctx.copy(w.querySelector('#gd-code').textContent); });
      build();
      return function () {};
    }
  });
})(window.Moyu);
