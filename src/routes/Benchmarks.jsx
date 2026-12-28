import { Link } from 'react-router-dom';
import { CpuTable } from '../components/diagrams/CpuAccess';
import { convolution, matmulCpu, matmulCuda, transformerChecks } from '../content/benchmarks';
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

export default function Benchmarks() {
    useHead({ title: 'Benchmarks', path: '/benchmarks', description: 'Every measurement on this site in one place, marked measured or derived.' });
    const derived = matmulCpu.rows.find((r) => r.kind === 'derived');
    return (
        <div className="wrap">
            <header className="page-head">
                <h1 className="page-title">Benchmarks</h1>
                <p className="lede">
                    Every number the case studies quote, in one place. Each says whether I measured it or worked it
                    out from something I measured.
                </p>
            </header>

            <section className="bench">
                <div className="section-head">
                    <h2>{matmulCpu.title}</h2>
                    <span className="meta">{matmulCpu.size}</span>
                </div>
                <CpuTable />
                <p className="caption">* {derived.note}</p>
                <Source project={matmulCpu.project} />
            </section>

            <div className="bench-pair">
                <section className="bench">
                    <div className="section-head">
                        <h2>{matmulCuda.title}</h2>
                        <span className="tag-illustrative tag-measured">Measured</span>
                    </div>
                    <p className="bench-value num">{matmulCuda.gflops} GFLOP/s</p>
                    <p className="meta">{matmulCuda.size}; {matmulCuda.versusCpu}. Different hardware from the table above.</p>
                    <Source project={matmulCuda.project} />
                </section>
                <section className="bench">
                    <div className="section-head">
                        <h2>{convolution.title}</h2>
                        <span className="tag-illustrative tag-measured">Measured</span>
                    </div>
                    <p className="bench-value num">{convolution.speedup}×</p>
                    <p className="meta">vs {convolution.versus}, {convolution.size}</p>
                    <Source project={convolution.project} />
                </section>
            </div>

            <section className="bench">
                <div className="section-head">
                    <h2>Transformer correctness checks</h2>
                </div>
                <table className="data-table">
                    <tbody>
                        {transformerChecks.rows.map((r) => (
                            <tr key={r.label}>
                                <th scope="row" style={{ fontWeight: 500, paddingLeft: 0 }}>{r.label}</th>
                                <td className="n">{r.value}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <Source project={transformerChecks.project} />
            </section>
        </div>
    );
}
