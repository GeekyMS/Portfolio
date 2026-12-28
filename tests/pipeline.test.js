// The Commonwealth pipeline data drives the diagram, its playback and its
// transcript, so checking the data checks all of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEAD_LETTER, EDGES, NODES, SCENARIOS, STAGES, burstTick, BURST, getScenario } from '../src/content/pipeline.js';

const order = STAGES.map((s) => s.id);
const queues = STAGES.filter((s) => s.kind === 'queue').map((s) => s.id);

test('every node id is unique, and the two queues are different nodes', () => {
    const ids = NODES.map((n) => n.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.deepEqual(queues, ['sqs-ingest', 'sqs-results']);
    const [q1, q2] = queues.map((id) => NODES.find((n) => n.id === id));
    assert.notEqual(q1.about, q2.about);
    assert.notEqual(q1.label, q2.label);
});

test('the main path is S3 → SQS 1 → Lambda → Bedrock → SQS 2 → writer → Aurora', () => {
    assert.deepEqual(order, ['s3', 'sqs-ingest', 'worker', 'bedrock', 'sqs-results', 'writer', 'aurora']);
    assert.deepEqual(EDGES, order.slice(1).map((id, i) => [order[i], id]));
});

test('dead-letter queues are off the main path', () => {
    for (const d of DEAD_LETTER) {
        assert.ok(!order.includes(d.id));
        assert.ok(!EDGES.flat().includes(d.id));
        assert.ok(queues.includes(d.of));
    }
});

test('a successful trace visits each queue exactly once, in order, and reaches Aurora after queue 2', () => {
    const trace = getScenario('ok').steps.map((s) => s.at);
    assert.deepEqual(trace, order);
    assert.equal(trace.filter((id) => id === 'sqs-ingest').length, 1);
    assert.equal(trace.filter((id) => id === 'sqs-results').length, 1);
    assert.ok(trace.indexOf('sqs-ingest') < trace.indexOf('bedrock'));
    assert.ok(trace.indexOf('bedrock') < trace.indexOf('sqs-results'));
    assert.ok(trace.indexOf('sqs-results') < trace.indexOf('aurora'));
    assert.ok(!trace.some((id) => id.startsWith('dlq')));
    assert.ok(getScenario('ok').steps.at(-1).done);
    assert.ok(!getScenario('ok').steps.some((s) => s.failed));
});

test('the success scenario comes first, failure scenarios are optional', () => {
    assert.equal(SCENARIOS[0].id, 'ok');
    assert.ok(SCENARIOS.slice(1).every((s) => s.kind === 'failure'));
});

test('every step points at a real node and a marker type', () => {
    for (const s of SCENARIOS) {
        for (const step of s.steps) {
            assert.ok(NODES.some((n) => n.id === step.at), `${s.id}: ${step.at}`);
            assert.ok(step.carrying, `${s.id}: step at ${step.at} has no marker`);
            assert.ok(step.text.length > 0);
        }
    }
});

test('the work message is carried before Bedrock and the result message after it', () => {
    for (const s of SCENARIOS) {
        for (const step of s.steps) {
            if (step.at === 'sqs-ingest' || step.at === 'worker') assert.equal(step.carrying, 'work');
            if (step.at === 'sqs-results' || step.at === 'writer') assert.equal(step.carrying, 'result');
        }
    }
});

test('a failed database write is retried from queue 2 without calling the model again', () => {
    const steps = getScenario('write-retry').steps;
    const failAt = steps.findIndex((s) => s.failed);
    assert.equal(steps[failAt].at, 'aurora');
    const after = steps.slice(failAt + 1).map((s) => s.at);
    assert.equal(after[0], 'sqs-results');
    assert.ok(!after.includes('bedrock'));
    assert.ok(!after.includes('sqs-ingest'));
    assert.equal(after.at(-1), 'aurora');
});

test('a failed model call is not retried: the photo is saved with no tags', () => {
    const steps = getScenario('no-tags').steps;
    const failAt = steps.findIndex((s) => s.failed);
    assert.equal(steps[failAt].at, 'bedrock');
    const after = steps.slice(failAt + 1).map((s) => s.at);
    assert.ok(!after.includes('sqs-ingest'));
    assert.ok(!steps.some((s) => s.attempt));
    assert.equal(after.at(-1), 'aurora');
});

test('a failed S3 read is retried from queue 1', () => {
    const steps = getScenario('read-retry').steps;
    const failAt = steps.findIndex((s) => s.failed);
    assert.equal(steps[failAt].at, 'worker');
    assert.equal(steps[failAt + 1].at, 'sqs-ingest');
    assert.equal(steps.at(-1).at, 'aurora');
});

test('only the dead-letter scenario ends in a dead-letter queue, and it is queue 1’s', () => {
    for (const s of SCENARIOS) {
        const ends = s.steps.at(-1).at;
        if (s.id === 'dead-letter') assert.equal(ends, 'dlq-ingest');
        else {
            assert.equal(ends, 'aurora');
            assert.ok(!s.steps.some((st) => st.at.startsWith('dlq')));
        }
    }
});

test('the burst model never loses or invents a photo, and drains', () => {
    let state = { queued1: BURST.size, queued2: 0, written: 0 };
    for (let i = 0; i < 200 && state.written < BURST.size; i++) {
        state = burstTick(state);
        assert.equal(state.queued1 + state.queued2 + state.written, BURST.size);
        assert.ok(state.queued1 >= 0 && state.queued2 >= 0);
    }
    assert.equal(state.written, BURST.size);
});
