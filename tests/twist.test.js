import test from 'node:test';
import assert from 'node:assert/strict';
import { faceKeys, fresh, inverse, scramble, solved, turn, faces } from '../src/lib/twist.js';
import { CENTER_HEX, hexes } from '../src/lib/terrain.js';

const ALL_MOVES = faceKeys.flatMap((f) => [f, f + "'"]);
const snapshot = (blocks) => JSON.stringify(blocks.map((b) => [b.p, b.s.map((s) => [s.n, s.color])]));

// 26 cubies at distinct integer positions, 54 colored stickers, and every
// colored sticker's normal still a unit axis vector.
function assertWellFormed(blocks) {
    assert.equal(blocks.length, 26);
    const positions = new Set(blocks.map((b) => b.p.join(',')));
    assert.equal(positions.size, 26);
    assert.ok(!positions.has('0,0,0'));
    for (const b of blocks) for (const v of b.p) assert.ok(Number.isInteger(v) && Math.abs(v) <= 1);
    const colored = blocks.flatMap((b) => b.s.filter((s) => s.color));
    assert.equal(colored.length, 54);
    for (const s of colored) {
        assert.equal(s.n.filter((v) => v !== 0).length, 1);
        assert.ok(s.n.every((v) => Number.isInteger(v)));
    }
    // Nine stickers face each of the six directions.
    const facing = {};
    for (const b of blocks) for (const s of b.s) if (s.color) facing[s.n.join(',')] = (facing[s.n.join(',')] || 0) + 1;
    assert.deepEqual(Object.values(facing).sort(), [9, 9, 9, 9, 9, 9]);
}

test('a fresh puzzle is solved and well formed', () => {
    const blocks = fresh();
    assertWellFormed(blocks);
    assert.ok(solved(blocks));
});

test('every move followed by its inverse restores the exact state', () => {
    for (const m of ALL_MOVES) {
        const blocks = fresh();
        const before = snapshot(blocks);
        turn(blocks, m);
        assertWellFormed(blocks);
        assert.ok(!solved(blocks), `${m} should unsolve the puzzle`);
        turn(blocks, inverse(m));
        assert.equal(snapshot(blocks), before, `${m} then ${inverse(m)}`);
    }
});

test('four repetitions of any move restore the exact state', () => {
    for (const m of ALL_MOVES) {
        const blocks = fresh();
        const before = snapshot(blocks);
        for (let i = 0; i < 4; i++) {
            turn(blocks, m);
            assertWellFormed(blocks);
        }
        assert.equal(snapshot(blocks), before, `${m} ×4`);
    }
});

test('a turn moves only its own layer', () => {
    for (const f of faceKeys) {
        const [a, k] = faces[f];
        const blocks = fresh();
        const before = blocks.map((b) => b.p.slice());
        turn(blocks, f);
        blocks.forEach((b, i) => {
            if (before[i][a] !== k) assert.deepEqual(b.p, before[i]);
            else assert.equal(b.p[a], k);
        });
    }
});

test('clockwise matches the standard notation (U then R)', () => {
    // After U, the front-top edge holds what was the right-top edge: U turns
    // the top layer clockwise seen from above, moving R's stickers to F.
    const blocks = fresh();
    turn(blocks, 'U');
    const frontTop = blocks.find((b) => b.p.join() === '0,1,1');
    assert.equal(frontTop.s.find((s) => s.n.join() === '0,0,1').color, 'R');
    // After R, the up-right edge holds what was the front-right edge.
    const b2 = fresh();
    turn(b2, 'R');
    const upRight = b2.find((b) => b.p.join() === '1,1,0');
    assert.equal(upRight.s.find((s) => s.n.join() === '0,1,0').color, 'F');
});

test('100 random scrambles are legal and undone by their reversed inverses', () => {
    let seed = 7;
    const random = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let n = 0; n < 100; n++) {
        const seq = scramble(random);
        assert.equal(seq.length, 20);
        for (let i = 1; i < seq.length; i++) assert.notEqual(faces[seq[i][0]][0], faces[seq[i - 1][0]][0], seq.join(' '));
        const blocks = fresh();
        for (const m of seq) {
            turn(blocks, m);
            assertWellFormed(blocks);
        }
        assert.ok(!solved(blocks), `scramble ${n} left the puzzle solved`);
        for (const m of seq.slice().reverse()) {
            turn(blocks, inverse(m));
            assertWellFormed(blocks);
        }
        assert.ok(solved(blocks));
        assert.equal(snapshot(blocks), snapshot(fresh()));
    }
});

test('the default scramble uses Math.random and is 20 quarter turns', () => {
    const seq = scramble();
    assert.equal(seq.length, 20);
    for (const m of seq) assert.match(m, /^[URFDLB]'?$/);
});

test('the map has 37 tiles, 16 uncovered to start, center at index 18', () => {
    assert.equal(hexes.length, 37);
    assert.equal(hexes.filter((c) => c.startsSeen).length, 16);
    assert.equal(hexes[CENTER_HEX].x, 335);
    assert.equal(hexes[CENTER_HEX].y, 198);
    assert.equal(new Set(hexes.map((c) => `${c.x},${c.y}`)).size, 37);
});
