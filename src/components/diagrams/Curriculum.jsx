import { useState } from 'react';
import { robotics } from '../../content/benchmarks';

/*
 * A schematic, not a training log. It shows the loop: many simulated robots
 * collect experience, PPO updates one shared policy, and the curriculum widens
 * the range of commanded velocities once tracking error and falls are low
 * enough. The number of stages and the widths are illustrative.
 */

const STAGES = [0.25, 0.5, 0.75, 1];
const GRID = 16; // 16 × 16 = 256 drawn, standing in for 4,096

export default function Curriculum() {
    const [stage, setStage] = useState(0);
    const width = STAGES[stage];
    return (
        <div className="figure-frame cu">
            <div className="figure-bar">
                <span className="meta">PPO with a velocity curriculum</span>
                <span className="tag-illustrative">Schematic · no training data</span>
            </div>
            <div className="cu-body">
                <div className="cu-envs">
                    <div className="cu-grid" aria-hidden="true">
                        {Array.from({ length: GRID * GRID }, (_, i) => (
                            <span key={i} />
                        ))}
                    </div>
                    <p className="meta">
                        {robotics.envs.toLocaleString('en-US')} MuJoCo simulations in parallel ({GRID * GRID} drawn)
                    </p>
                </div>

                <ol className="cu-loop" aria-label="One training iteration">
                    <li>
                        <b>Sample commands</b>
                        <span>Each simulated robot gets a joystick target velocity, drawn from the current range.</span>
                    </li>
                    <li>
                        <b>Collect and update</b>
                        <span>All of them step at once. PPO updates one shared policy from that experience.</span>
                    </li>
                    <li>
                        <b>Check the gate</b>
                        <span>If tracking error and the fall rate are low enough, widen the range. If not, keep training at this one.</span>
                    </li>
                </ol>

                <div className="cu-range">
                    <p className="meta">Commanded velocity range</p>
                    <div className="cu-axis" role="img" aria-label={`Curriculum stage ${stage + 1} of ${STAGES.length}: the range of target velocities is ${Math.round(width * 100)}% of its final width.`}>
                        <span className="cu-zero" />
                        <span className="cu-band" style={{ left: `${50 - width * 50}%`, width: `${width * 100}%` }} />
                        <span className="cu-end cu-end-l">−</span>
                        <span className="cu-end cu-end-m num">0</span>
                        <span className="cu-end cu-end-r">+</span>
                    </div>
                    <div className="cu-steps">
                        <button type="button" className="btn" onClick={() => setStage((s) => Math.max(0, s - 1))} disabled={stage === 0}>
                            ← Narrower
                        </button>
                        <span className="meta num">stage {stage + 1} / {STAGES.length}</span>
                        <button type="button" className="btn" onClick={() => setStage((s) => Math.min(STAGES.length - 1, s + 1))} disabled={stage === STAGES.length - 1}>
                            Gate passed →
                        </button>
                    </div>
                </div>
            </div>
            <div className="figure-foot">
                <p className="pd-legend meta" style={{ marginTop: 0 }}>
                    Simulation only. The stage count and band widths are drawn for illustration; they aren’t the real thresholds, and there’s no reward or performance data here.
                </p>
            </div>
        </div>
    );
}
