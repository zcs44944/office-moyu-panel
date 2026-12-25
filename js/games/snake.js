/* 贪吃蛇：Canvas 实现，方向键/WASD、暂停、穿墙开关、速度档位 */
(function (M) {
  'use strict';
  M.addCss('snake', `.sn-canvas{background:#0f172a;border:2px solid #334155;border-radius:6px;display:block}`);
  var SIZE = 18, CELL = 20;
  M.registerGame({
    id: 'snake', name: '贪吃蛇', icon: '🐍', desc: '经典贪吃蛇，支持穿墙与速度调节',
    mount: function (parent, ctx) {
      var saver = ctx.gameSave('snake'), saved = saver.load();
      var speed = 130, wrap = false, snake = [], dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
      var food = null, score = 0, best = ctx.load('snake:best', 0), paused = false, dead = false;
      var raf = null, last = 0, acc = 0;
      function snapshot() {
        return { snake: snake, dir: dir, nextDir: nextDir, food: food, score: score, speed: speed, wrap: wrap, paused: paused, dead: dead };
      }
      var sh = M.gameShell(parent,
        '<div class="m-row"><span>得分 <b data-score>0</b></span><span>最高 <b data-best>' + best + '</b></span></div>' +
        '<div class="m-row"><select class="m-select sm" id="sn-speed"><option value="190">慢</option><option value="130" selected>中</option><option value="85">快</option></select>' +
        '<button class="m-btn sm" id="sn-wrap">穿墙：关</button><button class="m-btn sm" id="sn-pause">暂停</button><button class="m-btn sm" id="sn-restart">重开</button></div>',
        '方向键 / WASD 控制 · 空格暂停 · R 重开');
      var canvas = document.createElement('canvas');
      canvas.width = SIZE * CELL; canvas.height = SIZE * CELL; canvas.className = 'sn-canvas';
      sh.board.appendChild(canvas);
      var g = canvas.getContext('2d');

      function placeFood() {
        for (var i = 0; i < 500; i++) {
          var f = { x: ctx.rand(0, SIZE - 1), y: ctx.rand(0, SIZE - 1) };
          if (!snake.some(function (s) { return s.x === f.x && s.y === f.y; })) return f;
        }
        return { x: 0, y: 0 };
      }
      function syncHud() {
        sh.hud.querySelector('[data-score]').textContent = score;
        sh.hud.querySelector('#sn-speed').value = String(speed);
        sh.hud.querySelector('#sn-wrap').textContent = '穿墙：' + (wrap ? '开' : '关');
      }
      function reset() {
        snake = [{ x: 8, y: 9 }, { x: 7, y: 9 }, { x: 6, y: 9 }];
        dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
        food = placeFood(); score = 0; paused = false; dead = false; acc = 0; last = 0;
        syncHud(); draw(); saver.save(snapshot());
      }
      function step() {
        dir = nextDir;
        var head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (wrap) { head.x = (head.x + SIZE) % SIZE; head.y = (head.y + SIZE) % SIZE; }
        else if (head.x < 0 || head.y < 0 || head.x >= SIZE || head.y >= SIZE) return die();
        var ate = head.x === food.x && head.y === food.y;
        var body = ate ? snake : snake.slice(0, -1);
        if (body.some(function (s) { return s.x === head.x && s.y === head.y; })) return die();
        snake.unshift(head);
        if (ate) {
          score += 10; ctx.audio.pop();
          if (score > best) { best = score; ctx.save('snake:best', best); sh.hud.querySelector('[data-best]').textContent = best; }
          food = placeFood();
          sh.hud.querySelector('[data-score]').textContent = score;
        }
        saver.save(snapshot());
      }
      function die() {
        dead = true; ctx.audio.fail(); draw(); saver.save(snapshot());
      }
      function draw() {
        g.fillStyle = '#0f172a'; g.fillRect(0, 0, canvas.width, canvas.height);
        g.strokeStyle = 'rgba(148,163,184,.07)';
        for (var i = 1; i < SIZE; i++) {
          g.beginPath(); g.moveTo(i * CELL, 0); g.lineTo(i * CELL, canvas.height); g.stroke();
          g.beginPath(); g.moveTo(0, i * CELL); g.lineTo(canvas.width, i * CELL); g.stroke();
        }
        g.fillStyle = '#ef4444';
        g.beginPath(); g.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * .36, 0, Math.PI * 2); g.fill();
        snake.forEach(function (s, i) {
          g.fillStyle = i === 0 ? '#4ade80' : (i % 2 ? '#22c55e' : '#16a34a');
          g.fillRect(s.x * CELL + 1, s.y * CELL + 1, CELL - 2, CELL - 2);
        });
        if (dead || paused) {
          g.fillStyle = 'rgba(15,23,42,.78)'; g.fillRect(0, 0, canvas.width, canvas.height);
          g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 22px sans-serif';
          g.fillText(dead ? '游戏结束' : '已暂停', canvas.width / 2, canvas.height / 2 - 6);
          g.font = '13px sans-serif'; g.fillStyle = '#cbd5e1';
          g.fillText(dead ? '按 R 或点击重开' : '按空格继续', canvas.width / 2, canvas.height / 2 + 22);
        }
      }
      function loop(t) {
        raf = requestAnimationFrame(loop);
        if (!last) last = t;
        var dt = Math.min(200, t - last); last = t;
        if (paused || dead) return;
        acc += dt;
        if (acc >= speed) { acc -= speed; step(); draw(); }
      }
      function onKey(e) {
        var k = e.key.toLowerCase();
        var map = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
        if (map[k]) {
          e.preventDefault();
          var n = map[k];
          if (n[0] !== -dir.x || n[1] !== -dir.y) nextDir = { x: n[0], y: n[1] };
        } else if (k === ' ') { e.preventDefault(); paused = !paused; draw(); saver.save(snapshot()); }
        else if (k === 'r') { reset(); }
      }
      document.addEventListener('keydown', onKey);
      sh.hud.querySelector('#sn-speed').addEventListener('change', function (e) { speed = +e.target.value; saver.save(snapshot()); });
      sh.hud.querySelector('#sn-wrap').addEventListener('click', function (e) {
        wrap = !wrap; e.target.textContent = '穿墙：' + (wrap ? '开' : '关'); saver.save(snapshot());
      });
      sh.hud.querySelector('#sn-pause').addEventListener('click', function () { paused = !paused; draw(); saver.save(snapshot()); });
      sh.hud.querySelector('#sn-restart').addEventListener('click', reset);
      if (saved && Array.isArray(saved.snake) && saved.snake.length && saved.food) {
        snake = saved.snake; dir = saved.dir || dir; nextDir = saved.nextDir || dir;
        food = saved.food; score = saved.score || 0; speed = saved.speed || 130;
        wrap = !!saved.wrap; paused = !!saved.paused; dead = !!saved.dead;
        syncHud(); draw();
      } else reset();
      raf = requestAnimationFrame(loop);
      return function () { saver.flush(); cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); };
    }
  });
})(window.Moyu);
