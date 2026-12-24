/* 随机抽签卡 + 今天吃什么转盘 */
(function (M) {
  'use strict';
  var esc = M.util.esc;
  var FOODS = {
    '中式正餐': ['宫保鸡丁盖饭','红烧肉盖浇饭','鱼香肉丝饭','回锅肉饭','酸菜鱼','水煮牛肉','番茄牛腩饭','黄焖鸡米饭','梅菜扣肉饭','小炒黄牛肉'],
    '面食粉类': ['兰州牛肉面','重庆小面','炸酱面','阳春面','担担面','螺蛳粉','桂林米粉','酸辣粉','刀削面','热干面','牛肉拌面'],
    '快餐便当': ['肯德基','麦当劳','汉堡王','华莱士','萨莉亚','吉野家','真功夫','老乡鸡','乡村基','米村拌饭'],
    '轻食健康': ['鸡胸肉沙拉','牛肉藜麦碗','三文鱼荞麦面','全麦三明治','关东煮','寿司便当','燕麦酸奶杯','蔬菜卷饼'],
    '重口解馋': ['火锅','烧烤','麻辣烫','冒菜','串串香','烤肉拌饭','香锅','小龙虾','韩式炸鸡','螺蛳粉加炸蛋'],
    '早餐简餐': ['豆浆油条','包子豆浆','三明治咖啡','鸡蛋灌饼','煎饼果子','肠粉','小笼包','肉夹馍','饭团']
  };
  M.registerTool({
    id: 'lottery', name: '随机抽签卡', icon: '🎲', desc: '自定义名单、权重、不重复抽取',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🎲 随机抽签卡', '每行一个选项，支持「名字:权重」格式；适合抽签、排任务、分组、决定谁去拿外卖');
      var names = ctx.load('picker:names', '张伟\n李敏\n王磊\n陈静\n刘洋\n赵倩\n孙浩\n周婷');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-col">' +
            '<div class="m-card"><label class="m-label">候选名单（每行一个，可写 姓名:权重）</label>' +
              '<textarea class="m-textarea" id="pk-names" rows="10" style="width:100%;margin-top:6px">' + esc(names) + '</textarea>' +
              '<div class="m-row" style="margin-top:10px"><span class="m-label">抽取人数</span><input class="m-input" id="pk-count" type="number" min="1" max="20" value="1" style="width:68px" />' +
              '<label class="m-switch"><input type="checkbox" id="pk-norepeat" checked /><span></span></label><span class="m-label">不重复抽取</span></div>' +
              '<div class="m-row" style="margin-top:10px"><button class="m-btn primary" id="pk-start">开始抽签</button><button class="m-btn" id="pk-stop" disabled>停止</button></div>' +
            '</div>' +
          '</div>' +
          '<div class="m-col">' +
            '<div class="m-card" style="min-height:190px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;background:linear-gradient(135deg,#eff6ff,#f5f3ff)">' +
              '<div class="m-label">当前结果</div><div id="pk-display" style="font-size:30px;font-weight:800;margin:14px 0;min-height:42px">准备就绪</div>' +
              '<div class="m-hint" id="pk-sub">点击左侧「开始抽签」</div></div>' +
            '<div class="m-card"><b>抽取历史</b><div id="pk-history" class="m-hint" style="margin-top:8px">暂无</div></div>' +
          '</div>' +
        '</div>';
      var timer = null, history = [];
      function parse() {
        var raw = w.querySelector('#pk-names').value;
        ctx.save('picker:names', raw);
        var list = [];
        raw.split('\n').forEach(function (line) {
          line = line.trim(); if (!line) return;
          var parts = line.split(/[:：]/), name = parts[0].trim(), weight = parts.length > 1 ? parseFloat(parts[1]) : 1;
          if (name && (!weight || weight < 0)) weight = 1;
          if (name) list.push({ name: name, weight: weight || 1 });
        });
        return list;
      }
      function weightedPick(list) {
        var total = list.reduce(function (s, x) { return s + x.weight; }, 0), r = Math.random() * total;
        for (var i = 0; i < list.length; i++) { r -= list[i].weight; if (r <= 0) return list[i]; }
        return list[list.length - 1];
      }
      function stop(showResult) {
        if (timer) { clearInterval(timer); timer = null; }
        w.querySelector('#pk-start').disabled = false; w.querySelector('#pk-stop').disabled = true;
        if (showResult) {
          var list = parse(), count = M.util.clamp(+w.querySelector('#pk-count').value || 1, 1, list.length);
          var pool = list.slice(), picked = [], norepeat = w.querySelector('#pk-norepeat').checked;
          for (var i = 0; i < count && pool.length; i++) {
            var p = weightedPick(pool); picked.push(p.name);
            if (norepeat) pool = pool.filter(function (x) { return x !== p; });
          }
          w.querySelector('#pk-display').textContent = picked.join(' · ');
          w.querySelector('#pk-sub').textContent = '共 ' + picked.length + ' 位 / ' + list.length + ' 个候选';
          history.unshift(new Date().toLocaleTimeString() + ' → ' + picked.join(' · '));
          w.querySelector('#pk-history').innerHTML = history.slice(0, 8).map(function (h) { return '<div>' + esc(h) + '</div>'; }).join('');
          ctx.audio.win();
        }
      }
      w.querySelector('#pk-start').addEventListener('click', function () {
        var list = parse();
        if (!list.length) { ctx.toast('请先填写候选名单'); return; }
        w.querySelector('#pk-start').disabled = true; w.querySelector('#pk-stop').disabled = false;
        timer = setInterval(function () {
          w.querySelector('#pk-display').textContent = ctx.pick(list).name;
          ctx.audio.tick();
        }, 65);
      });
      w.querySelector('#pk-stop').addEventListener('click', function () { stop(true); });
      return function () { if (timer) clearInterval(timer); };
    }
  });

  M.registerTool({
    id: 'what-to-eat', name: '今天吃什么', icon: '🍜', desc: '分类菜单 + 转盘抽取 + 自定义菜品',
    mount: function (parent, ctx) {
      var w = M.toolWrap(parent, '🍜 今天吃什么', '拯救选择困难症，按口味分类随机抽，也支持添加自己的常吃清单');
      var cats = Object.keys(FOODS), enabled = cats.slice(), custom = ctx.load('eat:custom', []), timer = null;
      function allFoods() {
        var arr = [];
        cats.forEach(function (c) { if (enabled.indexOf(c) >= 0) arr = arr.concat(FOODS[c]); });
        return arr.concat(custom);
      }
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-col">' +
            '<div class="m-card"><b>选择口味范围</b><div class="m-row" id="eat-cats" style="margin-top:10px"></div>' +
              '<div class="m-row" style="margin-top:12px"><input class="m-input" id="eat-custom" placeholder="添加自定义菜品，回车确认" style="flex:1" /><button class="m-btn sm" id="eat-add">添加</button></div>' +
              '<div class="m-hint" id="eat-custom-list" style="margin-top:8px"></div></div>' +
            '<div class="m-row"><button class="m-btn primary" id="eat-go">🍽 抽一个</button><button class="m-btn" id="eat-stop" disabled>停下来</button><button class="m-btn" id="eat-copy">复制结果</button></div>' +
          '</div>' +
          '<div class="m-card" style="text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:260px;background:linear-gradient(135deg,#fff7ed,#fef2f2)">' +
            '<div style="font-size:48px" id="eat-emoji">🍚</div>' +
            '<div id="eat-result" style="font-size:28px;font-weight:800;margin:12px 0;min-height:40px">今天吃点啥？</div>' +
            '<div class="m-hint" id="eat-tip">共 ' + allFoods().length + ' 个选项</div>' +
          '</div>' +
        '</div>';
      function renderCats() {
        w.querySelector('#eat-cats').innerHTML = cats.map(function (c) {
          return '<button class="m-btn sm' + (enabled.indexOf(c) >= 0 ? ' primary' : '') + '" data-cat="' + c + '">' + c + ' (' + FOODS[c].length + ')</button>';
        }).join('');
        w.querySelectorAll('[data-cat]').forEach(function (b) {
          b.addEventListener('click', function () {
            var c = b.dataset.cat;
            enabled = enabled.indexOf(c) >= 0 ? enabled.filter(function (x) { return x !== c; }) : enabled.concat(c);
            renderCats(); w.querySelector('#eat-tip').textContent = '共 ' + allFoods().length + ' 个选项';
          });
        });
        w.querySelector('#eat-custom-list').textContent = custom.length ? '自定义：' + custom.join('、') : '';
      }
      function stop() {
        if (timer) { clearInterval(timer); timer = null; }
        w.querySelector('#eat-go').disabled = false; w.querySelector('#eat-stop').disabled = true;
        var foods = allFoods(), pick = ctx.pick(foods);
        w.querySelector('#eat-result').textContent = pick;
        w.querySelector('#eat-tip').textContent = '就吃这个！共 ' + foods.length + ' 个选项';
        ctx.audio.win();
      }
      function addCustom() {
        var inp = w.querySelector('#eat-custom'), v = inp.value.trim();
        if (!v) return;
        if (custom.indexOf(v) < 0) { custom.push(v); ctx.save('eat:custom', custom); }
        inp.value = ''; renderCats(); w.querySelector('#eat-tip').textContent = '共 ' + allFoods().length + ' 个选项';
      }
      w.querySelector('#eat-add').addEventListener('click', addCustom);
      w.querySelector('#eat-custom').addEventListener('keydown', function (e) { if (e.key === 'Enter') addCustom(); });
      w.querySelector('#eat-go').addEventListener('click', function () {
        if (!allFoods().length) { ctx.toast('至少勾选一个分类'); return; }
        w.querySelector('#eat-go').disabled = true; w.querySelector('#eat-stop').disabled = false;
        timer = setInterval(function () {
          w.querySelector('#eat-result').textContent = ctx.pick(allFoods());
          w.querySelector('#eat-emoji').textContent = ctx.pick(['🍜','🍚','🍔','🥗','🍲','🍢','🍕','🌯']);
          ctx.audio.tick();
        }, 70);
      });
      w.querySelector('#eat-stop').addEventListener('click', stop);
      w.querySelector('#eat-copy').addEventListener('click', function () { ctx.copy('今天吃：' + w.querySelector('#eat-result').textContent); });
      renderCats();
      return function () { if (timer) clearInterval(timer); };
    }
  });
})(window.Moyu);
