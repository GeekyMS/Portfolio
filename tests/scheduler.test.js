// The scheduler visualization runs a port of the MiniOS scheduling core. With
// the default workload it has to reproduce the table recorded in MiniOS's
// EXPERIMENTS.md (M3, `demo compare`), which also lives in benchmarks.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSim, metrics, runToEnd, segments, step } from '../src/lib/scheduler.js';
import { schedulerCompare } from '../src/content/benchmarks.js';

const run = (policy, jobs, config) => metrics(runToEnd(createSim(policy, jobs, config)));

for (const row of schedulerCompare.rows) {
    test(`the port reproduces the recorded ${row.policy} row`, () => {
        const m = run(row.id);
        assert.deepEqual(
            { wait: m.avgWait, turnaround: m.avgTurnaround, response: m.avgResponse, finish: m.finish, preemptions: m.preemptions },
            { wait: row.wait, turnaround: row.turnaround, response: row.response, finish: row.finish, preemptions: row.preemptions },
        );
    });
}

test('the FIFO-only demo from M3 matches too (A=30, B=10, C=20)', () => {
    const m = run('fifo', [
        { name: 'A', burst: 30 },
        { name: 'B', burst: 10 },
        { name: 'C', burst: 20 },
    ]);
    assert.deepEqual([m.avgWait, m.avgTurnaround, m.avgResponse], [23, 43, 23]);
});

test('every policy keeps the CPU busy, so the timeline has no gaps', () => {
    for (const policy of ['fifo', 'rr', 'cfs']) {
        const sim = runToEnd(createSim(policy));
        assert.equal(sim.timeline.length, 65);
        assert.ok(sim.timeline.every((id) => id != null));
    }
});

test('each process gets exactly its burst of CPU', () => {
    for (const policy of ['fifo', 'rr', 'cfs']) {
        const m = run(policy);
        for (const r of m.rows) assert.equal(r.cpu, r.burst);
    }
});

test('a shorter Round Robin slice means more preemptions', () => {
    const p = (slice) => run('rr', undefined, { tick: 1, rrSlice: slice, cfsTarget: 20, cfsMin: 2 }).preemptions;
    assert.ok(p(2) > p(5));
    assert.ok(p(5) > p(10));
    assert.equal(p(30), 0);
});

test('stepping by hand matches running to the end', () => {
    const a = createSim('cfs');
    while (a.procs.some((x) => x.state !== 'exited')) step(a);
    const b = runToEnd(createSim('cfs'));
    assert.deepEqual(a.timeline, b.timeline);
});

test('segments cover the timeline without overlap', () => {
    const sim = runToEnd(createSim('rr'));
    const segs = segments(sim.timeline);
    assert.equal(segs[0].start, 0);
    assert.equal(segs.at(-1).end, 65);
    for (let i = 1; i < segs.length; i++) assert.equal(segs[i].start, segs[i - 1].end);
});
