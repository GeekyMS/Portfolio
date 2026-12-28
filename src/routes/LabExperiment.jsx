import { Link, useParams } from 'react-router-dom';
import StrideExperiment from '../components/diagrams/StrideExperiment';
import { getExperiment } from '../content/lab';
import { getProject } from '../content/projects';
import { useHead } from '../lib/head';
import NotFound from './NotFound';

export default function LabExperiment() {
    const { slug } = useParams();
    const e = getExperiment(slug);
    useHead({ title: e?.title, description: e?.summary, path: `/lab/${slug}` });
    if (!e) return <NotFound />;
    const project = getProject(e.project);

    return (
        <article>
            <header className="wrap page-head">
                <p className="meta">
                    <Link to="/lab">Lab</Link> / {e.kind}
                </p>
                <h1 className="page-title" style={{ marginTop: 18 }}>
                    {e.title}
                </h1>
                <p className="lede">{e.summary}</p>
            </header>
            <div className="article">
                <figure className="wide figure" style={{ marginTop: 0 }}>
                    <StrideExperiment />
                </figure>
                <div className="prose">
                    <h2 id="reading">How to read it</h2>
                    <p>
                        Each of the eight lanes reads one float. The matrix is stored row-major and starts on a 32-byte
                        boundary, and a float is 4 bytes, so one row of eight floats is exactly one aligned 32-byte
                        region. On recent NVIDIA GPUs, global memory is moved in aligned 32-byte pieces like these, so
                        the number of regions a set of reads touches is a fair proxy for how much data has to move.
                    </p>
                    <p>
                        <strong>Adjacent</strong> reads from lane 0 at element 0 land in one region: 32 bytes moved,
                        32 bytes used. Move lane 0 to element 3 and the same eight reads straddle two regions, so twice
                        the data moves for the same work. <strong>Stride 2</strong> spreads eight reads over two
                        regions and uses half of what it moves. <strong>Stride 8</strong> reads one element per row,
                        which in an eight-wide matrix is walking down a column: eight regions moved, one float used out
                        of each.
                    </p>
                    <p>
                        Stride 8 is the access pattern of the naive CPU matrix multiply reading B. On the GPU that same
                        kernel doesn’t walk a column within a warp: neighboring threads handle neighboring columns, so
                        at any one moment they read along a row. That difference is what the{' '}
                        {project ? <Link to={`/work/${project.slug}`}>kernels write-up</Link> : 'kernels write-up'} is
                        about.
                    </p>
                    <h2 id="limits">What it leaves out</h2>
                    <p>
                        Eight lanes instead of 32, one read per lane, no caches, and no timing. The four numbers on the
                        right are arithmetic on addresses. The measured results underneath come from separate
                        experiments and are there for context, not as predictions from this diagram.
                    </p>
                </div>
            </div>
        </article>
    );
}
