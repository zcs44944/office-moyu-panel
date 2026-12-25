/* 打砖块：挡板/球物理反弹、多关、生命与最高分 */
(function (M) {
  'use strict';
  M.addCss('breakout', `.bo-canvas{background:#0b1220;border:2px solid #334155;border-radius:5px;display:block;cursor:none}`);
  var W = 420, H = 320, PW = 76, PH = 9, R = 5;
  var COLORS = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8'];
  M.registerGame({
    id: 'breakout', name: '打砖块', icon: '🧨', desc: '经典弹球消砖，解压向',
    mount: function (parent, ctx) {
      var saver = ctx.gameSave('breakout'), saved = saver.load();
      var best = ctx.load('breakout:best', 0);
      var sh = M.gameShell(parent,
        '<div class="m-row"><span>得分 <b data-score>0</b></span><span>关卡 <b data-level>1</b></span><span>生命 <b data-life>♥♥♥</b></span><span>最高 <b data-best>' + best + '</b></span></div>' +
        '<div class="m-row"><button class="m-btn sm" id="bo-pause">暂停</button><button class="m-btn sm" id="bo-restart">重开</button></div>',
        '鼠标移动或 ← → 控制挡板 · 空格发射/暂停 · 清空砖块进入下一关');
      var canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; canvas.className = 'bo-canvas';
      sh.board.appendChild(canvas);
      var g = canvas.getContext('2d');
      var paddle, ball, bricks, score, life, level, paused, dead, launched, raf, keys = {};
      function snapshot() {
        return { paddle: paddle, ball: ball, bricks: bricks, score: score, life: life, level: level, paused: paused, dead: dead, launched: launched };
      }

      function buildBricks() {
        var arr = [];
        for (var r = 0; r < 5; r++) for (var c = 0; c < 8; c++) {
          arr.push({ x: 18 + c * 48, y: 32 + r * 20, w: 44, h: 15, hp: level > 1 && r < 2 ? 2 : 1, c: COLORS[r] });
        }
        return arr;
      }
      function resetBall() {
        paddle = { x: W / 2 - PW / 2, y: H - 22 };
        ball = { x: W / 2, y: paddle.y - R - 1, vx: 0, vy: 0 };
        launched = false;
      }
      function updateHud() {
        sh.hud.querySelector('[data-score]').textContent = score;
        sh.hud.querySelector('[data-level]').textContent = level;
        sh.hud.querySelector('[data-life]').textContent = '♥'.repeat(Math.max(0, life));
        sh.hud.querySelector('[data-best]').textContent = best;
      }
      function draw() {
        g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
        bricks.forEach(function (b) {
          if (b.hp <= 0) return;
          g.fillStyle = b.c; g.fillRect(b.x, b.y, b.w, b.h);
          if (b.hp > 1) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(b.x + 3, b.y + 3, b.w - 6, 2); }
        });
        g.fillStyle = '#e2e8f0'; g.fillRect(paddle.x, paddle.y, PW, PH);
        g.beginPath(); g.arc(ball.x, ball.y, R, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
        if (!launched || paused || dead) {
          g.fillStyle = 'rgba(11,18,32,.78)'; g.fillRect(0, 0, W, H);
          g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 20px sans-serif';
          g.fillText(dead ? '游戏结束' : paused ? '已暂停' : (level > 1 ? '第 ' + level + ' 关' : '打砖块'), W / 2, H / 2 - 6);
          g.font = '13px sans-serif'; g.fillStyle = '#cbd5e1';
          g.fillText(dead ? '点击重开' : '按空格或点击画面发射', W / 2, H / 2 + 20);
        }
      }
      function launch() {
        if (dead) return;
        if (paused) { paused = false; draw(); return; }
        if (!launched) {
          launched = true;
          var sp = 3.1 + (level - 1) * 0.35;
          ball.vx = (Math.random() < .5 ? -1 : 1) * sp * 0.7;
          ball.vy = -sp;
        }
        saver.save(snapshot());
      }
      function step() {
        if (paused || dead) return;
        if (keys.left) paddle.x = Math.max(0, paddle.x - 5.5);
        if (keys.right) paddle.x = Math.min(W - PW, paddle.x + 5.5);
        if (!launched) { ball.x = paddle.x + PW / 2; ball.y = paddle.y - R - 1; draw(); return; }
        ball.x += ball.vx; ball.y += ball.vy;
        if (ball.x < R || ball.x > W - R) { ball.vx = -ball.vx; ball.x = M.util.clamp(ball.x, R, W - R); }
        if (ball.y < R) { ball.vy = -ball.vy; ball.y = R; }
        if (ball.vy > 0 && ball.y + R >= paddle.y && ball.y - R <= paddle.y + PH &&
            ball.x >= paddle.x && ball.x <= paddle.x + PW) {
          var hit = (ball.x - (paddle.x + PW / 2)) / (PW / 2);
          var sp = Math.hypot(ball.vx, ball.vy);
          ball.vx = hit * sp * 0.85;
          ball.vy = -Math.sqrt(Math.max(4, sp * sp - ball.vx * ball.vx));
          ball.y = paddle.y - R - 1; ctx.audio.pop();
        }
        bricks.forEach(function (b) {
          if (b.hp <= 0) return;
          if (ball.x + R > b.x && ball.x - R < b.x + b.w && ball.y + R > b.y && ball.y - R < b.y + b.h) {
            b.hp--; ball.vy = -ball.vy; score += 10 * level;
            if (score > best) { best = score; ctx.save('breakout:best', best); }
            ctx.audio.click(); updateHud();
          }
        });
        if (ball.y > H + R) {
          life--; ctx.audio.fail(); updateHud();
          if (life <= 0) { dead = true; } else resetBall();
        }
        if (!bricks.some(function (b) { return b.hp > 0; })) {
          level++; bricks = buildBricks(); ctx.audio.win(); resetBall(); updateHud();
        }
        draw();
        if (launched) saver.save(snapshot());
      }
      function reset() {
        score = 0; life = 3; level = 1; paused = false; dead = false;
        bricks = buildBricks(); resetBall(); updateHud();
        sh.hud.querySelector('#bo-pause').textContent = '暂停'; draw(); saver.save(snapshot());
      }
      function onKey(e) {
        var k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') keys.left = true;
        if (k === 'arrowright' || k === 'd') keys.right = true;
        if (k === ' ') { e.preventDefault(); launch(); }
        if (k === 'p') { paused = !paused; sh.hud.querySelector('#bo-pause').textContent = paused ? '继续' : '暂停'; draw(); saver.save(snapshot()); }
      }
      function onKeyUp(e) {
        var k = e.key.toLowerCase();
        if (k === 'arrowleft' || k === 'a') keys.left = false;
        if (k === 'arrowright' || k === 'd') keys.right = false;
      }
      function onMouse(e) {
        var rect = canvas.getBoundingClientRect();
        var x = (e.clientX - rect.left) * W / rect.width;
        paddle.x = M.util.clamp(x - PW / 2, 0, W - PW);
        if (!launched) ball.x = paddle.x + PW / 2;
      }
      document.addEventListener('keydown', onKey);
      document.addEventListener('keyup', onKeyUp);
      canvas.addEventListener('mousemove', onMouse);
      canvas.addEventListener('click', function () { if (dead) reset(); else launch(); });
      sh.hud.querySelector('#bo-pause').addEventListener('click', function () {
        paused = !paused; this.textContent = paused ? '继续' : '暂停'; draw(); saver.save(snapshot());
      });
      sh.hud.querySelector('#bo-restart').addEventListener('click', reset);
      if (saved && Array.isArray(saved.bricks) && saved.paddle && saved.ball) {
        paddle = saved.paddle; ball = saved.ball; bricks = saved.bricks;
        score = saved.score || 0; life = saved.life || 0; level = saved.level || 1;
        paused = !!saved.paused; dead = !!saved.dead; launched = !!saved.launched;
        sh.hud.querySelector('#bo-pause').textContent = paused ? '继续' : '暂停';
        updateHud(); draw();
      } else reset();
      raf = requestAnimationFrame(function loop() { raf = requestAnimationFrame(loop); step(); });
      return function () {
        saver.flush(); cancelAnimationFrame(raf);
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('keyup', onKeyUp);
      };
    }
  });
})(window.Moyu);
