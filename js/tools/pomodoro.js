/* 番茄钟：专注/短休/长休、任务名、今日番茄统计、环形进度 */
(function (M) {
  'use strict';
  M.registerTool({
    id: 'pomodoro', name: '番茄钟', icon: '🍅', desc: '专注计时、休息提醒与今日统计',
    mount: function (parent, ctx) {
      var cfg = ctx.load('pomodoro:cfg', { focus: 25, short: 5, long: 15 });
      var mode = 'focus', remain = cfg.focus * 60, total = remain, running = false, endAt = 0, timer = null;
      var key = 'pomodoro:' + M.util.todayKey(), today = ctx.load(key, { done: 0, minutes: 0 });
      var w = M.toolWrap(parent, '🍅 番茄钟', '工作 25 分钟 + 休息 5 分钟；计时与统计只留在本机，切换伪装时自动暂停');
      w.innerHTML +=
        '<div class="tool-grid cols-2">' +
          '<div class="m-card" style="display:flex;flex-direction:column;align-items:center;justify-content:center">' +
            '<svg viewBox="0 0 220 220" style="width:210px;height:210px">' +
              '<circle cx="110" cy="110" r="94" fill="none" stroke="#e2e8f0" stroke-width="12"/>' +
              '<circle id="pm-ring" cx="110" cy="110" r="94" fill="none" stroke="#ef4444" stroke-width="12" stroke-linecap="round" transform="rotate(-90 110 110)" stroke-dasharray="590.6" stroke-dashoffset="0"/>' +
              '<text id="pm-time" x="110" y="112" text-anchor="middle" font-size="42" font-weight="700" font-family="monospace" fill="#1e293b">25:00</text>' +
              '<text id="pm-mode" x="110" y="140" text-anchor="middle" font-size="13" fill="#64748b">专注时间</text>' +
            '</svg>' +
            '<div class="m-row" style="margin-top:10px"><button class="m-btn primary" id="pm-toggle">开始</button>' +
              '<button class="m-btn" id="pm-reset">重置</button><button class="m-btn" id="pm-skip">跳过</button></div>' +
          '</div>' +
          '<div class="m-col">' +
            '<div class="m-card"><label class="m-label">当前任务</label><input class="m-input" id="pm-task" style="width:100%;margin-top:6px" placeholder="例如：整理 Q4 经营分析表" />' +
              '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px">' +
                '<label class="m-label">专注 (分)<input class="m-input" type="number" id="pm-f" min="1" max="120" value="' + cfg.focus + '" style="width:100%;margin-top:4px" /></label>' +
                '<label class="m-label">短休 (分)<input class="m-input" type="number" id="pm-s" min="1" max="60" value="' + cfg.short + '" style="width:100%;margin-top:4px" /></label>' +
                '<label class="m-label">长休 (分)<input class="m-input" type="number" id="pm-l" min="1" max="60" value="' + cfg.long + '" style="width:100%;margin-top:4px" /></label>' +
              '</div><button class="m-btn sm" id="pm-save" style="margin-top:10px">保存时长设置</button></div>' +
            '<div class="m-card"><b>今日进度</b>' +
              '<div class="tool-kv"><span>完成番茄</span><b id="pm-done">' + today.done + ' 🍅</b></div>' +
              '<div class="tool-kv"><span>专注时长</span><b id="pm-min">' + today.minutes + ' 分钟</b></div>' +
              '<div class="tool-kv"><span>当前阶段</span><b id="pm-stage">专注</b></div></div>' +
            '<div class="m-hint">提示：按 Esc 切回伪装时不会弹窗，但计时会自动暂停，回来再继续。</div>' +
          '</div>' +
        '</div>';
      var CIRC = 2 * Math.PI * 94;
      function render() {
        w.querySelector('#pm-time').textContent = ctx.fmtTime(remain);
        w.querySelector('#pm-ring').setAttribute('stroke-dashoffset', CIRC * (1 - remain / total));
        w.querySelector('#pm-ring').setAttribute('stroke', mode === 'focus' ? '#ef4444' : '#22c55e');
        w.querySelector('#pm-mode').textContent = mode === 'focus' ? '专注时间' : mode === 'short' ? '短休息' : '长休息';
        w.querySelector('#pm-stage').textContent = mode === 'focus' ? '专注' : '休息';
        w.querySelector('#pm-toggle').textContent = running ? '暂停' : '开始';
        w.querySelector('#pm-done').textContent = today.done + ' 🍅';
        w.querySelector('#pm-min').textContent = today.minutes + ' 分钟';
      }
      function stop() { running = false; if (timer) { clearInterval(timer); timer = null; } render(); }
      function tick() {
        remain = Math.max(0, Math.round((endAt - Date.now()) / 1000));
        if (remain <= 0) {
          stop(); ctx.audio.alarm();
          if (mode === 'focus') {
            today.done++; today.minutes += cfg.focus;
            ctx.save(key, today);
            ctx.toast('🍅 完成一个番茄！休息一下吧');
            setMode(today.done % 4 === 0 ? 'long' : 'short');
          } else {
            ctx.toast('休息结束，继续开工～');
            setMode('focus');
          }
        }
        render();
      }
      function setMode(m) {
        mode = m; total = cfg[m === 'focus' ? 'focus' : m === 'short' ? 'short' : 'long'] * 60;
        remain = total; render();
      }
      w.querySelector('#pm-toggle').addEventListener('click', function () {
        if (running) { stop(); return; }
        running = true; endAt = Date.now() + remain * 1000;
        timer = setInterval(tick, 500); render();
      });
      w.querySelector('#pm-reset').addEventListener('click', function () { stop(); remain = total; render(); });
      w.querySelector('#pm-skip').addEventListener('click', function () {
        stop(); setMode(mode === 'focus' ? 'short' : 'focus');
      });
      w.querySelector('#pm-save').addEventListener('click', function () {
        cfg = {
          focus: M.util.clamp(+w.querySelector('#pm-f').value || 25, 1, 120),
          short: M.util.clamp(+w.querySelector('#pm-s').value || 5, 1, 60),
          long: M.util.clamp(+w.querySelector('#pm-l').value || 15, 1, 60)
        };
        ctx.save('pomodoro:cfg', cfg); stop(); setMode('focus'); ctx.toast('时长设置已保存');
      });
      setMode('focus');
      return stop;
    }
  });
})(window.Moyu);
