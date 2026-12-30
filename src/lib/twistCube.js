import { angle, faces, fresh, inverse, rot, scramble, solved, turn, vec } from './twist.js';

// Draws the puzzle on a 480 × 370 logical canvas and runs the timer. React
// renders the surrounding markup once; this updates it directly so the clock
// never causes a re-render. Everything it registers is tied to `signal`.
const BEST_KEY = 'raza-twist-v1';
const modelColors = { F: '#353937', U: '#fffcf1', R: '#ff5825', D: '#f8c447', B: '#477bc1', L: '#48a48b' };

export function mountCube(el, signal) {
    const cv = el.canvas;
    const ctx = cv.getContext('2d');
    const listen = (target, name, f) => target.addEventListener(name, f, { signal });
    let autoStart = null;
    let autoIndex = 0;
    let yaw = -0.66;
    let pitch = 0.5;
    let blocks = fresh();
    let regions = [];
    let drag = null;
    let active = null;
    let pending = [];
    let hist = [];
    let sequence = [];
    let mode = 'ready';
    let started = 0;
    let elapsed = 0;
    let moves = 0;
    let best = 0;
    let frame = 0;
    let eligible = true;
    const alt = matchMedia('(prefers-reduced-motion: reduce)');
    try {
        best = Number(localStorage.getItem(BEST_KEY)) || 0;
    } catch {
        /* storage unavailable: the best just isn't kept */
    }
    const clock = (ms) => (ms / 1000).toFixed(2);
    const cam = (p) => rot(rot(p, 1, yaw), 0, pitch);
    const dot = (a, b) => a.map((v, i) => v + b[i]);
    const mul = (p, m) => p.map((v) => v * m);
    const project = (p) => [240 + p[0] * 68, 185 - p[1] * 68];

    function draw() {
        const ratio = cv.width / 480;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, 480, 370);
        const inks = getComputedStyle(cv);
        const ink = inks.getPropertyValue('--ink').trim();
        const orange = inks.getPropertyValue('--hot').trim();
        ctx.save();
        ctx.strokeStyle = ink;
        ctx.globalAlpha = 0.26;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 5]);
        for (const r of [174, 188]) {
            ctx.beginPath();
            ctx.ellipse(240, 185, r * 1.1, r * 0.84, -0.36, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.setLineDash([]);
        for (const x of [24, 456])
            for (const y of [34, 336]) {
                ctx.beginPath();
                ctx.moveTo(x - 6, y);
                ctx.lineTo(x + 6, y);
                ctx.moveTo(x, y - 6);
                ctx.lineTo(x, y + 6);
                ctx.stroke();
            }
        ctx.restore();
        ctx.fillStyle = orange;
        ctx.beginPath();
        ctx.arc(43, 248, 3.4, 0, 2 * Math.PI);
        ctx.fill();
        const parts = [];
        for (const b of blocks) {
            const spin = active && b.p[active.a] === active.k ? (p) => rot(p, active.a, active.t) : (p) => p;
            const view = (p) => cam(spin(p));
            for (const s of b.s) {
                const n = view(s.n);
                if (n[2] < 0.001) continue;
                if (!s.color && !active) continue;
                const a = s.n.findIndex(Boolean);
                const center = dot(b.p, mul(s.n, 0.5));
                const mid = view(center);
                const basis = [vec((a + 1) % 3), vec((a + 2) % 3)];
                const [x0, y0] = project(mid);
                const du = view(basis[0]);
                const dv = view(basis[1]);
                const coords = (u, v) => [x0 + 68 * (du[0] * u + dv[0] * v), y0 - 68 * (du[1] * u + dv[1] * v)];
                const face = s.color ? Object.keys(faces).find((f) => s.n[faces[f][0]] === faces[f][1]) : null;
                parts.push({ z: mid[2], center: project(mid), face, coords, color: s.color, normal: n, isCenter: b.p.filter(Boolean).length === 1 });
            }
        }
        regions = [];
        parts.sort((a, b) => a.z - b.z);
        for (const { coords, color, center, normal, face, isCenter } of parts) {
            const quad = (w) => {
                const path = new Path2D();
                for (const [x, y] of [[-w, -w], [w, -w], [w, w], [-w, w]]) path.lineTo(...coords(x, y));
                path.closePath();
                return path;
            };
            const base = quad(0.501);
            ctx.fillStyle = '#171915';
            ctx.strokeStyle = '#171915';
            ctx.lineWidth = 1.1;
            ctx.fill(base);
            ctx.stroke(base);
            if (!color) continue;
            regions.push({ base, face });
            const panel = quad(0.425);
            ctx.lineJoin = 'round';
            ctx.lineWidth = 6;
            ctx.fillStyle = ctx.strokeStyle = modelColors[color];
            ctx.fill(panel);
            ctx.stroke(panel);
            ctx.save();
            ctx.clip(panel);
            ctx.fillStyle = color === 'F' ? '#fff' : '#141512';
            ctx.globalAlpha = color === 'F' ? 0.26 : 0.2;
            for (let y = -8; y <= 8; y++)
                for (let x = -8; x <= 8; x++) {
                    const [px, py] = coords((x + (y % 2) * 0.5) / 19, y / 19);
                    ctx.fillRect(px, py, 1.15, 1.15);
                }
            ctx.restore();
            if (isCenter && normal[2] > 0.2) {
                ctx.fillStyle = ['F', 'B'].includes(color) ? '#fffdf4' : '#161814';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.font = 'bold 17px monospace';
                ctx.fillText(face, center[0], center[1]);
            }
        }
    }

    const w = Math.round(480 * Math.max(1.5, Math.min(devicePixelRatio, 2.5)));
    cv.width = w;
    cv.height = Math.round((w * 370) / 480);
    draw();
    // The theme toggle flips a class on <html>; redraw with the new inks.
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    signal.addEventListener('abort', () => {
        cancelAnimationFrame(frame);
        frame = 0;
        observer.disconnect();
    });

    const msg = (txt) => {
        el.message.textContent = txt;
    };
    const turnButtons = [...el.turns.querySelectorAll('button')];
    function update() {
        el.time.textContent = clock(elapsed);
        el.moves.textContent = moves;
        el.best.textContent = best ? clock(best) + ' s' : '—';
        el.reverse.disabled = mode === 'auto' || mode === 'finished' || (!hist.length && !pending.length && !active);
        el.undo.disabled = mode === 'auto' || !moves || mode === 'finished' || !!active || !!pending.length;
        el.mix.textContent = sequence.length ? 'New scramble' : 'Scramble';
        el.mixshow.hidden = !sequence.length;
        el.algorithm.textContent = sequence.join(' ');
        for (const b of turnButtons) b.disabled = mode === 'auto' || mode === 'finished';
    }
    function run() {
        if (frame || signal.aborted) return;
        frame = requestAnimationFrame(paint);
    }
    function paint(now) {
        frame = 0;
        if (mode === 'running') {
            elapsed = Math.max(0, now - started);
            el.time.textContent = clock(elapsed);
        }
        if (mode === 'auto') {
            autoStart ??= now;
            const step = alt.matches ? Infinity : (now - autoStart) / 115;
            while ((active || pending.length) && step >= autoIndex + 1) {
                const job = active || pending.shift();
                turn(blocks, job.m);
                hist.pop();
                active = null;
                autoIndex++;
            }
            if (!pending.length && !active) {
                mode = 'ready';
                elapsed = moves = 0;
                sequence = [];
                msg('Back to solved. Try a new scramble.');
                update();
                draw();
                return;
            }
        }
        if (!active && pending.length) {
            const job = pending.shift();
            const [a, k] = faces[job.m[0]];
            active = { ...job, a, k, t: 0, start: mode === 'auto' ? autoStart + 115 * autoIndex : now };
        }
        if (active) {
            const progress = alt.matches ? 1 : Math.min(1, (now - active.start) / (mode === 'auto' ? 115 : pending.length ? 68 : 155));
            active.t = angle(active.m) * (1 - (1 - progress) ** 3);
            if (progress === 1) {
                const { m, undo, at } = active;
                turn(blocks, m);
                if (undo) hist.pop();
                else hist.push(m);
                active = null;
                if (mode === 'running' && solved(blocks)) {
                    // Time the solve from the input that solved it, not from
                    // when its animation finished.
                    moves -= pending.length;
                    pending = [];
                    hist = [];
                    elapsed = Math.max(0, at - started);
                    mode = 'finished';
                    const record = eligible && (!best || elapsed < best);
                    if (record) {
                        best = elapsed;
                        try {
                            localStorage.setItem(BEST_KEY, String(best));
                        } catch {
                            /* storage unavailable */
                        }
                    }
                    msg('Solved in ' + clock(elapsed) + ' s · ' + moves + ' turns' + (record ? ' · New best!' : eligible ? '' : ' · Assisted'));
                } else if (mode === 'practice' && !pending.length && solved(blocks)) {
                    mode = 'ready';
                    moves = 0;
                    hist = [];
                    msg('Solved. Scramble for a timed attempt.');
                }
                update();
            }
            draw();
        }
        if (active || pending.length || mode === 'running') run();
    }
    function add(m, undo = false) {
        if (['finished', 'auto'].includes(mode) || pending.length > 18) return;
        const at = performance.now();
        if (mode === 'inspection') {
            mode = 'running';
            started = at;
            msg('Solving…');
        }
        if (mode === 'ready') {
            mode = 'practice';
            msg('Free play · Scramble to start a timed solve.');
        }
        if (undo) {
            eligible = false;
            moves--;
            msg('Free undo · This attempt won’t count toward your best.');
        } else moves++;
        pending.push({ m, undo, at });
        update();
        run();
    }
    function reset(mix) {
        pending = [];
        active = null;
        blocks = fresh();
        hist = [];
        moves = 0;
        elapsed = 0;
        eligible = true;
        sequence = mix ? scramble() : [];
        mode = mix ? 'inspection' : 'ready';
        for (const m of sequence) {
            turn(blocks, m);
            hist.push(m);
        }
        msg(mix ? 'Inspect the cube. Your first turn starts the clock.' : 'Scramble to race, or try a turn for fun.');
        yaw = -0.66;
        pitch = 0.5;
        update();
        draw();
    }
    const tilt = (dx, dy) => {
        yaw += dx;
        pitch = Math.min(1.48, Math.max(-1.48, pitch + dy));
        draw();
    };

    listen(el.mix, 'click', () => reset(true));
    listen(el.clear, 'click', () => reset(false));
    listen(el.reverse, 'click', () => {
        if (mode === 'auto') return;
        pending = [];
        active = null;
        if (!hist.length) {
            reset(false);
            return;
        }
        mode = 'auto';
        eligible = false;
        autoStart = null;
        autoIndex = 0;
        pending = hist
            .slice()
            .reverse()
            .map((m) => ({ m: inverse(m), undo: true }));
        msg('Replaying your moves in reverse…');
        update();
        run();
    });
    listen(el.undo, 'click', () => {
        if (moves && hist.length && !active && !pending.length) add(inverse(hist.at(-1)), true);
    });
    listen(el.turns, 'click', (e) => {
        const m = e.target.closest('[data-move]')?.dataset.move;
        if (m) add(m);
    });
    listen(el.recenter, 'click', () => {
        yaw = -0.66;
        pitch = 0.5;
        draw();
    });
    listen(cv, 'pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        cv.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, d: 0 };
    });
    listen(cv, 'pointermove', (e) => {
        if (!drag || !e.isPrimary) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        drag.d += Math.hypot(dx, dy);
        drag.x = e.clientX;
        drag.y = e.clientY;
        if (drag.d > 4) tilt(dx * 0.012, -dy * 0.012);
    });
    listen(cv, 'pointerup', (e) => {
        if (!drag || !e.isPrimary) return;
        if (drag.d <= 4 && !active) {
            const r = cv.getBoundingClientRect();
            const x = ((e.clientX - r.left) * cv.width) / r.width;
            const y = ((e.clientY - r.top) * cv.height) / r.height;
            const p = regions
                .slice()
                .reverse()
                .find((s) => ctx.isPointInPath(s.base, x, y));
            if (p) add(p.face + (e.shiftKey ? "'" : ''));
        }
        drag = null;
    });
    listen(cv, 'pointercancel', () => {
        drag = null;
    });
    listen(document, 'keydown', (e) => {
        // Leave keys alone while typing, while the search palette or menu is
        // open, and for shortcuts such as ⌘K.
        if (
            e.target.isContentEditable ||
            e.metaKey ||
            e.ctrlKey ||
            e.altKey ||
            /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) ||
            document.querySelector('[aria-modal="true"]')
        )
            return;
        const box = cv.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) return;
        const k = e.key.toUpperCase();
        if (Object.hasOwn(faces, k)) {
            e.preventDefault();
            if (!e.repeat) add(k + (e.shiftKey ? "'" : ''));
        }
        if (e.target === cv && k.startsWith('ARROW')) {
            e.preventDefault();
            tilt(k === 'ARROWRIGHT' ? 0.45 : k === 'ARROWLEFT' ? -0.45 : 0, k === 'ARROWUP' ? 0.4 : k === 'ARROWDOWN' ? -0.4 : 0);
        }
    });
    update();
}
