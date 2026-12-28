// The Commonwealth ingestion pipeline as ordered data. The diagram, its
// playback, the step counter, keyboard controls, the mobile layout and the
// text transcript are all generated from this file, and tests/pipeline.test.js
// checks the successful trace against it.
//
// What's established by the project's own architecture docs:
//   - after an upload is confirmed, the API sends a work message to queue 1
//   - a Lambda inference worker takes it, reads the photo from S3, calls Bedrock
//   - that worker (not Bedrock) sends the result to queue 2
//   - a second Lambda, the metadata writer, takes it and updates Aurora
//   - each queue redelivers a failed message and, after 3 receives, moves it
//     to its own dead-letter queue
// Queue names and the rest of the configuration are left out on purpose.

export const STAGES = [
    {
        id: 's3',
        label: 'S3',
        role: 'Original photo',
        kind: 'store',
        about: 'The uploaded photo lives here and stays here. Nothing downstream copies the image around: messages carry its key, and the worker reads the image straight from S3 when it needs it.',
    },
    {
        id: 'sqs-ingest',
        label: 'SQS 1',
        role: 'Ingestion',
        kind: 'queue',
        about: 'Queue 1 holds work that hasn’t been done yet: one small message per photo saying which photo it is and where it sits in S3. When 300 photos arrive at once, this is where they wait, instead of becoming 300 model calls at the same moment.',
    },
    {
        id: 'worker',
        label: 'Lambda',
        role: 'Inference worker',
        kind: 'compute',
        about: 'A Lambda function that takes one work message at a time, reads the photo from S3, asks Bedrock for tags, and puts the result on queue 2.',
    },
    {
        id: 'bedrock',
        label: 'Bedrock',
        role: 'Image tagging',
        kind: 'model',
        about: 'A vision-language model on Bedrock looks at the photo and returns tags from the approved vocabulary. Bedrock only answers the worker’s request. It doesn’t talk to either queue.',
    },
    {
        id: 'sqs-results',
        label: 'SQS 2',
        role: 'Results',
        kind: 'queue',
        about: 'Queue 2 holds finished inference results that haven’t been saved yet: the photo’s ID and its tags. Because the result waits here, a failed database write can be retried without running the model again.',
    },
    {
        id: 'writer',
        label: 'Lambda',
        role: 'Metadata writer',
        kind: 'compute',
        about: 'A second Lambda function. It takes one result message at a time and writes the tags to that photo’s row in Aurora.',
    },
    {
        id: 'aurora',
        label: 'Aurora',
        role: 'PostgreSQL',
        kind: 'store',
        about: 'Indexed Aurora PostgreSQL. Once the tags are in the photo’s row, search can find it.',
    },
];

// Failure paths. Not part of a successful run.
export const DEAD_LETTER = [
    {
        id: 'dlq-ingest',
        of: 'sqs-ingest',
        label: 'DLQ 1',
        role: 'Failed work',
        kind: 'dlq',
        about: 'Queue 1’s dead-letter queue. A work message that has failed three receives ends up here, out of the way of the photos behind it, until someone looks at it.',
    },
    {
        id: 'dlq-results',
        of: 'sqs-results',
        label: 'DLQ 2',
        role: 'Failed writes',
        kind: 'dlq',
        about: 'Queue 2’s dead-letter queue, set up the same way: a result that has failed three receives waits here.',
    },
];

export const NODES = [...STAGES, ...DEAD_LETTER];
export const getNode = (id) => NODES.find((n) => n.id === id);

// Processing order. Arrows mean "happens next", not "calls directly".
export const EDGES = STAGES.slice(1).map((s, i) => [STAGES[i].id, s.id]);
export const FAILURE_EDGES = DEAD_LETTER.map((d) => [d.of, d.id]);

// What the single marker represents at each point.
export const CARRYING = {
    photo: 'photo',
    work: 'work message',
    result: 'result message',
    row: 'row written',
};

const success = [
    { at: 's3', carrying: 'photo', text: 'A photo lands in S3. It stays there for the rest of the trip.' },
    { at: 'sqs-ingest', carrying: 'work', text: 'Once the upload is confirmed, a small work message goes onto queue 1: this photo, at this S3 key. The person uploading it is done.' },
    { at: 'worker', carrying: 'work', text: 'The inference worker picks up the work message and reads the original photo from S3.' },
    { at: 'bedrock', carrying: 'work', text: 'The worker sends the image to a vision-language model on Bedrock and gets tags back.' },
    { at: 'sqs-results', carrying: 'result', text: 'The worker puts a result message on queue 2: the photo’s ID and its tags. Queue 1’s message is done and gets deleted.' },
    { at: 'writer', carrying: 'result', text: 'The metadata writer picks up the result message.' },
    { at: 'aurora', carrying: 'row', done: true, text: 'It writes the tags to the photo’s row in Aurora PostgreSQL and the result message is deleted. The photo is searchable.' },
];

export const SCENARIOS = [
    {
        id: 'ok',
        label: 'One photo',
        kind: 'success',
        steps: success,
    },
    {
        // claude_autotagger.py catches every error and returns [], so a failed
        // or unusable model answer is not retried: the photo is saved untagged.
        id: 'no-tags',
        label: 'Model call fails',
        kind: 'failure',
        steps: [
            ...success.slice(0, 3),
            { ...success[3], failed: true, text: 'The Bedrock call fails, or the answer isn’t usable. The tagger catches it and returns an empty tag list instead of raising an error.' },
            { at: 'sqs-results', carrying: 'result', text: 'The worker still puts a result on queue 2, with no tags. Queue 1’s message is done. Nothing is retried, so one bad answer can’t hold the photo up.' },
            success[5],
            { at: 'aurora', carrying: 'row', done: true, text: 'The photo is saved without AI tags. A person can add tags to it later.' },
        ],
    },
    {
        // The handler re-raises when it can't read from S3 or send to queue 2.
        id: 'read-retry',
        label: 'Photo can’t be read',
        kind: 'failure',
        steps: [
            ...success.slice(0, 2),
            { ...success[2], failed: true, text: 'The worker can’t read the photo from S3, so it raises an error and the work message isn’t deleted.' },
            { at: 'sqs-ingest', carrying: 'work', attempt: 2, text: 'After its visibility timeout, the same work message shows up on queue 1 again. That’s receive 2 of 3.' },
            { ...success[2], attempt: 2, text: 'This time the read works.' },
            ...success.slice(3),
        ],
    },
    {
        id: 'write-retry',
        label: 'Database write fails',
        kind: 'failure',
        steps: [
            ...success.slice(0, 6),
            { at: 'aurora', carrying: 'result', failed: true, text: 'The write to Aurora fails, so the writer raises an error and the result message stays on queue 2.' },
            { at: 'sqs-results', carrying: 'result', attempt: 2, text: 'The result message becomes visible on queue 2 again. The tags are already in it, so the model doesn’t run a second time.' },
            { ...success[5], attempt: 2 },
            { ...success[6], attempt: 2 },
        ],
    },
    {
        id: 'dead-letter',
        label: 'Dead-letter queue',
        kind: 'failure',
        steps: [
            ...success.slice(0, 2),
            { ...success[2], failed: true, text: 'Reading the photo from S3 fails on receive 1.' },
            { at: 'sqs-ingest', carrying: 'work', attempt: 2, text: 'The work message comes back on queue 1 and fails again on receive 2, and again on receive 3.' },
            { at: 'dlq-ingest', carrying: 'work', parked: true, text: 'After three failed receives, queue 1 moves the message to its dead-letter queue. Every other photo keeps moving. This one waits for someone to look at it.' },
        ],
    },
];

export const getScenario = (id) => SCENARIOS.find((s) => s.id === id);

// The burst view is a toy model. Rates are invented to show the shape of
// queues filling and draining; they are not the real Lambda concurrency.
export const BURST = {
    size: 300,
    workerPerTick: 14,
    writerPerTick: 18,
};

export function burstTick({ queued1, queued2, written }) {
    const take1 = Math.min(queued1, BURST.workerPerTick);
    const take2 = Math.min(queued2, BURST.writerPerTick);
    return { queued1: queued1 - take1, queued2: queued2 - take2 + take1, written: written + take2 };
}
