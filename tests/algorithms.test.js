// The small examples on the site are computed, not drawn by hand. These
// check that they compute what the captions say they do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { blellochRounds, opCount, SCAN_INPUT, sequentialRounds } from '../src/lib/scan.js';
import { direct, gaussian1d, horizontal, maxAbsDiff, testImage, vertical } from '../src/lib/convolution.js';
import { convolution, lossLog, prefixScan, transformerFullRun } from '../src/content/benchmarks.js';

test('Blelloch and sequential scans give the same inclusive prefix sums', () => {
    const seq = sequentialRounds().at(-1).values;
    const ble = blellochRounds().at(-1).values;
    assert.deepEqual(seq, ble);
    let s = 0;
    assert.deepEqual(seq, SCAN_INPUT.map((x) => (s += x)));
});

test('Blelloch takes fewer rounds but more operations than the sequential scan', () => {
    const seq = sequentialRounds();
    const ble = blellochRounds();
    // 7 dependent additions vs 3 up + clear + 3 down + the final add
    assert.equal(seq.length - 1, 7);
    assert.equal(ble.length - 1, 8);
    assert.ok(opCount(ble) > opCount(seq));
});

test('the measured Blelloch scan was slower at both sizes', () => {
    for (const r of prefixScan.rows) assert.ok(r.blelloch > r.sequential);
    assert.ok(prefixScan.rows[0].blelloch / prefixScan.rows[0].sequential > 4);
});

test('two 1D passes equal one 2D pass', () => {
    const w = 48;
    const h = 48;
    const img = testImage(w, h);
    const k = gaussian1d(15, 3);
    const sep = vertical(horizontal(img, w, h, k), w, h, k);
    assert.ok(maxAbsDiff(sep, direct(img, w, h, k)) < 1e-12);
    assert.equal(convolution.taps.direct, 225);
    assert.equal(convolution.taps.separable, 30);
});

test('the loss log is the recorded one: best validation at step 3,000', () => {
    assert.equal(lossLog.length, 50);
    const best = lossLog.reduce((m, r) => (r[2] < m[2] ? r : m));
    assert.equal(best[0], 3000);
    const [first] = lossLog;
    const last = lossLog.at(-1);
    assert.deepEqual([first[0], first[1].toFixed(3), first[2].toFixed(3)], [0, '4.196', '4.174']);
    assert.deepEqual([last[0], last[1].toFixed(3), last[2].toFixed(3)], [4900, '0.969', '1.602']);
    // The NumPy row of the full-run table should agree with the log.
    const numpy = transformerFullRun.runs.find((r) => r.id === 'numpy');
    assert.equal(last[1].toFixed(4), numpy.train.toFixed(4));
    assert.equal(last[2].toFixed(4), numpy.val.toFixed(4));
});

test('the full-run comparison numbers follow from the two times', () => {
    const t = transformerFullRun;
    assert.equal(t.speedup, 1.67);
    assert.equal(t.reduction, 40.2);
    assert.equal(t.saved, 26037.2);
    // ≈ 7 h 14 m
    assert.equal(Math.floor(t.saved / 3600), 7);
    assert.equal(Math.round((t.saved % 3600) / 60), 14);
});
