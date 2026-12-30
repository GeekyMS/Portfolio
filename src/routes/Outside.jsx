import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHead } from '../lib/head';
import { prefersReducedMotion } from '../lib/motion';
import { mountCube } from '../lib/twistCube';
import { Barbell, RaceCar, Reader, Terrain } from '../components/art/OutsideArt';
import { CENTER_HEX, hexes } from '../lib/terrain';

const FACE_NAMES = { U: 'Up', R: 'Right', F: 'Front', D: 'Down', L: 'Left', B: 'Back' };
const JUMPS = ['Speedcubing', 'Formula 1', 'Lifting', 'Gaming', 'Tinkering'];

function Cube() {
    const refs = useRef({});
    const ref = (name) => (node) => {
        refs.current[name] = node;
    };
    const hintId = useId();

    useEffect(() => {
        const controller = new AbortController();
        mountCube(refs.current, controller.signal);
        return () => controller.abort();
    }, []);

    return (
        <section className="hobby cubing">
            <div className="personal-copy">
                <div className="tag">Speedcubing &nbsp; / &nbsp; 3 × 3</div>
                <h2 aria-label="11.32 seconds">
                    11<span className="dot">.</span>32<span className="unit">s</span>
                </h2>
                <p>
                    That’s my best time on a 3×3. I use CFOP and solve on a MoYu WeiLong WR M MagLev. Think you can beat
                    it?
                </p>
                <div className="scores">
                    <div>
                        <span>Your time</span>
                        <b ref={ref('time')}>0.00</b>
                    </div>
                    <div>
                        <span>Turns</span>
                        <b ref={ref('moves')}>0</b>
                    </div>
                    <div>
                        <span>Best here</span>
                        <b ref={ref('best')}>—</b>
                    </div>
                </div>
                <div className="tools">
                    <button type="button" className="solid" ref={ref('mix')}>
                        Scramble
                    </button>
                    <button type="button" className="under" ref={ref('undo')} disabled>
                        Undo
                    </button>
                    <button type="button" className="under" ref={ref('reverse')} disabled>
                        Auto-solve
                    </button>
                    <button type="button" className="under" ref={ref('clear')}>
                        Reset
                    </button>
                </div>
                <div className="cube-message" role="status" ref={ref('message')}>
                    Scramble to race, or try a turn for fun.
                </div>
                <details hidden ref={ref('mixshow')}>
                    <summary>Scramble sequence</summary>
                    <span className="mono" ref={ref('algorithm')} />
                </details>
            </div>
            <div className="puzzle">
                <canvas
                    className="twisty"
                    ref={ref('canvas')}
                    width="960"
                    height="740"
                    aria-label="Rotatable 3 by 3 puzzle"
                    aria-describedby={hintId}
                    tabIndex={0}
                />
                <div className="line cube-hint" id={hintId}>
                    <span>Drag to look around · Tap a face to turn</span>
                    <button type="button" className="under" ref={ref('recenter')}>
                        Reset view
                    </button>
                </div>
                <div className="cube-turns" ref={ref('turns')}>
                    {[false, true].map((inv) =>
                        Object.keys(FACE_NAMES).map((f) => (
                            <button
                                type="button"
                                key={f + inv}
                                data-move={f + (inv ? "'" : '')}
                                aria-label={`${FACE_NAMES[f]} ${inv ? 'counterclockwise' : 'clockwise'}`}
                            >
                                {inv ? `${f}′` : f}
                            </button>
                        )),
                    )}
                </div>
                <details>
                    <summary>Controls &amp; notation</summary>
                    <p>
                        U, R, F, D, L and B turn the up, right, front, down, left and back faces clockwise as seen from
                        that face. The letters on the centers stay with the faces as you look around. Use the second row
                        (′) or hold Shift for the opposite turn.
                    </p>
                    <p>
                        Focus the cube and use arrow keys to rotate the view. The timer starts with the first turn after
                        a scramble. Your best unassisted time is saved in this browser.
                    </p>
                </details>
            </div>
        </section>
    );
}

function Airflow() {
    const [flowing, setFlowing] = useState(false);
    return (
        <div className={flowing ? 'demo flowing' : 'demo'}>
            <RaceCar />
            <div className="line">
                <button type="button" className="solid" aria-pressed={flowing} onClick={() => setFlowing((f) => !f)}>
                    {flowing ? 'Hide airflow' : 'Show airflow'}
                </button>
                <span className="mono">Illustrative flow lines</span>
            </div>
        </div>
    );
}

function Plates() {
    const [pairs, setPairs] = useState(2);
    return (
        <div className="demo">
            <Barbell pairs={pairs} />
            <div className="line">
                <button type="button" className="smallbox" aria-label="Remove two 20 kg plates" disabled={!pairs} onClick={() => setPairs((p) => p - 1)}>
                    −
                </button>
                <span className="weight" role="status">
                    {`${20 + pairs * 40} kg`}
                </span>
                <button type="button" className="smallbox" aria-label="Add two 20 kg plates" disabled={pairs === 4} onClick={() => setPairs((p) => p + 1)}>
                    +
                </button>
            </div>
            <div className="mono legend">20 kg bar · 20 kg per plate</div>
        </div>
    );
}

function MapGame() {
    const [seen, setSeen] = useState(() => hexes.map((c) => c.startsSeen));
    const count = seen.filter(Boolean).length;
    const all = count === hexes.length;
    const see = (i) => setSeen((s) => (s[i] ? s : s.map((v, j) => v || j === i)));
    return (
        <div className="demo">
            <Terrain seen={seen} onSee={see} />
            <div className="line">
                <button type="button" className="solid" onClick={() => setSeen(hexes.map((c) => !all || c.id === CENTER_HEX))}>
                    {all ? 'Reset map' : 'Reveal map'}
                </button>
                <span className="mono">
                    {`${count} / ${hexes.length} tiles`}
                </span>
            </div>
            <div className="legend">Hover or tap a tile to explore.</div>
        </div>
    );
}

function ExplodedReader() {
    const [value, setValue] = useState(56);
    const [hover, setHover] = useState(false);
    const inputId = useId();
    const spread = hover ? 100 : value;
    return (
        <div className="demo reader-demo">
            <Reader
                spread={spread}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
                onPointerLeave={() => setHover(false)}
            />
            <div className="line">
                <label htmlFor={inputId}>Assembled</label>
                <input
                    type="range"
                    min="0"
                    max="100"
                    value={value}
                    id={inputId}
                    aria-label="Separate e-reader layers"
                    style={{ '--at': `${spread}%` }}
                    onChange={(e) => setValue(Number(e.target.value))}
                />
                <span>Exploded</span>
            </div>
            <div className="mono legend">Concept sketch · E-reader</div>
        </div>
    );
}

export default function Outside() {
    useHead({
        title: 'Outside of work',
        path: '/outside',
        description:
            'Speedcubing, Formula 1, lifting, gaming and tinkering. My best 3×3 solve is 11.32 seconds; there’s a cube on the page to try.',
    });
    const sections = useRef(null);
    const jump = (i) => {
        const target = sections.current.querySelectorAll('.hobby')[i];
        target.scrollIntoView({ behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    };

    return (
        <div className="outside" ref={sections}>
            <div className="personal-head">
                <div>
                    <div className="over">About me</div>
                    <h1>
                        Outside of work<span className="dot">.</span>
                    </h1>
                </div>
                <Link className="under" to="/about">
                    My background
                </Link>
            </div>
            <div className="hobby-nav">
                {JUMPS.map((txt, i) => (
                    <button type="button" key={txt} onClick={() => jump(i)}>
                        {txt}
                    </button>
                ))}
            </div>
            <Cube />
            <section className="hobby">
                <div className="personal-copy">
                    <div className="tag">Formula 1</div>
                    <h2>
                        Hamilton, easily<span className="dot">.</span>
                    </h2>
                    <p>
                        Picking a team is harder. I like Ferrari. I also like Red Bull. I’m much more consistent about
                        rooting for Lewis.
                    </p>
                    <p>
                        The turbo-hybrid era is my favorite. I’m especially into the aero side of things. Teams can try a
                        whole bunch of designs in software using computational fluid dynamics, then spend their limited
                        wind tunnel time on the ones that look most promising.
                    </p>
                </div>
                <Airflow />
            </section>
            <section className="hobby">
                <div className="personal-copy">
                    <div className="tag">Lifting</div>
                    <h2>
                        After the gym<span className="dot">.</span>
                    </h2>
                    <p>
                        I mostly lift because I have more energy when I leave the gym than when I walked in. Being able to
                        see the results in the mirror is a pretty nice bonus.
                    </p>
                    <p>I got curious enough about exercise science to take a kinesiology class at UMass.</p>
                </div>
                <Plates />
            </section>
            <section className="hobby">
                <div className="personal-copy">
                    <div className="tag">Gaming</div>
                    <h2>
                        One more turn<span className="dot">.</span>
                    </h2>
                    <p>
                        Valorant and Fortnite are peak. I’m also a big fan of Civilization, although it’s been ages since
                        I’ve sat down to play any of them.
                    </p>
                </div>
                <MapGame />
            </section>
            <section className="hobby">
                <div className="personal-copy">
                    <div className="tag">Tinkering</div>
                    <h2>
                        I could build that<span className="dot">.</span>
                    </h2>
                    <p>
                        I saw how much a reMarkable cost and started looking into building my own e-reader. I’m still not
                        sure how much money that would’ve saved me.
                    </p>
                    <p>
                        I also mess around with home automation and spend a fair bit of time getting{' '}
                        <Link className="under" to="/uses">
                            my terminal
                        </Link>{' '}
                        just right.
                    </p>
                </div>
                <ExplodedReader />
            </section>
            <div className="links">
                <Link to="/about">About me</Link>
                <Link to="/work">Work</Link>
                <Link to="/uses">My setup</Link>
                <button type="button" className="under" onClick={() => jump(0)}>
                    Back to the cube
                </button>
            </div>
        </div>
    );
}
