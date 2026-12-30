import { SentinelDashboard, SentinelMetrics } from '../components/diagrams/ProjectFigures';
import { sentinel as sn } from '../content/benchmarks';

export default function Sentinel() {
    return (
        <>
            <div className="prose">
                <p>
                    I wanted to take an intrusion-detection model beyond a notebook and see what it would look like inside a
                    running application.
                </p>
                <p>
                    Sentinel groups network packets into flows, extracts features from each flow and uses an XGBoost
                    classifier to pick out potentially malicious traffic. A dashboard shows the resulting alerts, with an
                    optional language-model explanation to make each classification easier to read. It’s a defensive
                    monitoring tool: it watches and reports, and it doesn’t act on the network.
                </p>

                <h2 id="pipeline">From packets to alerts</h2>
                <ol className="steps-list">
                    <li>
                        <b>Capture.</b> Scapy collects packets from the network interface.
                    </li>
                    <li>
                        <b>Flows.</b> Packets are grouped into bidirectional flows, keyed so that both directions of a
                        conversation land in the same flow.
                    </li>
                    <li>
                        <b>Features.</b> Each flow becomes {sn.features} numbers: packet sizes and byte counts in each direction, the timing between packets, TCP flags.
                    </li>
                    <li>
                        <b>Classification.</b> XGBoost decides benign or malicious, with a confidence.
                    </li>
                    <li>
                        <b>Explanation, optional.</b> A language model writes a short plain-language reading of an alert.
                    </li>
                    <li>
                        <b>Dashboard.</b> A Flask backend streams results to a React interface.
                    </li>
                </ol>
                <p>
                    There’s also a mock mode that replays made-up alerts, so the dashboard can be developed and shown
                    without capturing live traffic or running as root.
                </p>
            </div>

            <figure className="wide figure">
                <SentinelDashboard />
                <figcaption className="caption">
                    Made-up flows from documentation-only address ranges, in the spirit of the mock mode. Not real traffic, and
                    a sketch rather than a screenshot.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="evaluation">How well the model did</h2>
                <p>
                    I trained the classifier on {sn.dataset}, a labeled dataset of benign and attack traffic, and evaluated
                    it on {sn.flows} held-out flows. It caught {sn.recall} of the attacks in that set, and{' '}
                    {sn.metrics.find(([k]) => k === 'False positive rate')[1]} of benign flows were flagged by mistake.
                </p>
            </div>

            <div className="prose">
                <SentinelMetrics />
                <p>
                    Those are results on one recorded dataset. Traffic on another network looks different, attacks change,
                    and I wouldn’t expect these numbers to carry over to an arbitrary production environment unchanged.
                </p>
            </div>
        </>
    );
}
