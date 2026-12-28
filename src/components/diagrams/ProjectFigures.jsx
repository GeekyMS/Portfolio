import { useState } from 'react';
import { sentinel } from '../../content/benchmarks';

/* --------------------------------------------------------------------------
 * DataVault: two flows, drawn separately so it's clear the model only ever
 * sees anonymized text, and that encryption is about storage.
 * ------------------------------------------------------------------------ */

const DV = {
    ingest: {
        label: 'Ingestion',
        steps: [
            ['Submit', 'a record comes in through the gRPC backend'],
            ['Anonymize', 'names and other identifiers are found and replaced'],
            ['Encrypt', 'the anonymized record is encrypted with AES-256'],
            ['Store', 'ciphertext goes into PostgreSQL'],
        ],
        note: 'Encryption protects what sits in the database. It isn’t what keeps personal data away from the model; anonymization is.',
    },
    retrieve: {
        label: 'Retrieval',
        steps: [
            ['Prepare', 'anonymized text is prepared for search'],
            ['Embed', 'it’s turned into vectors'],
            ['Search', 'ChromaDB finds the closest records'],
            ['Select', 'the most relevant context is picked'],
            ['Answer', 'a language model writes the answer from that context'],
        ],
        note: 'The model reads anonymized plaintext. It never works on ciphertext, and anonymization lowers the risk without guaranteeing that nobody can be re-identified.',
    },
};

export function DataVaultFlows() {
    const [flow, setFlow] = useState('ingest');
    const f = DV[flow];
    return (
        <div className="figure-frame dvf">
            <div className="figure-bar">
                <div className="seg" role="group" aria-label="Flow">
                    {Object.entries(DV).map(([k, v]) => (
                        <button key={k} type="button" aria-pressed={flow === k} onClick={() => setFlow(k)}>
                            {v.label}
                        </button>
                    ))}
                </div>
                <span className="tag-illustrative">Simplified · team project</span>
            </div>
            <ol className="dvf-steps">
                {f.steps.map(([t, d], i) => (
                    <li key={t} className={t === 'Anonymize' || t === 'Answer' ? 'is-key' : ''}>
                        <span className="meta num">{String(i + 1).padStart(2, '0')}</span>
                        <b>{t}</b>
                        <span className="dvf-d">{d}</span>
                    </li>
                ))}
            </ol>
            <p className="figure-foot meta">{f.note}</p>
        </div>
    );
}

/* --------------------------------------------------------------------------
 * Sentinel: a sketch of the dashboard with made-up flows (documentation-only
 * IP ranges), in the spirit of the app's mock mode. No real traffic.
 * ------------------------------------------------------------------------ */

const ALERTS = [
    {
        id: 1,
        src: '203.0.113.24',
        kind: 'Flood',
        conf: 0.97,
        level: 'High',
        why: 'Very high packets per second with tiny payloads, all from one source. That pattern looks like a flood.',
    },
    {
        id: 2,
        src: '198.51.100.7',
        kind: 'Port scan',
        conf: 0.91,
        level: 'Medium',
        why: 'Short connections to many different ports on the same host, each closed almost immediately.',
    },
    { id: 3, src: '192.0.2.15', kind: 'Benign', conf: 0.99, level: 'None', why: 'Ordinary request and response sizes and timing. No alert raised.' },
    {
        id: 4,
        src: '203.0.113.90',
        kind: 'Brute force',
        conf: 0.88,
        level: 'Medium',
        why: 'Repeated short sessions to a login service from the same address, at a steady rate.',
    },
];

export function SentinelDashboard() {
    const [sel, setSel] = useState(1);
    const a = ALERTS.find((x) => x.id === sel);
    return (
        <div className="figure-frame snd">
            <div className="figure-bar">
                <p className="meta">Flows, newest first</p>
                <span className="tag-illustrative">Synthetic data · sketch of the dashboard</span>
            </div>
            <div className="snd-body">
                <table className="snd-table">
                    <thead>
                        <tr>
                            <th scope="col">Source</th>
                            <th scope="col">Classifier</th>
                            <th scope="col">Confidence</th>
                            <th scope="col">Level</th>
                        </tr>
                    </thead>
                    <tbody>
                        {ALERTS.map((x) => (
                            <tr key={x.id} className={`${x.id === sel ? 'is-sel' : ''} ${x.level === 'None' ? 'is-benign' : ''}`}>
                                <td>
                                    <button type="button" className="snd-pick mono" aria-pressed={x.id === sel} onClick={() => setSel(x.id)}>
                                        {x.src}
                                    </button>
                                </td>
                                <td>{x.kind}</td>
                                <td className="num">{x.conf.toFixed(2)}</td>
                                <td>{x.level}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div className="snd-side" aria-live="polite">
                    <p className="meta">Explanation · optional, from a language model</p>
                    <p>{a.why}</p>
                    <p className="meta snd-small">The XGBoost classifier makes the call. The explanation is there to make it easier to read, not to decide.</p>
                </div>
            </div>
        </div>
    );
}

export function SentinelMetrics() {
    return (
        <table className="snm">
            <caption className="meta">
                Evaluation on {sentinel.flows} held-out {sentinel.dataset} flows. These describe that dataset, not live traffic.
            </caption>
            <tbody>
                {sentinel.metrics.map(([k, v]) => (
                    <tr key={k}>
                        <th scope="row">{k}</th>
                        <td className="num">{v}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
