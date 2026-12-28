import { Link } from 'react-router-dom';
import { CpuTable } from '../components/diagrams/CpuAccess';
import {
    archFilter,
    citationCheck,
    commonwealth as cw,
    convolution,
    extraction,
    matmulCpu,
    matmulCuda,
    miniosTests,
    prefixScan,
    schedulerCompare,
    sentinel as sn,
    transformerChecks,
    transformerFullRun as full,
    transformerTraining as tt,
} from '../content/benchmarks';
import { formatDate } from '../lib/content';

const hm = (sec) => `${Math.floor(sec / 3600)}h ${String(Math.round((sec % 3600) / 60)).padStart(2, '0')}m`;
import { getProject } from '../content/projects';
import { useHead } from '../lib/head';

const Source = ({ project }) => {
    const p = getProject(project);
    return (
        <p className="meta" style={{ marginTop: 10 }}>
            From <Link to={`/work/${p.slug}`}>{p.title}</Link>
        </p>
    );
};

const Measured = () => <span className="tag-illustrative tag-measured">Measured</span>;

function Rows({ rows }) {
    return (
        <table className="data-table">
            <tbody>
                {rows.map(([label, value, note]) => (
                    <tr key={label}>
                        <th scope="row" style={{ fontWeight: 500 }}>
                            {label}
                            {note && (
                                <span className="meta" style={{ display: 'block' }}>
                                    {note}
                                </span>
                            )}
                        </th>
                        <td className="n">{value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export default function Benchmarks() {
    useHead({
        title: 'Benchmarks',
        path: '/benchmarks',
        description: 'Every measurement on this site in one place, each with the workload and machine it came from, and marked measured or derived.',
    });
    const derived = matmulCpu.rows.find((r) => r.kind === 'derived');
    const [before, after] = tt.runs;
    return (
        <div className="wrap">
            <header className="page-head">
                <h1 className="page-title">Benchmarks</h1>
                <p className="lede">
                    Every number the case studies quote, in one place, with the workload it came from. Each says whether
                    I measured it or worked it out from something I measured. They’re different benchmarks on different
                    machines, so they shouldn’t be compared with each other.
                </p>
            </header>

            <h2 className="bench-group kicker">Performance</h2>

            <section className="bench">
                <div className="section-head">
                    <h2>{tt.title}</h2>
                    <Measured />
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th scope="col">Matrix multiplication backend</th>
                            <th scope="col" className="n">Seconds</th>
                            <th scope="col" className="bar-cell">
                                <span className="sr-only">Bar, shared axis from zero</span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {tt.runs.map((r, k) => (
                            <tr key={r.id}>
                                <th scope="row" style={{ fontWeight: 500 }}>{r.label}</th>
                                <td className="n">{r.seconds.toFixed(1)}</td>
                                <td className="bar-cell">
                                    <div className="bar-track">
                                        <div className={`bar-fill ${k === 1 ? 'best' : ''}`} style={{ width: `${(r.seconds / before.seconds) * 100}%` }} />
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="meta" style={{ marginTop: 10 }}>
                    {tt.speedup}× faster (derived: {before.seconds} ÷ {after.seconds}) on {tt.hardware}, {tt.setup}. {tt.note} {tt.scope}
                </p>
                <Source project={tt.project} />
            </section>

            <section className="bench">
                <div className="section-head">
                    <h2>{full.title}</h2>
                    <Measured />
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th scope="col">Implementation</th>
                            <th scope="col">Precision</th>
                            <th scope="col" className="n">Timed loop</th>
                            <th scope="col" className="n">Per update</th>
                            <th scope="col" className="n">Loss at {full.lossAt.toLocaleString('en-US')}, train / val</th>
                        </tr>
                    </thead>
                    <tbody>
                        {full.runs.map((r) => (
                            <tr key={r.id}>
                                <th scope="row" style={{ fontWeight: 500 }}>{r.label}</th>
                                <td>{r.precision}</td>
                                <td className="n">
                                    {r.seconds.toLocaleString('en-US', { minimumFractionDigits: 1 })} s <span className="meta">({hm(r.seconds)})</span>
                                </td>
                                <td className="n">{r.perUpdate} s</td>
                                <td className="n">
                                    {r.train} / {r.val}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="meta" style={{ marginTop: 10 }}>
                    C++ finished {full.speedup}× faster, {full.reduction}% less time, about {hm(full.saved)} saved (derived). The timer covers {full.includes}. {full.limits}
                </p>
                <Source project={full.project} />
            </section>

            <section className="bench">
                <div className="section-head">
                    <h2>{matmulCpu.title}</h2>
                    <span className="meta">{matmulCpu.size}</span>
                </div>
                <CpuTable />
                {derived && <p className="caption">* {derived.note}</p>}
                <Source project={matmulCpu.project} />
            </section>

            <div className="bench-pair">
                <section className="bench">
                    <div className="section-head">
                        <h2>{matmulCuda.title}</h2>
                        <Measured />
                    </div>
                    <p className="bench-value num">{matmulCuda.gflops} GFLOP/s</p>
                    <p className="meta">
                        {matmulCuda.ms.toFixed(2)} ms, {matmulCuda.size}, on {matmulCuda.hardware}; {matmulCuda.versusCpu}. Different hardware from the table above.
                    </p>
                    <Source project={matmulCuda.project} />
                </section>
                <section className="bench">
                    <div className="section-head">
                        <h2>{convolution.title}</h2>
                        <Measured />
                    </div>
                    <p className="bench-value num">{convolution.speedup}×</p>
                    <p className="meta">
                        {convolution.ms} ms vs {convolution.versus}, {convolution.size}. {convolution.taps.direct} taps per pixel become {convolution.taps.separable}, so the operation count alone predicts {(convolution.taps.direct / convolution.taps.separable).toFixed(1)}×.
                    </p>
                    <Source project={convolution.project} />
                </section>
            </div>

            <section className="bench">
                <div className="section-head">
                    <h2>{prefixScan.title}</h2>
                    <Measured />
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th scope="col">Elements</th>
                            {prefixScan.columns.map((c) => (
                                <th key={c.id} scope="col" className="n">
                                    {c.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {prefixScan.rows.map((r) => (
                            <tr key={r.n}>
                                <th scope="row" style={{ fontWeight: 500 }}>{r.label}</th>
                                {prefixScan.columns.map((c) => (
                                    <td key={c.id} className="n">
                                        {r[c.id]} ms
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="meta" style={{ marginTop: 10 }}>
                    Built with {prefixScan.build}. The threaded Blelloch scan was the slowest at both sizes. <a href={prefixScan.source}>Results file</a>
                </p>
                <Source project={prefixScan.project} />
            </section>

            <section className="bench">
                <div className="section-head">
                    <h2>Three schedulers, one workload</h2>
                    <span className="tag-illustrative tag-measured">Measured · simulated CPU</span>
                </div>
                <table className="data-table">
                    <thead>
                        <tr>
                            <th scope="col">Policy</th>
                            <th scope="col" className="n">Avg wait</th>
                            <th scope="col" className="n">Avg turnaround</th>
                            <th scope="col" className="n">Avg response</th>
                            <th scope="col" className="n">Finish</th>
                            <th scope="col" className="n">Preemptions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {schedulerCompare.rows.map((r) => (
                            <tr key={r.id}>
                                <th scope="row" style={{ fontWeight: 500 }}>{r.policy}</th>
                                <td className="n">{r.wait} ms</td>
                                <td className="n">{r.turnaround} ms</td>
                                <td className="n">{r.response} ms</td>
                                <td className="n">{r.finish} ms</td>
                                <td className="n">{r.preemptions}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="meta" style={{ marginTop: 10 }}>
                    {schedulerCompare.jobs}; {schedulerCompare.config}. {schedulerCompare.note}
                </p>
                <Source project={schedulerCompare.project} />
            </section>

            <section className="bench">
                <div className="section-head">
                    <h2>Encrypted unique-key lookup, GPU filter</h2>
                    <Measured />
                </div>
                <Rows
                    rows={[
                        ['Row summation, share of profiled filter time', `${Math.round(archFilter.rowSumShare * 100)}%`, 'profiled before replacing it with an OR reduction'],
                        ...archFilter.results.map((r) => [`GPU speedup, ${r.workload.toLowerCase()}`, r.speedup, 'separate measurement; no values in between']),
                        [archFilter.validation, 'checked'],
                    ]}
                />
                <Source project={archFilter.project} />
            </section>

            <h2 className="bench-group kicker">Evaluation</h2>

            <div className="bench-pair">
                <section className="bench">
                    <div className="section-head">
                        <h2>Citation checker</h2>
                        <Measured />
                    </div>
                    <p className="bench-value num">{(citationCheck.rate * 100).toFixed(1)}%</p>
                    <p className="meta">
                        {citationCheck.describe}. {citationCheck.detected} of {citationCheck.injected} (derived). A detection rate, not an overall accuracy.
                    </p>
                    <Source project={citationCheck.project} />
                </section>
                <section className="bench">
                    <div className="section-head">
                        <h2>Related-work extraction</h2>
                        <Measured />
                    </div>
                    <p className="bench-value num">
                        {extraction.before} → {extraction.after} <span className="meta">of {extraction.papers}</span>
                    </p>
                    <p className="meta">64% → 76% of papers extracted correctly, {extraction.method}. A separate task from the citation checker.</p>
                    <Source project={extraction.project} />
                </section>
            </div>

            <section className="bench">
                <div className="section-head">
                    <h2>Network intrusion detection</h2>
                    <Measured />
                </div>
                <Rows rows={[...sn.metrics, ['Features per flow', String(sn.features)]]} />
                <p className="meta" style={{ marginTop: 10 }}>XGBoost {sn.context}.</p>
                <Source project={sn.project} />
            </section>

            <section className="bench">
                <div className="section-head">
                    <h2>MiniOS test suite, milestone {miniosTests.milestone}</h2>
                </div>
                <Rows rows={[...miniosTests.parts.map(([l, n]) => [l, String(n)]), ['Total', String(miniosTests.total)]]} />
                <p className="meta" style={{ marginTop: 10 }}>
                    A count as of {formatDate(miniosTests.date)}, not a running total.
                </p>
                <Source project="minios" />
            </section>

            <section className="bench">
                <div className="section-head">
                    <h2>Transformer correctness checks</h2>
                </div>
                <Rows rows={transformerChecks.rows.map((r) => [r.label, r.value])} />
                <Source project={transformerChecks.project} />
            </section>

            <h2 className="bench-group kicker">Production</h2>

            <section className="bench">
                <div className="section-head">
                    <h2>Commonwealth image search</h2>
                    <Measured />
                </div>
                <Rows
                    rows={[
                        ['Time to find one photo', `${cw.lookup.before} → ${cw.lookup.after}`, `${cw.lookup.context}; about ${cw.lookup.reduction.replace('~', '')} less`],
                        ['Failed jobs in burst tests', String(cw.burst.failed), `${cw.burst.size} images at once, ${cw.burst.context}`],
                        ['Input-token cost, text-to-SQL search', `${cw.caching.reduction} lower`, 'from Bedrock prompt caching, measured in CloudWatch. Search only, not image tagging or total cost'],
                    ]}
                />
                <Source project={cw.project} />
            </section>
        </div>
    );
}
