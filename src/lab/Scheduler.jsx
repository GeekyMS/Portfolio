import { Link } from 'react-router-dom';
import SchedulerSim from '../components/diagrams/SchedulerSim';
import { schedulerCompare } from '../content/benchmarks';

export default function Scheduler() {
    return (
        <>
            <figure className="wide figure" style={{ marginTop: 0 }}>
                <SchedulerSim />
            </figure>
            <div className="prose">
                <h2 id="reading">How to read it</h2>
                <p>
                    Four processes arrive at time zero: {schedulerCompare.jobs.replace(', all arriving at t = 0', '')}. Each
                    tick is one millisecond. The cards move from the ready queue to the CPU when they’re dispatched and back
                    when they’re preempted. The Gantt chart underneath has one row per process, with a vermilion tick
                    wherever a process was preempted.
                </p>
                <p>
                    FIFO never preempts. Round Robin preempts when a process has used its whole slice and someone else is
                    waiting. CFS orders the queue by vruntime, the CPU time each process has had so far, and gives each one
                    a share of a 20 ms target latency, at least 2 ms.
                </p>
                <p>
                    The thing to notice is the finish time. It’s 65 ms under every policy, because the CPU is never idle.
                    What changes is who waits, and for how long.
                </p>
                <h2 id="where">Where it comes from</h2>
                <p>
                    It’s a JavaScript port of the scheduling core in <Link to="/work/minios">MiniOS</Link>, including its
                    tie-breaking and its integer averages, and a test checks that it reproduces the table recorded in the
                    MiniOS experiment log. With a different Round Robin slice there’s no recorded result to compare with,
                    and the simulator says so.
                </p>
            </div>
        </>
    );
}
