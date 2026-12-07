      (() => {
        document.documentElement.classList.add('js');

        // --- Pfade: auf github.io liegt die Seite in einem Unterordner (/<repo>/) ----------
        const parts = location.pathname.split('/').filter(Boolean);
        const base = location.hostname.endsWith('github.io') && parts.length ? `/${parts[0]}/` : '/';
        document.querySelectorAll('[data-home]').forEach((a) => {
          a.href = base + (a.dataset.home || '');
        });

        // --- gesuchte Adresse im Terminal anzeigen (nur als Text, nie als HTML) -----------
        let wanted = location.pathname;
        try { wanted = decodeURIComponent(wanted); } catch (e) { /* kaputte Kodierung: roh anzeigen */ }
        if (base !== '/' && wanted.startsWith(base)) wanted = '/' + wanted.slice(base.length);
        if (wanted.length > 60) wanted = wanted.slice(0, 57) + '...';
        document.querySelectorAll('[data-path]').forEach((el) => { el.textContent = wanted || '/'; });

        // --- Terminal-Zeilen nacheinander einblenden (nicht bei reduzierter Bewegung) -----
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduce) {
          const lines = [...document.querySelectorAll('.terminal-body .line')];
          lines.forEach((l) => l.classList.add('pending'));
          lines.forEach((l, i) => setTimeout(() => l.classList.remove('pending'), 250 + i * 380));
        }

        // --- Grüße an alle, die die Konsole öffnen ----------------------------------------
        console.log(
          '%c SF_ %c 404 – aber du hast die Konsole gefunden. Respekt.\n' +
          'Lust auf ein Projekt oder ein Training? → info@surenfrey.de',
          'background:#ccff00;color:#0a0a0a;font-weight:700;padding:2px 6px;border-radius:4px',
          'color:inherit'
        );

        // --- Bug-Jagd ---------------------------------------------------------------------
        const canvas = document.getElementById('board');
        const ctx = canvas.getContext('2d');
        const scoreEl = document.getElementById('score');
        const bestEl = document.getElementById('best');
        const messageEl = document.getElementById('message');
        const toggle = document.getElementById('toggle');

        const N = 20; // Felder pro Seite
        const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
        const KEYS = {
          ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
          w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
        };
        const QUIPS = [
          '10 Kniebeugen, dann Revanche?',
          '30 Sekunden Plank – und nochmal!',
          'Kurze Trinkpause, dann geht es weiter.',
          'Kurz durchatmen, dann noch mal.',
          'Das war das Aufwärmen. Die nächste Runde wird besser.',
        ];

        let snake, dir, queue, bug, score = 0, best = 0, state = 'idle', timer = null, speed;
        let cell = 22;

        const resize = () => {
          const dpr = window.devicePixelRatio || 1;
          const size = canvas.getBoundingClientRect().width || 440;
          canvas.width = Math.round(size * dpr);
          canvas.height = Math.round(size * dpr);
          cell = canvas.width / N;
          draw();
        };

        const freeCell = () => {
          let p;
          do { p = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; }
          while (snake.some(([x, y]) => x === p[0] && y === p[1]));
          return p;
        };

        const reset = () => {
          snake = [[8, 10], [7, 10], [6, 10], [5, 10]];
          dir = 'right';
          queue = [];
          bug = freeCell();
          score = 0;
          speed = 140;
          scoreEl.textContent = '0';
        };

        const setState = (next) => {
          state = next;
          toggle.textContent = { idle: 'Spiel starten', running: 'Pause', paused: 'Weiter', over: 'Nochmal spielen' }[next];
          clearInterval(timer);
          if (next === 'running') timer = setInterval(step, speed);
          draw();
        };

        const turn = (next) => {
          if (state !== 'running') return;
          const last = queue.length ? queue[queue.length - 1] : dir;
          const [lx, ly] = DIRS[last];
          const [nx, ny] = DIRS[next];
          if (next === last || (lx === -nx && ly === -ny)) return; // keine Kehrtwende
          if (queue.length < 2) queue.push(next);
        };

        const step = () => {
          if (queue.length) dir = queue.shift();
          const [dx, dy] = DIRS[dir];
          const head = [snake[0][0] + dx, snake[0][1] + dy];
          const hitWall = head[0] < 0 || head[1] < 0 || head[0] >= N || head[1] >= N;
          const hitSelf = snake.slice(0, -1).some(([x, y]) => x === head[0] && y === head[1]);
          if (hitWall || hitSelf) {
            best = Math.max(best, score);
            bestEl.textContent = String(best);
            messageEl.textContent = `Game over – ${score} ${score === 1 ? 'Bug' : 'Bugs'} gefixt. ${QUIPS[Math.floor(Math.random() * QUIPS.length)]}`;
            setState('over');
            return;
          }
          snake.unshift(head);
          if (head[0] === bug[0] && head[1] === bug[1]) {
            score += 1;
            scoreEl.textContent = String(score);
            bug = freeCell();
            speed = Math.max(70, speed - 4); // wird schneller
            clearInterval(timer);
            timer = setInterval(step, speed);
          } else {
            snake.pop();
          }
          draw();
        };

        const drawBug = (gx, gy) => {
          const cx = (gx + 0.5) * cell;
          const cy = (gy + 0.5) * cell;
          const r = cell * 0.28;
          ctx.strokeStyle = '#ff7a7a';
          ctx.lineWidth = Math.max(1, cell * 0.07);
          ctx.lineCap = 'round';
          for (const s of [-1, 1]) {
            for (const o of [-0.5, 0, 0.5]) {
              ctx.beginPath();
              ctx.moveTo(cx + s * r * 0.6, cy + o * r);
              ctx.lineTo(cx + s * r * 1.5, cy + o * r * 1.6);
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(cx + s * r * 0.3, cy - r * 0.9);
            ctx.lineTo(cx + s * r * 0.8, cy - r * 1.6);
            ctx.stroke();
          }
          ctx.fillStyle = '#ff7a7a';
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 0.75, r, 0, 0, Math.PI * 2);
          ctx.fill();
        };

        const roundRect = (x, y, w, h, rad) => {
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(x, y, w, h, rad) : ctx.rect(x, y, w, h);
          ctx.fill();
        };

        function draw() {
          if (!snake) reset();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          // Raster
          ctx.fillStyle = '#1c1c22';
          for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
            if ((x + y) % 2) ctx.fillRect(x * cell, y * cell, cell, cell);
          }
          drawBug(bug[0], bug[1]);
          // Schlange
          snake.forEach(([x, y], i) => {
            ctx.fillStyle = i === 0 ? '#ccff00' : i % 2 ? '#b3e600' : '#a3d100';
            const pad = cell * 0.08;
            roundRect(x * cell + pad, y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.25);
          });
          // Augen
          const [hx, hy] = snake[0];
          const [dx, dy] = DIRS[dir];
          ctx.fillStyle = '#0a0a0a';
          for (const s of [-1, 1]) {
            const ex = (hx + 0.5 + dx * 0.18 + dy * s * 0.2) * cell;
            const ey = (hy + 0.5 + dy * 0.18 + dx * s * 0.2) * cell;
            ctx.beginPath();
            ctx.arc(ex, ey, cell * 0.08, 0, Math.PI * 2);
            ctx.fill();
          }
          // Hinweise auf dem Spielfeld
          if (state !== 'running') {
            ctx.fillStyle = 'rgba(11, 11, 15, 0.72)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#e4e4e7';
            ctx.textAlign = 'center';
            ctx.font = `700 ${cell * 1.1}px ui-monospace, Menlo, monospace`;
            const label = { idle: '> bug-jagd.exe', paused: '|| Pause', over: 'Game over' }[state];
            ctx.fillText(label, canvas.width / 2, canvas.height / 2);
          }
        }

        toggle.addEventListener('click', () => {
          if (state === 'running') { setState('paused'); messageEl.textContent = 'Pause.'; return; }
          if (state === 'idle' || state === 'over') reset();
          messageEl.textContent = '';
          setState('running');
          canvas.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
        });

        document.querySelectorAll('.pad button').forEach((b) => {
          b.addEventListener('click', () => turn(b.dataset.dir));
        });

        document.addEventListener('keydown', (e) => {
          if (state !== 'running' && state !== 'paused') return;
          if (KEYS[e.key]) {
            e.preventDefault(); // Seite nicht scrollen, solange gespielt wird
            turn(KEYS[e.key]);
          } else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
            e.preventDefault();
            toggle.click();
          }
        });

        // Wischen auf dem Spielfeld
        let touchStart = null;
        canvas.addEventListener('touchstart', (e) => { touchStart = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
        canvas.addEventListener('touchend', (e) => {
          if (!touchStart) return;
          const dx = e.changedTouches[0].clientX - touchStart[0];
          const dy = e.changedTouches[0].clientY - touchStart[1];
          touchStart = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
          turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
        });

        // Tab im Hintergrund: automatisch pausieren
        document.addEventListener('visibilitychange', () => {
          if (document.hidden && state === 'running') { setState('paused'); messageEl.textContent = 'Pause.'; }
        });

        window.addEventListener('resize', resize);
        reset();
        resize();
      })();
