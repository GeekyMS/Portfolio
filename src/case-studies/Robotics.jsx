import Curriculum from '../components/diagrams/Curriculum';
import { robotics } from '../content/benchmarks';

export default function Robotics() {
    return (
        <>
            <div className="prose">
                <p>
                    I joined the UMass Robotics Club’s software research team in September 2026. The project I’m on
                    trains a quadruped to walk where a joystick tells it to, with reinforcement learning, in
                    simulation. It’s ongoing.
                </p>

                <h2 id="setup">The setup</h2>
                <p>
                    The policy is trained with PPO across {robotics.envs.toLocaleString('en-US')} MuJoCo simulations
                    running in parallel. Each simulated robot gets a target velocity, the way a joystick would give
                    one, and the policy learns to follow it.
                </p>

                <h2 id="curriculum">The curriculum</h2>
                <p>
                    I implemented a curriculum over those targets. The range of target velocities starts narrow and
                    widens in steps. Two signals decide when to widen it: tracking error, and how often the robots
                    fall.
                </p>
            </div>

            <figure className="wide figure">
                <Curriculum />
                <figcaption className="caption">
                    A schematic of the training loop. There’s no footage or training data here yet.
                </figcaption>
            </figure>

            <div className="prose">
                <p>
                    Everything here is simulation. I don’t have results to report yet, so this page doesn’t claim
                    any.
                </p>
            </div>
        </>
    );
}
