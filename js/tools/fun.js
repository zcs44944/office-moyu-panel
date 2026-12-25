/* 整活工具：摸鱼借口生成器 + 假忙碌截图导出 */
(function (M) {
  'use strict';
  var esc = M.util.esc;

  var EXCUSES = {
    '被撞见时': [
      '刚在核对一下报表口径，顺便搜了个公式，浏览器标签开多了点。',
      '这个页面是内部系统的测试环境，我在验证兼容性，不是游戏。',
      '老板您来得正好，我正在复盘上午那个需求，顺手开了个颜色对照表。',
      '我在查一个线上偶发问题，日志刷得太快，看着有点像控制台。',
      '刚点了下"导出报表"，结果这破系统卡了三分钟，我在等它转圈。'
    ],
    '没回消息': [
      '抱歉刚在开会 / 盯发布，手机放抽屉里了，现在马上看。',
      '刚才在排查一个生产环境的告警，一抬头半小时就过去了。',
      '不好意思，我这边网络刚才抽了一下，消息现在才刷出来。',
      '刚去茶水间接了杯水，顺手把楼下快递也拿上来了。'
    ],
    '临时离岗': [
      '去楼下取个快递 / 拿个外卖，两分钟就回。',
      '打印机又卡纸了，我去处理一下，马上回来。',
      'IT 让我去工位装个安全补丁，重启一下机器。',
      '去找产品对一下需求细节，顺便确认下排期。'
    ],
    '进度延期': [
      '依赖的上游接口还没给到，我先把本地 mock 和单测补齐了。',
      '这块涉及历史数据迁移，我在做口径校验，怕上线后对不上账。',
      '刚发现一个边界场景会影响到账金额，先修掉再提测更稳。',
      '测试环境今天有点抖，我重跑了两轮回归，结果刚出来。'
    ],
    '会议 / 汇报': [
      '我把这周的指标拉了个汇总，等下会同步到群里。',
      '这个方案我整理了两个版本，待会儿请您把一下方向。',
      '数据口径我核对过三遍，和财务那边的报表能对上。'
    ]
  };

  /* 把当前伪装界面导出为 PNG（SVG foreignObject -> Canvas，兼容 file:// 双击打开） */
  var SHOT_PROPS = ['display', 'position', 'left', 'top', 'right', 'bottom', 'width', 'height',
    'background-color', 'background-image', 'color', 'font-family', 'font-size', 'font-weight',
    'line-height', 'text-align', 'border-top', 'border-right', 'border-bottom', 'border-left',
    'border-radius', 'padding', 'margin', 'box-sizing', 'overflow', 'opacity', 'flex',
    'flex-direction', 'align-items', 'justify-content', 'gap', 'white-space', 'vertical-align',
    'box-shadow', 'z-index', 'transform', 'grid-template-columns'];

  function exportMaskScreenshot() {
    var root = document.getElementById('mask-root');
    if (!root) return;
    var w = window.innerWidth, h = window.innerHeight, clone = root.cloneNode(true);
    var css = '', readable = true;
    try {
      for (var i = 0; i < document.styleSheets.length; i++) {
        var rules = document.styleSheets[i].cssRules;
        for (var j = 0; j < rules.length; j++) css += rules[j].cssText + '\n';
      }
    } catch (e) { readable = false; css = ''; }
    // file:// 下浏览器禁止读取外部 CSS 规则，改为按计算样式内联（带缓存）
    if (!readable || !css) {
      var src = root.querySelectorAll('*'), dst = clone.querySelectorAll('*'), cache = {};
      for (var k = 0; k < src.length; k++) {
        var key = src[k].tagName + '|' + src[k].className + '|' + (src[k].getAttribute('style') || '');
        var st = cache[key];
        if (st === undefined) {
          var cs = getComputedStyle(src[k]); st = '';
          SHOT_PROPS.forEach(function (p) {
            var v = cs.getPropertyValue(p);
            var isOffset = p === 'left' || p === 'top' || p === 'right' || p === 'bottom';
            if (v && v !== 'none' && v !== 'normal' && v !== 'auto' &&
                (isOffset || v !== '0px') && v !== 'rgba(0, 0, 0, 0)' && v !== 'transparent') {
              st += p + ':' + v + ';';
            }
          });
          cache[key] = st;
        }
        if (st) dst[k].setAttribute('style', st);
      }
    }
    // 固定外壳容器尺寸，避免 foreignObject 中 flex 高度坍塌
    clone.style.cssText = 'position:absolute;left:0;top:0;width:' + w + 'px;height:' + h + 'px;overflow:hidden;' + clone.style.cssText;
    var styleTag = css ? ('<style>' + css.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</style>') : '';
    var body = new XMLSerializer().serializeToString(clone);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '">' +
      '<foreignObject width="100%" height="100%">' + styleTag + body + '</foreignObject></svg>';
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0);
      try {
        c.toBlob(function (blob) {
          if (!blob) { M.util.toast('截图失败，请重试'); return; }
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'work-screenshot-' + Date.now() + '.png';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
          M.util.toast('伪装截图已保存为 PNG');
        }, 'image/png');
      } catch (e) { M.util.toast('当前浏览器不支持导出截图'); }
    };
    img.onerror = function () { M.util.toast('截图失败，请通过本地服务打开后重试'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  M.exportMaskScreenshot = exportMaskScreenshot;

  M.registerTool({
    id: 'excuse', name: '摸鱼借口生成器', icon: '🗣', desc: '一键生成说得过去的职场借口，可直接复制',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🗣 摸鱼借口生成器', '纯本地整活，不联网。挑个场景，挑一句顺口的，点一下复制。');
      var cats = Object.keys(EXCUSES);
      var cat = cats[0], custom = ctx.load('excuse:custom', []), cur = '';
      var box = document.createElement('div');
      box.className = 'm-col';
      box.innerHTML =
        '<div class="m-row" id="ex-cats"></div>' +
        '<div class="m-card" style="min-height:92px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:16px;line-height:1.7" id="ex-text"></div>' +
        '<div class="m-row">' +
          '<button class="m-btn primary sm" id="ex-next">🔄 换个说法</button>' +
          '<button class="m-btn sm" id="ex-copy">📋 复制这句</button>' +
        '</div>' +
        '<div class="m-card" style="margin-top:6px"><b>自定义借口（保存在本机）</b>' +
          '<div class="m-row" style="margin-top:8px"><input class="m-input" id="ex-input" style="flex:1;min-width:180px" placeholder="写一句你自己的借口..." />' +
          '<button class="m-btn sm" id="ex-add">添加</button><button class="m-btn danger sm" id="ex-clear">清空</button></div>' +
          '<div id="ex-list" style="margin-top:10px;display:flex;flex-direction:column;gap:6px"></div>' +
        '</div>';
      w.appendChild(box);

      function all() { return EXCUSES[cat].concat(custom); }
      function next() {
        var list = all();
        cur = ctx.pick(list.filter(function (x) { return x !== cur; })) || list[0];
        box.querySelector('#ex-text').textContent = '「' + cur + '」';
      }
      function renderCats() {
        box.querySelector('#ex-cats').innerHTML = cats.map(function (c) {
          return '<button class="m-btn sm' + (c === cat ? ' primary' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('');
        box.querySelectorAll('[data-cat]').forEach(function (b) {
          b.addEventListener('click', function () { cat = b.dataset.cat; renderCats(); next(); });
        });
      }
      function renderCustom() {
        var list = box.querySelector('#ex-list');
        list.innerHTML = custom.length
          ? custom.map(function (t, i) {
              return '<div class="tool-kv"><span>' + esc(t) + '</span><button class="m-btn sm" data-del="' + i + '">删除</button></div>';
            }).join('')
          : '<p class="m-hint">还没有自定义借口。</p>';
        list.querySelectorAll('[data-del]').forEach(function (b) {
          b.addEventListener('click', function () {
            custom.splice(+b.dataset.del, 1); ctx.save('excuse:custom', custom); renderCustom(); next();
          });
        });
      }
      box.querySelector('#ex-next').addEventListener('click', next);
      box.querySelector('#ex-copy').addEventListener('click', function () { ctx.copy(cur); });
      box.querySelector('#ex-add').addEventListener('click', function () {
        var inp = box.querySelector('#ex-input'), v = inp.value.trim();
        if (!v) return;
        custom.push(v.slice(0, 200)); ctx.save('excuse:custom', custom);
        inp.value = ''; renderCustom(); cur = v;
        box.querySelector('#ex-text').textContent = '「' + cur + '」';
      });
      box.querySelector('#ex-clear').addEventListener('click', function () {
        if (!custom.length) return;
        custom = []; ctx.save('excuse:custom', custom); renderCustom(); next();
      });
      renderCats(); renderCustom(); next();
      return function () {};
    }
  });

  M.registerTool({
    id: 'fake-shot', name: '假忙碌截图', icon: '📸', desc: '把当前伪装界面导出成 PNG，发群里装忙',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '📸 假忙碌截图', '把当前全屏伪装界面无损导出为 PNG 图片，可发工作群或朋友圈。纯本地生成，不上传。');
      var card = document.createElement('div');
      card.className = 'm-card';
      card.innerHTML =
        '<div class="m-row" style="margin-bottom:12px"><span>当前伪装壳：<b>' + esc((M.masks[M.getCurrentMask()] || {}).name || '') + '</b></span></div>' +
        '<button class="m-btn primary" id="fs-shot">📷 导出当前伪装截图 (PNG)</button>' +
        '<p class="m-hint" style="margin-top:12px">小技巧：先切到想要的伪装壳、随便点选几个单元格或切一封邮件，再点导出，截图更自然。也可以不打开工作台，直接按 <b>Alt + S</b> 随时导出。</p>' +
        '<div class="tool-kv"><span>适用场景</span><b>工位装忙 / 群里报进度 / 朋友圈打卡</b></div>' +
        '<div class="tool-kv"><span>图片内容</span><b>只有伪装界面，不含工作台与游戏</b></div>';
      w.appendChild(card);
      card.querySelector('#fs-shot').addEventListener('click', exportMaskScreenshot);
      return function () {};
    }
  });
})(window.Moyu);
