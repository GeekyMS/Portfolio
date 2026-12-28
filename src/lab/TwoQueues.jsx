import { Link } from 'react-router-dom';
import PipelineDiagram from '../components/diagrams/PipelineDiagram';

export default function TwoQueues() {
    return (
        <>
            <figure className="wide figure" style={{ marginTop: 0 }}>
                <PipelineDiagram />
            </figure>
            <div className="prose">
                <h2 id="reading">How to read it</h2>
                <p>
                    The photo itself never moves after it lands in S3. What moves is a message about it. Before the
                    model runs, that’s a work message on the first queue. After the model runs, it’s a result message
                    on the second. The marker changes shape when that happens.
                </p>
                <p>
                    Click any box to read what it does. The two queues are separate on purpose: queue 1 is work that
                    hasn’t been done, queue 2 is work that’s done but not saved. That split is why a failed database
                    write doesn’t mean paying for the model call again.
                </p>
                <h2 id="limits">What’s real and what isn’t</h2>
                <p>
                    The stages, their order, who sends what to which queue, and the three-receive limit before a
                    dead-letter queue come from the architecture I worked on. The runs are illustrations, and the
                    burst view’s rates are made up. The full story is in the{' '}
                    <Link to="/work/commonwealth">Commonwealth case study</Link>.
                </p>
            </div>
        </>
    );
}
