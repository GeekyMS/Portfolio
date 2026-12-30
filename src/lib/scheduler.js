// A JavaScript port of the MiniOS scheduling core (minios-core: scheduler.rs,
// cfs.rs, manager.rs) and its simulator (minios-host/src/sim.rs), for the
// scheduler visualization. The rules follow the Rust code line for line:
//
//   - every step: if nothing is running, dispatch the scheduler's pick, then
//     advance the clock one tick and charge the running process
//   - a process only uses what's left of its burst, so it can exit mid-tick
//   - Round Robin preempts when the slice is used up and someone is waiting
//   - CFS keys a min-heap on vruntime (ties broken by arrival order), gives
//     each process a slice proportional to its weight, and also preempts a
//     process that has pulled more than a slice ahead of the leftmost one
//   - averages are integer sums divided by the count, rounded down
//
// tests/scheduler.test.js checks that the default workload reproduces the
// table in MiniOS's EXPERIMENTS.md.

export const VRUNTIME_PER_MS = 1000;
export const NICE_0_WEIGHT = 1024;

export const DEFAULT_JOBS = [
    { name: 'A', burst: 30 },
    { name: 'B', burst: 10 },
    { name: 'C', burst: 20 },
    { name: 'D', burst: 5 },
];
export const DEFAULT_CONFIG = { tick: 1, rrSlice: 10, cfsTarget: 20, cfsMin: 2 };

/* ---------------------------------------------------------------- policies */

function fifo() {
    let queue = [];
    return {
        name: 'fifo',
        enqueue: (p) => queue.push(p.id),
        dequeue: (id) => {
            queue = queue.filter((q) => q !== id);
        },
        pickNext: () => queue.shift() ?? null,
        onTick: () => false,
        queued: () => [...queue],
    };
}

function roundRobin(slice) {
    let queue = [];
    let ranInSlice = 0;
    return {
        name: 'round-robin',
        enqueue: (p) => queue.push(p.id),
        dequeue: (id) => {
            queue = queue.filter((q) => q !== id);
        },
        pickNext: () => {
            ranInSlice = 0;
            return queue.shift() ?? null;
        },
        // With nobody waiting, preempting would re-dispatch the same process,
        // so the slice restarts instead.
        onTick: (_running, ran) => {
            ranInSlice += ran;
            if (ranInSlice < slice) return false;
            if (queue.length === 0) {
                ranInSlice = 0;
                return false;
            }
            return true;
        },
        queued: () => [...queue],
        sliceUsed: () => ranInSlice,
    };
}

function cfs(target, minGran) {
    // Entries are { id, key, seq }. Kept sorted, which is plenty for four
    // processes and orders ties the same way the indexed heap does.
    let heap = [];
    let seq = 0;
    const weights = new Map();
    let queuedWeight = 0;
    let current = null;
    let minVruntime = 0;

    const sort = () => heap.sort((a, b) => a.key - b.key || a.seq - b.seq);
    const idealSlice = (weight) => {
        const runnable = heap.length + 1;
        const total = queuedWeight + weight;
        const period = Math.max(target, runnable * minGran);
        return Math.max(Math.floor((period * weight) / total), minGran);
    };
    const advanceMin = (running) => {
        const head = heap[0]?.key;
        const candidate = running != null && head != null ? Math.min(running, head) : (running ?? head);
        if (candidate != null) minVruntime = Math.max(minVruntime, candidate);
    };

    return {
        name: 'cfs',
        enqueue: (p) => {
            if (current?.id === p.id) current = null;
            p.vruntime = Math.max(p.vruntime, minVruntime);
            heap.push({ id: p.id, key: p.vruntime, seq: seq++ });
            sort();
            weights.set(p.id, p.weight);
            queuedWeight += p.weight;
        },
        dequeue: (id) => {
            if (current?.id === id) current = null;
            const i = heap.findIndex((e) => e.id === id);
            if (i < 0) return;
            heap.splice(i, 1);
            queuedWeight -= weights.get(id) ?? 0;
            weights.delete(id);
        },
        pickNext: () => {
            const e = heap.shift();
            if (!e) return null;
            const weight = weights.get(e.id) ?? 0;
            weights.delete(e.id);
            queuedWeight -= weight;
            current = { id: e.id, weight, ran: 0 };
            advanceMin(e.key);
            return e.id;
        },
        onTick: (running, ran) => {
            advanceMin(running.vruntime);
            if (!current) return false;
            current.ran += ran;
            if (heap.length === 0) return false;
            const slice = idealSlice(current.weight);
            if (current.ran >= slice) return true;
            if (current.ran < minGran) return false;
            // Ran at least the minimum and pulled more than a slice ahead of
            // the process that has waited longest: let that one run.
            return Math.max(0, running.vruntime - heap[0].key) > slice * VRUNTIME_PER_MS;
        },
        queued: () => heap.map((e) => e.id),
        sliceFor: (weight) => idealSlice(weight),
        current: () => current,
    };
}

export function makePolicy(policy, config = DEFAULT_CONFIG) {
    if (policy === 'fifo') return fifo();
    if (policy === 'rr') return roundRobin(config.rrSlice);
    if (policy === 'cfs') return cfs(config.cfsTarget, config.cfsMin);
    throw new Error(`unknown policy ${policy}`);
}

/* ---------------------------------------------------------------- simulator */

export function createSim(policy, jobs = DEFAULT_JOBS, config = DEFAULT_CONFIG) {
    const sched = makePolicy(policy, config);
    const procs = jobs.map((j, id) => ({
        id,
        name: j.name,
        burst: j.burst,
        remaining: j.burst,
        weight: j.weight ?? NICE_0_WEIGHT,
        vruntime: 0,
        created: 0,
        firstRun: null,
        finished: null,
        cpu: 0,
        state: 'ready',
    }));
    procs.forEach((p) => sched.enqueue(p));

    const sim = {
        policy,
        config,
        procs,
        now: 0,
        running: null,
        preemptions: 0,
        // One entry per tick: which process held the CPU, for the Gantt chart.
        timeline: [],
        // Dispatches, preemptions and exits with the time they happened.
        log: [],
        // What happened on the last step, for captions.
        last: null,
        sched,
    };
    return sim;
}

export const isDone = (sim) => sim.procs.every((p) => p.state === 'exited');

// One tick. Mutates and returns sim.
export function step(sim) {
    if (isDone(sim)) return sim;
    const events = [];
    const { sched, config } = sim;
    if (sim.running == null) {
        const id = sched.pickNext();
        if (id != null) {
            const p = sim.procs[id];
            p.state = 'running';
            if (p.firstRun == null) p.firstRun = sim.now;
            sim.running = id;
            events.push({ type: 'dispatch', id });
        }
    }
    const dt = config.tick;
    sim.now += dt;
    const id = sim.running;
    if (id == null) {
        sim.timeline.push(null);
        sim.last = { events: [{ type: 'idle' }], at: sim.now };
        return sim;
    }
    const p = sim.procs[id];
    const ran = Math.min(dt, p.remaining);
    p.remaining -= ran;
    p.vruntime += Math.floor((ran * VRUNTIME_PER_MS * NICE_0_WEIGHT) / Math.max(1, p.weight));
    p.cpu += ran;
    sim.timeline.push(id);

    if (p.remaining === 0) {
        p.state = 'exited';
        p.finished = sim.now - (dt - ran);
        sim.running = null;
        sched.dequeue(id);
        events.push({ type: 'exit', id });
    } else if (sched.onTick(p, ran)) {
        sim.running = null;
        p.state = 'ready';
        sched.enqueue(p);
        sim.preemptions += 1;
        events.push({ type: 'preempt', id });
    } else {
        events.push({ type: 'ran', id });
    }
    sim.last = { events, at: sim.now };
    for (const e of events) if (e.type !== 'ran') sim.log.push({ ...e, t: e.type === 'dispatch' ? sim.now - dt : sim.now });
    return sim;
}

export function runToEnd(sim, maxTicks = 10_000) {
    let n = 0;
    while (!isDone(sim) && n++ < maxTicks) step(sim);
    return sim;
}

// Per-process and average metrics, as minios-core/src/stats.rs defines them.
// Wait is turnaround minus CPU time (there's no I/O). Averages round down.
export function metrics(sim) {
    const rows = sim.procs.map((p) => {
        const done = p.finished != null;
        const turnaround = done ? p.finished - p.created : null;
        return {
            name: p.name,
            burst: p.burst,
            cpu: p.cpu,
            response: p.firstRun != null ? p.firstRun - p.created : null,
            turnaround,
            wait: done ? turnaround - p.cpu : null,
        };
    });
    const done = rows.filter((r) => r.turnaround != null);
    const avg = (k) => (done.length ? Math.floor(done.reduce((a, r) => a + r[k], 0) / done.length) : null);
    const started = rows.filter((r) => r.response != null);
    return {
        rows,
        avgWait: done.length === rows.length ? avg('wait') : null,
        avgTurnaround: done.length === rows.length ? avg('turnaround') : null,
        avgResponse: started.length === rows.length ? Math.floor(started.reduce((a, r) => a + r.response, 0) / started.length) : null,
        finish: isDone(sim) ? sim.now : null,
        preemptions: sim.preemptions,
    };
}

// The ready queue in the order the policy will pick from it.
export const readyQueue = (sim) => sim.sched.queued().map((id) => sim.procs[id]);

// Contiguous runs of the timeline, for drawing the Gantt chart.
export function segments(timeline) {
    const out = [];
    timeline.forEach((id, t) => {
        const last = out[out.length - 1];
        if (last && last.id === id) last.end = t + 1;
        else out.push({ id, start: t, end: t + 1 });
    });
    return out;
}
