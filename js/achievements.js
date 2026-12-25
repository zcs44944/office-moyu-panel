/* 摸鱼成就与等级：纯本地记录，静默解锁，不弹窗不联网 */
(function (M) {
  'use strict';
  var esc = M.util.esc;
  var K = { unlocked: 'ach:unlocked', counters: 'ach:counters', games: 'ach:games', tools: 'ach:tools', masks: 'ach:masks', seen: 'ach:seen' };
  var LEVELS = [
    { min: 0, name: '工位实习生' }, { min: 1, name: '摸鱼新兵' }, { min: 3, name: '带薪划水员' },
    { min: 6, name: '工位隐身者' }, { min: 9, name: '影帝接班人' }, { min: 12, name: '摸鱼宗师' }
  ];
  var LIST = [
    { id: 'first-escape', icon: '🛡', name: '初次隐身', desc: '完成第一次一键保命' },
    { id: 'first-play', icon: '🎮', name: '摸鱼启动', desc: '打开第一款小游戏' },
    { id: 'first-tool', icon: '🧰', name: '工具人自救', desc: '打开第一个实用工具' },
    { id: 'escape-10', icon: '🎭', name: '影帝接班人', desc: '累计保命 10 次' },
    { id: 'export-5', icon: '📤', name: '报表制造业从业者', desc: '触发 5 次模拟导出' },
    { id: 'moyu-30', icon: '☕', name: '带薪休息专员', desc: '累计摸鱼 30 分钟' },
    { id: 'moyu-120', icon: '⏳', name: '时间管理大师', desc: '累计摸鱼 2 小时' },
    { id: 'streak-3', icon: '📅', name: '持之以恒', desc: '连续 3 天有摸鱼记录' },
    { id: 'masks-all', icon: '🎩', name: '全场景伪装者', desc: '体验全部 7 套伪装壳' },
    { id: 'games-all', icon: '🏆', name: '游戏厅常客', desc: '玩过全部 9 款游戏' },
    { id: 'win-spider', icon: '🕷️', name: '八套收官', desc: '通关一局蜘蛛纸牌' },
    { id: 'win-mines', icon: '💣', name: '排雷专家', desc: '赢下一局扫雷' },
    { id: 'win-2048', icon: '🔢', name: '2048 达成', desc: '合成出 2048' },
    { id: 'konami', icon: '👔', name: '老板来了', desc: '触发一次 Konami 彩蛋' }
  ];
  function state() {
    return {
      unlocked: M.storage.get(K.unlocked, {}),
      counters: M.storage.get(K.counters, { escapes: 0, exports: 0, wins: {} }),
      games: M.storage.get(K.games, []),
      tools: M.storage.get(K.tools, []),
      masks: M.storage.get(K.masks, [])
    };
  }
  function check() {
    var s = state(), u = s.unlocked, c = s.counters, fresh = [];
    var stats = M.store.stats || {}, keys = Object.keys(stats).filter(function (k) { return stats[k] > 0; }).sort();
    var total = M.store.totalSeconds || 0;
    var streak = 0;
    if (keys.length) {
      var d = new Date(keys[keys.length - 1] + 'T00:00:00');
      for (var i = keys.length - 1; i >= 0; i--) {
        var expect = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        if (keys[i] !== expect) break;
        streak++; d.setDate(d.getDate() - 1);
      }
    }
    function pass(id, ok) { if (ok && !u[id]) { u[id] = Date.now(); fresh.push(id); } }
    pass('first-escape', c.escapes >= 1);
    pass('first-play', s.games.length >= 1);
    pass('first-tool', s.tools.length >= 1);
    pass('escape-10', c.escapes >= 10);
    pass('export-5', c.exports >= 5);
    pass('moyu-30', total >= 30 * 60);
    pass('moyu-120', total >= 120 * 60);
    pass('streak-3', streak >= 3);
    pass('masks-all', s.masks.length >= Object.keys(M.masks).length);
    pass('games-all', s.games.length >= M.games.length);
    pass('win-spider', (c.wins.spider || 0) >= 1);
    pass('win-mines', (c.wins.minesweeper || 0) >= 1);
    pass('win-2048', (c.wins['2048'] || 0) >= 1);
    pass('konami', (c.konami || 0) >= 1);
    if (fresh.length) {
      M.storage.set(K.unlocked, u);
      M.bus.emit('achievement', fresh);
    }
    return fresh;
  }
  function record(type, payload) {
    var s = state(), c = s.counters;
    if (type === 'escape') c.escapes = (c.escapes || 0) + 1;
    else if (type === 'export') c.exports = (c.exports || 0) + 1;
    else if (type === 'konami') c.konami = (c.konami || 0) + 1;
    else if (type === 'win') { c.wins = c.wins || {}; c.wins[payload] = (c.wins[payload] || 0) + 1; }
    else if (type === 'open:games' && s.games.indexOf(payload) < 0) s.games.push(payload);
    else if (type === 'open:tools' && s.tools.indexOf(payload) < 0) s.tools.push(payload);
    else if (type === 'mask' && s.masks.indexOf(payload) < 0) s.masks.push(payload);
    M.storage.set(K.counters, c);
    M.storage.set(K.games, s.games);
    M.storage.set(K.tools, s.tools);
    M.storage.set(K.masks, s.masks);
    return check();
  }
  function levelOf(count) {
    var lv = LEVELS[0], idx = 0;
    LEVELS.forEach(function (l, i) { if (count >= l.min) { lv = l; idx = i; } });
    return { level: idx + 1, name: lv.name, next: LEVELS[idx + 1] || null };
  }
  function render() {
    check();
    var s = state(), u = s.unlocked, count = LIST.filter(function (a) { return !!u[a.id]; }).length;
    var lv = levelOf(count);
    var pct = Math.round(count / LIST.length * 100);
    var html = '<div class="m-card" style="margin-bottom:12px"><div class="m-row">' +
      '<div><div class="m-label">摸鱼等级</div><div style="font-size:19px;font-weight:700;margin-top:2px">Lv.' + lv.level + ' · ' + lv.name + '</div></div>' +
      '<div style="margin-left:auto;text-align:right"><div class="m-label">成就进度</div><div class="m-stat" style="font-size:19px">' + count + ' / ' + LIST.length + '</div></div>' +
      '</div><div class="fe-bar" style="margin-top:10px"><i style="width:' + pct + '%"></i></div>' +
      '<div class="m-hint" style="margin-top:6px">' + (lv.next ? ('再解锁 ' + (lv.next.min - count) + ' 个成就晋级「' + lv.next.name + '」') : '已达最高等级，摸鱼界天花板 🏆') + '</div></div>' +
      '<div class="m-card" style="margin-bottom:12px"><b>🏅 成就徽章</b><div class="ach-grid" style="margin-top:10px">' +
      LIST.map(function (a) {
        var got = !!u[a.id];
        return '<div class="ach-item' + (got ? ' got' : '') + '" title="' + esc(a.desc) + '">' +
          '<div class="ach-icon">' + (got ? a.icon : '🔒') + '</div>' +
          '<div class="ach-name">' + esc(a.name) + '</div>' +
          '<div class="ach-desc">' + esc(a.desc) + '</div></div>';
      }).join('') + '</div></div>';
    return html;
  }
  function pending() {
    var u = M.storage.get(K.unlocked, {}), seen = M.storage.get(K.seen, []);
    return Object.keys(u).filter(function (id) { return seen.indexOf(id) < 0; });
  }
  function markSeen() { M.storage.set(K.seen, Object.keys(M.storage.get(K.unlocked, {}))); }
  M.achievements = { list: LIST, record: record, check: check, render: render, levelOf: levelOf, pending: pending, markSeen: markSeen };
  M.recordActivity = record;
})(window.Moyu);
