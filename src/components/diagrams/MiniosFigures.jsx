import { useState } from 'react';

/* --------------------------------------------------------------------------
 * The shared core. Which crate runs where, drawn from the MiniOS README.
 * ------------------------------------------------------------------------ */

export function MiniosArchitecture() {
    return (
        <div className="figure-frame mx">
            <svg viewBox="0 0 760 346" className="mx-svg" role="img" aria-labelledby="mx-title mx-desc">
                <title id="mx-title">How the MiniOS crates fit together</title>
                <desc id="mx-desc">
                    minios-core, the scheduler core, is used by both minios-host on macOS and the bare-metal kernel. minios-fat,
                    the FAT32 reader, is used by the file system program and tested on the Mac. The programs in user are compiled
                    into the kernel and run in userspace.
                </desc>
                <defs>
                    <marker id="mx-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                        <path d="M0 1 L9 5 L0 9" className="mx-arrowhead" />
                    </marker>
                </defs>

                {/* macOS */}
                <rect x="10" y="14" width="290" height="118" className="mx-env" />
                <text x="24" y="36" className="mx-env-label">macOS, a normal program</text>
                <Box x={30} y={52} w={250} h={62} title="minios-host" sub="simulator · child processes · demos" />

                {/* QEMU */}
                <rect x="340" y="14" width="410" height="318" className="mx-env" />
                <text x="354" y="36" className="mx-env-label">QEMU · emulated Raspberry Pi 3 / Pi 4</text>
                <rect x="360" y="52" width="370" height="76" className="mx-box mx-priv" />
                <text x="376" y="76" className="mx-title-t">kernel</text>
                <text x="376" y="96" className="mx-sub">boot · interrupts · timer · memory</text>
                <text x="376" y="112" className="mx-sub">threads · tickets</text>
                <text x="716" y="76" className="mx-tag" textAnchor="end">EL1</text>
                <path d="M700 128 V 234" className="mx-line" markerEnd="url(#mx-arrow)" />
                <text x="690" y="152" className="mx-sub" textAnchor="end">starts and schedules them,</text>
                <text x="690" y="166" className="mx-sub" textAnchor="end">answers their requests</text>
                <line x1="360" y1="184" x2="730" y2="184" className="mx-boundary" />
                <text x="364" y="178" className="mx-sub">privilege boundary</text>
                <rect x="360" y="240" width="370" height="76" className="mx-box mx-user" />
                <text x="376" y="264" className="mx-title-t">user/</text>
                <text x="376" y="284" className="mx-sub">fs · shell · ls · cat · ps · echo · test programs</text>
                <text x="376" y="302" className="mx-sub">each in its own memory, with only its tickets</text>
                <text x="716" y="264" className="mx-tag" textAnchor="end">EL0</text>

                {/* minios-core, compiled into both sides */}
                <rect x="30" y="172" width="250" height="70" className="mx-box mx-core" />
                <text x="46" y="196" className="mx-title-t">minios-core</text>
                <text x="46" y="216" className="mx-sub">FIFO · Round Robin · CFS</text>
                <text x="46" y="232" className="mx-sub">no_std · no unsafe · no dependencies</text>
                <path d="M110 172 V 120" className="mx-line mx-shared" markerEnd="url(#mx-arrow)" />
                <text x="118" y="152" className="mx-sub mx-accent">same code</text>
                <path d="M280 190 H 314 Q 324 190 324 180 V 100 Q 324 90 334 90 H 354" className="mx-line mx-shared" markerEnd="url(#mx-arrow)" />
                <text x="316" y="140" className="mx-sub mx-accent" textAnchor="middle" transform="rotate(-90 316 140)">same code</text>

                {/* minios-fat */}
                <Box x={30} y={276} w={170} h={48} title="minios-fat" sub="FAT32 reader" small />
                <path d="M200 300 H 354" className="mx-line mx-thin" markerEnd="url(#mx-arrow)" />
                <text x="212" y="292" className="mx-sub">runs inside fs</text>
            </svg>
            <p className="figure-foot meta">
                Arrows point from a crate to where it’s used. The scheduler core is compiled into both sides unchanged; the
                FAT32 reader is tested on the Mac and runs inside the file system program.
            </p>
        </div>
    );
}

function Box({ x, y, w, h, title, sub, small }) {
    return (
        <g>
            <rect x={x} y={y} width={w} height={h} className="mx-box" />
            <text x={x + 14} y={y + (small ? 20 : 24)} className="mx-title-t">
                {title}
            </text>
            <text x={x + 14} y={y + (small ? 38 : 44)} className="mx-sub">
                {sub}
            </text>
        </g>
    );
}

/* --------------------------------------------------------------------------
 * Process lifecycle: the four states and eight transitions minios-core allows
 * (process.rs, ProcState::transition).
 * ------------------------------------------------------------------------ */

export function ProcessLifecycle() {
    return (
        <div className="figure-frame mx">
            <svg viewBox="0 0 712 230" className="mx-svg" role="img" aria-labelledby="pl-title pl-desc">
                <title id="pl-title">Process states in minios-core</title>
                <desc id="pl-desc">
                    A process is created Ready. Ready goes to Running when it is dispatched; Running goes back to Ready when it
                    is preempted. Ready and Running can both be Stopped, and Stopped goes back to Ready. Any of the three can end
                    in Exited.
                </desc>
                <defs>
                    <marker id="pl-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                        <path d="M0 1 L9 5 L0 9" className="mx-arrowhead" />
                    </marker>
                </defs>
                <text x="20" y="64" className="mx-sub">created</text>
                <path d="M72 60 H 112" className="mx-line" markerEnd="url(#pl-arrow)" />
                <State x={116} y={38} label="Ready" />
                <State x={356} y={38} label="Running" accent />
                <State x={236} y={150} label="Stopped" />
                <State x={516} y={150} label="Exited" final />
                <path d="M226 50 H 352" className="mx-line" markerEnd="url(#pl-arrow)" />
                <text x="289" y="42" textAnchor="middle" className="mx-sub">dispatch</text>
                <path d="M352 74 H 226" className="mx-line" markerEnd="url(#pl-arrow)" />
                <text x="289" y="92" textAnchor="middle" className="mx-sub">preempt</text>
                <path d="M160 82 Q 170 160 232 170" className="mx-line mx-thin" markerEnd="url(#pl-arrow)" markerStart="url(#pl-arrow)" />
                <path d="M400 82 Q 390 160 346 170" className="mx-line mx-thin" markerEnd="url(#pl-arrow)" />
                <path d="M466 66 Q 560 70 566 146" className="mx-line" markerEnd="url(#pl-arrow)" />
                <path d="M346 186 H 512" className="mx-line mx-thin" markerEnd="url(#pl-arrow)" />
                <path d="M171 82 Q 200 222 520 192" className="mx-line mx-thin mx-dash" markerEnd="url(#pl-arrow)" />
                <text x="574" y="110" className="mx-sub">burst used up</text>
                <text x="574" y="124" className="mx-sub">or the process ended</text>
            </svg>
            <p className="figure-foot meta">
                Every other move is refused by <code>transition()</code>. The schedulers only ever see Ready and Running: they
                pick from the Ready queue and vote on whether the running process should be preempted.
            </p>
        </div>
    );
}

function State({ x, y, label, accent, final }) {
    return (
        <g className={`pl-state ${accent ? 'is-accent' : ''} ${final ? 'is-final' : ''}`}>
            <rect x={x} y={y} width="110" height="44" rx="22" />
            <text x={x + 55} y={y + 27} textAnchor="middle">
                {label}
            </text>
        </g>
    );
}

/* --------------------------------------------------------------------------
 * Tickets. A simplified model of the rules in MiniOS's DECISIONS.md (D66, D81,
 * D95): the shell opens what a command line names and hands the command a
 * ticket for that alone. The file tree is made up for the example.
 * ------------------------------------------------------------------------ */

const TREE = [
    { path: 'card:', depth: 0, dir: true },
    { path: 'card:DOCS', depth: 1, dir: true },
    { path: 'card:DOCS/NOTE.TXT', depth: 2 },
    { path: 'card:SECRET', depth: 1, dir: true },
    { path: 'card:SECRET/…', depth: 2 },
    { path: 'card:README.TXT', depth: 1 },
];

const LINES = [
    {
        id: 'ls-root',
        line: 'ls card:',
        ticket: 'card:',
        kind: 'folder',
        result: 'ok',
        note: 'The line names the whole data section, so that’s the ticket ls gets. It can list everything under it.',
    },
    {
        id: 'ls-docs',
        line: 'ls card:DOCS',
        ticket: 'card:DOCS',
        kind: 'folder',
        result: 'ok',
        note: 'Same command, narrower line. ls now holds a ticket for DOCS and nothing else on the card.',
    },
    {
        id: 'cat-note',
        line: 'cat card:DOCS/NOTE.TXT',
        ticket: 'card:DOCS/NOTE.TXT',
        kind: 'file',
        result: 'ok',
        note: 'cat gets that one file. It can’t go looking for others, because it was never handed anything else.',
    },
    {
        id: 'climb',
        line: 'reader, holding DOCS, asks for ../SECRET',
        ticket: 'card:DOCS',
        kind: 'folder',
        result: 'refused',
        target: 'card:SECRET',
        note: 'There is no path that starts from the top, and .. never climbs above the folder held. The file system says no.',
    },
];

const within = (path, ticket) => path === ticket || path.startsWith(ticket.endsWith(':') ? ticket : `${ticket}/`);

export function TicketDemo() {
    const [sel, setSel] = useState('ls-docs');
    const line = LINES.find((l) => l.id === sel);
    return (
        <div className="figure-frame tk">
            <div className="figure-bar">
                <div className="seg seg-wrap" role="group" aria-label="Command line">
                    {LINES.map((l) => (
                        <button key={l.id} type="button" aria-pressed={sel === l.id} onClick={() => setSel(l.id)} className={l.result === 'refused' ? 'is-optional' : ''}>
                            {l.id === 'climb' ? 'Try to climb out' : l.line}
                        </button>
                    ))}
                </div>
                <span className="tag-illustrative">Simplified model · made-up files</span>
            </div>
            <div className="tk-body">
                <div className="tk-flow" aria-hidden="true">
                    <span className="tk-node">shell</span>
                    <span className="tk-arrow">
                        hands a <b>{line.kind} ticket</b>
                    </span>
                    <span className="tk-node is-cmd">{line.line.split(' ')[0]}</span>
                    <span className="tk-arrow">asks through it</span>
                    <span className="tk-node">fs</span>
                </div>
                <ul className="tk-tree" aria-label="What the ticket reaches">
                    {TREE.map((n) => {
                        const reach = within(n.path, line.ticket);
                        const isTarget = line.target === n.path;
                        return (
                            <li key={n.path} className={`${reach ? 'is-reach' : ''} ${isTarget ? 'is-refused' : ''}`} style={{ '--depth': n.depth }}>
                                <code>{n.depth === 0 ? n.path : n.path.split('/').pop().replace('card:', '')}{n.dir && n.depth > 0 ? '/' : ''}</code>
                                <span className="meta">{isTarget ? 'refused' : reach ? 'reachable' : ''}</span>
                            </li>
                        );
                    })}
                </ul>
                <div className="tk-side" aria-live="polite">
                    <p className="meta">
                        <span className="mono">minios&gt; {line.id === 'climb' ? '…' : line.line}</span>
                    </p>
                    <p>{line.note}</p>
                    <p className="meta tk-small">
                        The program only holds a number into its own list. The list lives in the kernel, which stamps every
                        message to the file system with the ticket it came through.
                    </p>
                </div>
            </div>
        </div>
    );
}

export function MiniosPreview() {
    return (
        <svg viewBox="0 0 300 120" className="lab-preview" aria-hidden="true">
            <text x="0" y="16" className="lab-axis">
                ready queue → cpu
            </text>
            {['A', 'B', 'C'].map((n, i) => (
                <g key={n}>
                    <rect x="4" y={28 + i * 28} width="80" height="22" className="lab-cell is-live" />
                    <text x="14" y={43 + i * 28} className="lab-axis">
                        {n}
                    </text>
                </g>
            ))}
            <path d="M92 66 H 150" className="lab-arc" />
            <rect x="156" y="44" width="120" height="44" className="lab-cell is-active" />
            <text x="170" y="70" className="lab-axis">
                D · running
            </text>
        </svg>
    );
}
