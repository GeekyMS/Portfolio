import { useState } from 'react';
import { commonwealth } from '../../content/benchmarks';

/*
 * The search endpoint, separate from ingestion. A typed question goes to a
 * model with a long system prompt whose first part never changes, so that
 * part is cached. The model returns a structured filter, and the backend
 * builds the parameterized SQL. Segment widths are not to scale.
 */

const SEGMENTS = [
    { id: 'static', label: 'Schema + tag vocabulary', note: 'identical on every request', cached: true, flex: 6 },
    { id: 'dynamic', label: 'Date, valid lists', note: 'changes daily', flex: 2 },
    { id: 'question', label: 'Question', note: 'new every time', flex: 1.4 },
];

const FLOW = [
    { label: 'Question', sub: '“culverts near Groton last spring”' },
    { label: 'Bedrock', sub: 'cached prompt prefix' },
    { label: 'Filter', sub: 'JSON, not SQL' },
    { label: 'SELECT', sub: 'parameterized, checked' },
    { label: 'Aurora', sub: 'GIN + B-tree indexes' },
];

export default function SearchFlow() {
    const [warm, setWarm] = useState(false);
    return (
        <div className="figure-frame sf">
            <div className="figure-bar">
                <div className="seg" role="group" aria-label="Request">
                    <button type="button" aria-pressed={!warm} onClick={() => setWarm(false)}>
                        First request
                    </button>
                    <button type="button" aria-pressed={warm} onClick={() => setWarm(true)}>
                        Next request
                    </button>
                </div>
                <span className="tag-illustrative">Not to scale</span>
            </div>

            <ol className="sf-flow" aria-label="Search request, in order">
                {FLOW.map((f, i) => (
                    <li key={f.label} className={i === 1 ? 'is-model' : ''}>
                        <b>{f.label}</b>
                        <span className="meta">{f.sub}</span>
                    </li>
                ))}
            </ol>

            <div className="sf-prompt">
                <p className="meta">What the model reads on each request</p>
                <div className="sf-bar" role="img" aria-label={warm ? 'The schema and vocabulary prefix is read from the cache. The date, lists and question are processed as usual.' : 'The whole prompt is processed and the schema and vocabulary prefix is written to the cache.'}>
                    {SEGMENTS.map((s) => (
                        <div key={s.id} className={`sf-seg sf-${s.id} ${s.cached && warm ? 'is-hit' : ''}`} style={{ flex: s.flex }}>
                            <span className="sf-seg-label">{s.label}</span>
                            <span className="sf-seg-note">{s.cached ? (warm ? 'read from cache' : 'written to cache') : s.note}</span>
                        </div>
                    ))}
                    <span className="sf-point" style={{ left: `${(6 / 9.4) * 100}%` }} aria-hidden="true">
                        cache point
                    </span>
                </div>
            </div>

            <div className="figure-foot">
                <p className="pd-text" aria-live="polite" style={{ marginTop: 0 }}>
                    {warm
                        ? 'The prefix matches the one already cached, so the model reuses it and only the short tail is new work. Cached input is billed at a lower rate.'
                        : 'Everything before the cache point is the same on every search, so the first request writes it to the cache. Anything that changes, like today’s date, goes after the cache point so it doesn’t invalidate it.'}
                </p>
                <p className="pd-legend meta">
                    Measured: about {commonwealth.caching.reduction.replace('~', '')} lower {commonwealth.caching.context}. It’s about search only, not image tagging or the system’s total cost.
                </p>
            </div>
        </div>
    );
}
