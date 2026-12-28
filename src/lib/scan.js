// Sequential and Blelloch scans on a small array, recorded one round at a time
// for the scan visualization. A round is everything that can run at once;
// between rounds, the CPU version has to join its threads before the next
// level can start. tests/algorithms.test.js checks both against each other.

export const SCAN_INPUT = [3, 1, 7, 0, 4, 1, 6, 3];

// One addition per round, each one waiting on the last.
export function sequentialRounds(input = SCAN_INPUT) {
    const out = [...input];
    const rounds = [{ values: [...out], ops: [], label: 'Input' }];
    for (let i = 1; i < out.length; i++) {
        out[i] = out[i - 1] + out[i];
        rounds.push({ values: [...out], ops: [{ from: i - 1, to: i }], label: `out[${i}] = out[${i - 1}] + x[${i}]` });
    }
    return rounds;
}

// Work-efficient Blelloch scan: an upsweep that builds partial sums in a
// tree, then a downsweep that pushes prefixes back down. It produces an
// exclusive scan; adding the input back gives the inclusive one.
export function blellochRounds(input = SCAN_INPUT) {
    const n = input.length;
    if (n & (n - 1)) throw new Error('length must be a power of two');
    const a = [...input];
    const rounds = [{ values: [...a], ops: [], phase: 'input', label: 'Input' }];

    for (let d = 1; d < n; d *= 2) {
        const ops = [];
        for (let k = 0; k < n; k += 2 * d) {
            const from = k + d - 1;
            const to = k + 2 * d - 1;
            a[to] += a[from];
            ops.push({ from, to, kind: 'add' });
        }
        rounds.push({ values: [...a], ops, phase: 'up', label: `Upsweep, stride ${d * 2}` });
    }

    a[n - 1] = 0;
    rounds.push({ values: [...a], ops: [{ from: n - 1, to: n - 1, kind: 'clear' }], phase: 'clear', label: 'Clear the root' });

    for (let d = n / 2; d >= 1; d /= 2) {
        const ops = [];
        for (let k = 0; k < n; k += 2 * d) {
            const left = k + d - 1;
            const right = k + 2 * d - 1;
            const t = a[left];
            a[left] = a[right];
            a[right] += t;
            ops.push({ from: left, to: right, kind: 'swap-add' });
        }
        rounds.push({ values: [...a], ops, phase: 'down', label: `Downsweep, stride ${d * 2}` });
    }

    const inclusive = a.map((x, i) => x + input[i]);
    rounds.push({ values: inclusive, ops: input.map((_, i) => ({ from: i, to: i, kind: 'add-input' })), phase: 'inclusive', label: 'Add the input back' });
    return rounds;
}

export const opCount = (rounds) => rounds.reduce((a, r) => a + r.ops.filter((o) => o.kind !== 'clear').length, 0);
