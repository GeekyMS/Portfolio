import { Link } from 'react-router-dom';
import Code from '../components/Code';
import { MiniosArchitecture, ProcessLifecycle, TicketDemo } from '../components/diagrams/MiniosFigures';
import SchedulerSim from '../components/diagrams/SchedulerSim';
import { miniosTests, schedulerCompare } from '../content/benchmarks';

const REPO = 'https://github.com/GeekyMS/MiniOS';

export default function MiniOS() {
    const [fifo, rr, cfs] = schedulerCompare.rows;
    return (
        <>
            <div className="prose">
                <p>
                    MiniOS started as the project for H230, an honors systems course. The first version was an ordinary
                    program on my Mac that managed processes: it kept a table of them, decided which one ran next, and
                    later started and stopped real child processes. Then I separated the scheduling logic from
                    everything that assumed macOS, so the same code could run inside a kernel.
                </p>
                <p>
                    The scheduler originally ran on my Mac. The same scheduling code now decides which kernel thread
                    gets to run inside MiniOS, which boots in QEMU on an emulated Raspberry Pi. It’s in active
                    development, and most of the recent work has been about what a program is allowed to do.
                </p>

                <h2 id="part-1">Part 1: processes on a Mac</h2>
                <p>
                    The first part was a process manager in userspace. A process table holds every process and its
                    state, a linked ready queue holds the ones waiting for the CPU, and a manager moves them between
                    states as they’re dispatched, preempted and finished. Processes could be simulated, with a burst
                    of CPU time and a 1 ms tick, or real child processes that the manager stopped and resumed.
                </p>
                <p>
                    The schedulers all sit behind one small interface. The manager asks the scheduler to queue a
                    process, to pick the next one, and on every tick whether the running process should be preempted.
                    Everything else, including the bookkeeping and the statistics, stays in the manager.
                </p>
            </div>

            <Code lang="rust" caption="The scheduler trait in minios-core, trimmed to its four main methods.">
                {`
pub trait Scheduler {
    fn enqueue(&mut self, record: &mut ProcessRecord, now_ms: u64)
        -> Result<(), QueueError>;
    fn dequeue(&mut self, id: ProcId) -> bool;
    fn pick_next(&mut self) -> Option<ProcId>;
    fn on_tick(&mut self, running: &ProcessRecord, ran_ms: u64) -> bool;
}`}
            </Code>

            <div className="prose">
                <p>
                    Because FIFO, Round Robin and CFS are three implementations of the same trait, I could hand all
                    three the same workload and compare what came out. Each process moves through the same four states
                    whichever policy is in charge.
                </p>
            </div>

            <figure className="wide figure">
                <ProcessLifecycle />
            </figure>

            <div className="prose">
                <h2 id="same-workload">The same workload, three policies</h2>
                <p>
                    Four processes arrive at time zero and need {schedulerCompare.jobs.replace(', all arriving at t = 0', '')} of
                    CPU. The simulation uses {schedulerCompare.config}. Here’s what each policy recorded:
                </p>
                <table className="results-table">
                    <thead>
                        <tr>
                            <th scope="col">Policy</th>
                            <th scope="col">Avg wait</th>
                            <th scope="col">Avg turnaround</th>
                            <th scope="col">Avg response</th>
                            <th scope="col">Finish</th>
                            <th scope="col">Preemptions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {schedulerCompare.rows.map((r) => (
                            <tr key={r.id}>
                                <td>{r.policy}</td>
                                <td className="num">{r.wait} ms</td>
                                <td className="num">{r.turnaround} ms</td>
                                <td className="num">{r.response} ms</td>
                                <td className="num">{r.finish} ms</td>
                                <td className="num">{r.preemptions}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p>
                    All three finish at {fifo.finish} ms. The simulated CPU never sits idle, so no policy can do the
                    work faster; it can only change who waits. FIFO runs A to completion first, so B, C and D wait
                    behind 30 ms of work and the average response is {fifo.response} ms. Round Robin brings that down
                    to {rr.response} ms with {rr.preemptions} preemptions, but D still waits 30 ms for its first turn. CFS
                    splits its 20 ms target latency four ways, so each process gets a 5 ms slice and all four have run by
                    15 ms. That’s an average response of {cfs.response} ms, paid for with {cfs.preemptions}{' '}
                    preemptions, the most of the three.
                </p>
                <p>
                    That’s one workload with no I/O, so it isn’t a ranking. It did change how I thought about slice
                    length, though. In the simulator a preemption is free. With real processes, each one cost two
                    signals, one to stop the process and one to resume it.
                </p>
                <p>
                    The simulator below runs a JavaScript port of the same scheduling core, one millisecond at a time.
                    With the default settings it reproduces the table above, and it says so when it finishes. Change
                    the Round Robin slice and you’re off the measured path.
                </p>
            </div>

            <figure className="wide figure">
                <SchedulerSim />
                <figcaption className="caption">
                    Ported from minios-core’s FIFO, Round Robin and CFS code and checked against the recorded table by a
                    test. Vruntime is shown in milliseconds of weighted CPU time. Also in the{' '}
                    <Link to="/lab/scheduler">Lab</Link>.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="part-2">Part 2: moving into a kernel</h2>
                <p>
                    To get the scheduler into a kernel, it had to stop depending on anything a kernel doesn’t have.
                    The code split into a handful of pieces. <code>minios-core</code> is the scheduling core: it’s{' '}
                    <code>no_std</code>, has no <code>unsafe</code> code and no third-party dependencies, and both
                    sides build it unchanged. <code>minios-host</code> is the Mac version, with the simulator, the
                    real processes and the demos. <code>minios-fat</code> reads FAT32 disks, is tested on the Mac,
                    and also builds the disk images. <code>kernel</code> is the bare-metal Raspberry Pi kernel, and{' '}
                    <code>user</code> holds the Rust programs that run on MiniOS.
                </p>
            </div>

            <figure className="wide figure">
                <MiniosArchitecture />
            </figure>

            <div className="prose">
                <p>
                    Right now the kernel boots in QEMU with Raspberry Pi 3 and Pi 4 configurations. It has serial
                    output, interrupts and a timer, protected kernel memory, kernel threads scheduled by CFS, locks,
                    and stacks with guard pages underneath them. User programs run isolated in their own memory. The
                    file system is one of those programs: it reads FAT32 from a disk built into the kernel, or from
                    the emulated SD card through a small driver. On top of that sits a shell with <code>ls</code>,{' '}
                    <code>cat</code>, <code>ps</code> and <code>echo</code>.
                </p>
            </div>

            <Code lang="text" caption="From the MiniOS README: the shell on the emulated Pi 3, reading the SD card and the built-in disk.">
                {`
minios> ls card:
[ls] DOCS/
[ls] SECRET/
[ls] README.TXT          21 bytes
program ls ended: exited with code 0
minios> cat mem:DOCS/NOTE.TXT
[cat] this note lives in DOCS, the only folder reader was given
program cat ended: exited with code 0`}
            </Code>

            <div className="prose">
                <p>
                    All of this has run on emulated hardware only. I haven’t booted it on a physical Pi yet, and the
                    known gaps that need one, like SD card timing and the real serial speed, are written down in the
                    repository rather than guessed at.
                </p>

                <h2 id="tickets">What a program is allowed to touch</h2>
                <p>
                    Security is the point of MiniOS, so permissions came early. A program starts with nothing. What
                    it can reach is a list the kernel keeps for it, and the program only holds numbers into its own
                    list, which I call tickets. A stolen or guessed number is useless to another program, because it
                    points into the wrong list.
                </p>
                <p>
                    Files work the same way. The file system runs as an ordinary program, reached by messages, and a
                    ticket for a folder reaches only that folder. There’s no path that starts from the top, and{' '}
                    <code>..</code> never climbs above the folder you hold. The kernel stamps each message with the
                    ticket it came through, so one program can’t pass for another. New programs are started with{' '}
                    <code>spawn</code>, where the parent lists exactly what the child gets, rather than{' '}
                    <code>fork</code>, where the child inherits everything.
                </p>
                <p>
                    The shell is where this shows. It’s the only program that can read the keyboard, and when you type
                    a command, it opens what the line names and hands the command a ticket for exactly that.{' '}
                    <code>cat DOCS/NOTE.TXT</code> gets that one file; <code>ls DOCS</code> gets that one folder.
                </p>
            </div>

            <figure className="wide figure">
                <TicketDemo />
                <figcaption className="caption">
                    A simplified model of the rules, not MiniOS output. The folder names come from the demo card; the file
                    inside DOCS is made up.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="testing">Testing by attacking</h2>
                <p>
                    The rule I hold MiniOS to is that a defense doesn’t count until a test has attacked it and the
                    attack failed. Every defense in the security document names the test that attacks it, and a test
                    of its own fails if a named test goes missing. Memory that’s writable is never executable, every
                    stack has an unmapped guard page under it, and pages are wiped before a program gets them.
                </p>
                <p>
                    The latest milestone, B8, attacked everything again with hostile programs running in QEMU: one
                    that reads and writes another program’s memory, one that prints as fast as it can, one that walks
                    away from a call and then calls again, and one that makes 4,000 random requests and checks each
                    answer against a model of the tickets it should hold. I also removed seven defenses on purpose,
                    each in its own copy, to check that a test would notice. Each one was caught.
                </p>
                <table className="results-table">
                    <caption className="meta">
                        Passing tests at milestone {miniosTests.milestone}, recorded{' '}
                        {new Date(`${miniosTests.date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. A dated
                        count, not a running total.
                    </caption>
                    <tbody>
                        {miniosTests.parts.map(([k, v]) => (
                            <tr key={k}>
                                <td>{k}</td>
                                <td className="num">{v}</td>
                            </tr>
                        ))}
                        <tr className="is-total">
                            <td>Total</td>
                            <td className="num">{miniosTests.total}</td>
                        </tr>
                    </tbody>
                </table>

                <h2 id="next">What’s next</h2>
                <p>
                    Files are read-only for now, which rules out a whole class of problems until writing is designed
                    properly. The next milestone is a port to an x86-64 PC.
                </p>
                <p>
                    The <a href={`${REPO}/blob/main/EXPERIMENTS.md`}>experiment log</a> has every milestone’s results,
                    including the bugs I found in my own code along the way, and the{' '}
                    <a href="https://github.com/GeekyMS/H230-Discussions">H230 discussion notes</a> have the course
                    material it grew out of.
                </p>
            </div>
        </>
    );
}
