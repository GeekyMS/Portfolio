import { useState } from 'react';

/*
 * Follow one photo from upload to search. The architecture (S3, SQS, Lambda,
 * Bedrock, Aurora PostgreSQL, a dead-letter queue) is the real one. The
 * scenarios are illustrative: the failures, the retry limit of 3 and the burst
 * size are examples chosen to show the mechanism, not production settings.
 */

const NODES = {
    s3: { label: 'S3', sub: 'upload lands', h: [70, 110], v: [205, 50] },
    sqs: { label: 'SQS', sub: 'queue', h: [260, 110], v: [205, 165] },
    lambda: { label: 'Lambda', sub: 'worker', h: [450, 110], v: [205, 280] },
    bedrock: { label: 'Bedrock', sub: 'vision model', h: [640, 110], v: [205, 395] },
    aurora: { label: 'Aurora', sub: 'PostgreSQL', h: [830, 110], v: [205, 510] },
    dlq: { label: 'DLQ', sub: 'dead letters', h: [260, 255], v: [60, 165] },
};
const EDGES = [
    ['s3', 'sqs'],
    ['sqs', 'lambda'],
    ['lambda', 'bedrock'],
    ['bedrock', 'aurora'],
];

const ok = (attempt) => [
    { at: 'lambda', attempt, text: `Attempt ${attempt}: a Lambda function receives the message.` },
    { at: 'bedrock', attempt, text: 'Lambda sends the image to a vision-language model on Bedrock and gets tags and a description back.' },
    { at: 'aurora', attempt, done: true, text: 'Lambda writes the metadata to Aurora PostgreSQL and reports success, so SQS deletes the message. The photo is now searchable.' },
];
const fail = (attempt, max) => [
    { at: 'lambda', attempt, text: `Attempt ${attempt}: a Lambda function receives the message.` },
    { at: 'bedrock', attempt, failed: true, text: 'The Bedrock call fails. Lambda reports the failure instead of success.' },
    {
        at: 'sqs',
        attempt,
        text:
            attempt < max
                ? 'Nothing deleted the message, so it becomes visible on the queue again once its visibility timeout runs out.'
                : `That was receive number ${max}, the queue's limit in this example.`,
    },
];
const arrive = [
    { at: 's3', text: 'A photo lands in S3. As far as the person uploading it is concerned, they are done.' },
    { at: 'sqs', text: 'S3 emits an event and a message describing the object goes onto the SQS queue.' },
];

const SCENARIOS = [
    { id: 'ok', label: 'One photo', steps: [...arrive, ...ok(1)] },
    { id: 'retry', label: 'A retry', steps: [...arrive, ...fail(1, 3), ...ok(2)] },
    {
        id: 'dlq',
        label: 'Dead-letter queue',
        steps: [
            ...arrive,
            ...fail(1, 3),
            ...fail(2, 3),
            ...fail(3, 3),
            {
                at: 'dlq',
                parked: true,
                text: 'SQS moves the message to the dead-letter queue. Every other photo keeps flowing; this one waits there for someone to inspect it.',
            },
        ],
    },
    {
        id: 'burst',
        label: '300 at once',
        steps: [
            { at: 's3', count: 300, text: '300 photos arrive together. Each upload finishes as soon as its object is in S3.' },
            { at: 'sqs', count: 300, text: 'All 300 messages wait in the queue. Nothing upstream is waiting on the model.' },
            { at: 'lambda', count: 300, text: 'Lambda works through the queue at whatever concurrency it is allowed. Slow model calls make the queue drain slower; they don’t turn into failed uploads.' },
            { at: 'aurora', count: 300, done: true, text: 'Each message is deleted only after its row is written, so a photo is always either searchable, still on the queue, or in the dead-letter queue.' },
        ],
    },
];

const BOX_W = 112;
const BOX_H = 56;

function Diagram({ layout, step, scenario }) {
    const pos = (id) => NODES[id][layout];
    const vb = layout === 'h' ? '0 0 900 320' : '0 0 300 580';
    const at = pos(step.at);
    const visited = new Set(scenario.steps.slice(0, scenario.steps.indexOf(step) + 1).map((s) => s.at));
    const edge = (a, b, extra = '') => {
        const [x1, y1] = pos(a);
        const [x2, y2] = pos(b);
        const horizontal = Math.abs(x2 - x1) > Math.abs(y2 - y1);
        const dx = horizontal ? Math.sign(x2 - x1) * BOX_W / 2 : 0;
        const dy = horizontal ? 0 : Math.sign(y2 - y1) * BOX_H / 2;
        return <path key={a + b + extra} d={`M${x1 + dx} ${y1 + dy}L${x2 - dx} ${y2 - dy}`} className={`pd-edge ${extra}`} markerEnd="url(#pd-arrow)" />;
    };
    return (
        <svg viewBox={vb} className={`pd-svg pd-${layout}`} role="img" aria-label={`Pipeline diagram. The photo is at ${NODES[step.at].label}.`}>
            <defs>
                <marker id="pd-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0 0L8 4L0 8" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </marker>
                <pattern id="pd-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="0.7" />
                </pattern>
            </defs>
            {EDGES.map(([a, b]) => edge(a, b))}
            {edge('sqs', 'dlq', 'pd-edge-dlq')}
            {Object.entries(NODES).map(([id, n]) => {
                const [x, y] = n[layout];
                const isHere = id === step.at;
                return (
                    <g key={id} className={`pd-node ${isHere ? 'is-here' : ''} ${visited.has(id) ? 'is-visited' : ''} ${id === 'dlq' ? 'is-dlq' : ''}`}>
                        <rect x={x - BOX_W / 2} y={y - BOX_H / 2} width={BOX_W} height={BOX_H} />
                        {id === 'dlq' && <rect x={x - BOX_W / 2} y={y - BOX_H / 2} width={BOX_W} height={BOX_H} fill="url(#pd-hatch)" className="pd-hatch" />}
                        <text x={x} y={y - 3} textAnchor="middle" className="pd-label">
                            {n.label}
                        </text>
                        <text x={x} y={y + 14} textAnchor="middle" className="pd-sub">
                            {n.sub}
                        </text>
                    </g>
                );
            })}
            <g className={`pd-packet ${step.failed ? 'is-failed' : ''} ${step.done ? 'is-done' : ''}`} style={{ transform: `translate(${at[0]}px, ${at[1] - BOX_H / 2 - 16}px)` }}>
                <rect x="-11" y="-8" width="22" height="16" />
                <path d="M-8 5L-2 -1L2 3L5 0L8 5" className="pd-packet-glyph" />
                {step.failed && <path d="M14 -14l8 8M22 -14l-8 8" className="pd-x" />}
                {step.count && (
                    <text x="16" y="4" className="pd-count">
                        ×{step.count}
                    </text>
                )}
            </g>
        </svg>
    );
}

export default function PipelineDiagram() {
    const [scenarioId, setScenarioId] = useState('ok');
    const [index, setIndex] = useState(0);
    const scenario = SCENARIOS.find((s) => s.id === scenarioId);
    const step = scenario.steps[index];
    const last = scenario.steps.length - 1;

    const choose = (id) => {
        setScenarioId(id);
        setIndex(0);
    };

    return (
        <div className="figure-frame pd">
            <div className="figure-bar">
                <div className="seg" role="group" aria-label="Scenario">
                    {SCENARIOS.map((s) => (
                        <button key={s.id} type="button" aria-pressed={s.id === scenarioId} onClick={() => choose(s.id)}>
                            {s.label}
                        </button>
                    ))}
                </div>
                <span className="tag-illustrative">Illustrative scenario</span>
            </div>
            <div className="pd-canvas">
                <Diagram layout="h" step={step} scenario={scenario} />
                <Diagram layout="v" step={step} scenario={scenario} />
            </div>
            <div className="figure-foot pd-foot">
                <div className="pd-controls">
                    <button type="button" className="btn" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
                        ← Back
                    </button>
                    <span className="meta num" aria-hidden="true">
                        {index + 1} / {last + 1}
                    </span>
                    <button type="button" className="btn" onClick={() => setIndex((i) => Math.min(last, i + 1))} disabled={index === last}>
                        Next step →
                    </button>
                    {index === last && (
                        <button type="button" className="btn" onClick={() => setIndex(0)}>
                            Start over
                        </button>
                    )}
                </div>
                <p className="pd-text" aria-live="polite">
                    {step.attempt && scenarioId !== 'ok' && <span className="meta">Receive count {step.attempt} · </span>}
                    {step.text}
                </p>
            </div>
        </div>
    );
}
