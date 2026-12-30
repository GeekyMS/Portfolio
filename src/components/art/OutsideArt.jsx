import { useId } from 'react';
import { hexes } from '../../lib/terrain.js';

// Drawings for /outside. Geometry, path data and viewBoxes are copied from
// the approved reference; only the markup is JSX.

const range = (n) => Array.from({ length: n }, (_, i) => i);

function Wheel({ x, r }) {
    return (
        <g transform={`translate(${x} 220) scale(${r})`}>
            <circle r="55" fill="#171917" stroke="#aaa89e" />
            <circle r="46" stroke="#eee9df" strokeWidth="1.7" strokeDasharray="46 10 18 7" transform="rotate(18)" fill="none" />
            <circle r="34" stroke="#a5a49e" strokeWidth="1.7" fill="#323332" />
            {range(12).map((i) => (
                <path key={i} d="M-3 -8L-5 -30H2L3 -8Z" fill="#a8a79f" stroke="#131311" transform={`rotate(${i * 30})`} />
            ))}
            <circle r="14" fill="#272722" stroke="#c0c0bc" />
            <circle r="6" fill="#f64b1c" stroke="none" />
        </g>
    );
}

const streams = [
    'M-30 73 C182 68 210 75 322 64 S532 89 716 76',
    'M-30 103 Q120 99 212 91 T377 81 C486 100 499 106 547 94 S653 96 710 102',
    'M-30 135 C99 138 218 111 308 100 S431 146 535 115 S635 128 710 122',
    'M-30 175 C60 177 94 136 177 136 S259 112 306 115 S413 160 517 137 S600 138 710 147',
    'M-30 219 C49 221 77 155 156 150 S239 137 274 144 Q293 147 305 131',
    'M-30 261 L35 261 Q63 266 91 268',
    'M-10 284 C128 284 455 294 592 283 T720 265',
];

export function RaceCar() {
    const carbon = `carbon-${useId().replace(/:/g, '')}`;
    return (
        <svg viewBox="0 0 680 340" role="img" aria-label="Side profile of a fictional open-wheel racing car with schematic airflow lines">
            <defs>
                <pattern id={carbon} patternUnits="userSpaceOnUse" width="4" height="4">
                    <path d="M0 4 4 0" stroke="#1d1d19" strokeWidth=".65" />
                </pattern>
            </defs>
            <g stroke="currentColor" opacity=".4" strokeWidth=".8">
                <path d="M32 277H648M150 300V52M523 300V52" strokeDasharray="4 6" />
                <path d="M150 307H523m0 -6v12M150 301v12" />
            </g>
            <g stroke="#1a1b18" strokeWidth="2" strokeLinejoin="round">
                <path fill="#21211e" d="M40 255 84 244 177 186 235 188 232 244 438 242 514 221 613 214 595 240 520 251 470 259 227 259 210 207 82 254 87 268 28 267 28 263Z" />
                <path fill="#ebeae0" d="M53 241Q69 223 163 194L246 167 279 167Q290 187 319 164L348 124H371L484 158 530 190 603 195 593 217 490 227 429 245 217 245 202 213 155 211 65 244Z" />
                <path fill="#fa4b19" d="M44 239 229 176 283 176 290 188 323 171 380 177 485 206 454 231 357 204 253 201 206 207 151 205Z" />
                <path fill="#252621" d="M276 169 319 168 351 122 374 124 346 141 340 159 322 179 282 179Z" />
                <path d="M266 166Q265 151 289 151L320 151 328 166M271 153 277 172" strokeWidth="6" fill="none" />
                <path d="M330 183 363 184 399 202 342 201Z" fill="#171914" />
                <path d="M224 245 229 207 253 215 268 241 348 245M372 214 436 226 474 222 447 246H376Z" fill={`url(#${carbon})`} />
                <path d="M564 226 587 166 575 149 628 150 622 213 610 222Z" fill="#252623" />
                <path d="M567 145H636L624 178H590Z" fill="#fa4b19" />
                <path fill="#22211e" d="M34 240 84 232 97 264H32Z" />
                <path d="M37 248 80 240M578 157H624" stroke="#f6f4eb" />
                <Wheel x={150} r={0.96} />
                <Wheel x={523} r={1.04} />
            </g>
            <text x="244" y="198" fontFamily="var(--mono)" fill="#171915" fontWeight="bold" fontSize="19" transform="skewX(-7)">
                RA
            </text>
            {streams.map((d) => (
                <path key={d} d={d} className="stream" fill="none" stroke="var(--hot)" strokeWidth="1.3" />
            ))}
        </svg>
    );
}

function BarSide({ s, pairs }) {
    return (
        <g transform={`translate(330 175) scale(${s} 1)`}>
            <rect x="157" y="-17" width="111" height="34" fill="#d9d9d1" />
            <ellipse cx="268" rx="8" ry="17" fill="#f5f4ea" />
            {range(21).map((i) => (
                <path key={i} d={`M${163 + i * 5} -15v30`} strokeWidth=".6" />
            ))}
            {range(4).map((i) => (
                <g key={i} className={i < pairs ? 'plate loaded' : 'plate'} style={{ '--offset': `${i * 23 + 168}px` }}>
                    <rect x="0" y="-102" width="22" height="204" fill={i === 0 ? '#f75522' : '#393a36'} />
                    <ellipse rx="29" ry="102" fill="#272924" />
                    <ellipse cx="22" rx="29" ry="102" fill={i === 0 ? '#fa5520' : '#242623'} />
                    <ellipse cx="22" rx="25" ry="96" fill="none" stroke="#b9b8ae" />
                    <ellipse cx="22" rx="19" ry="74" fill="none" stroke="#b9b8ae" />
                    <ellipse cx="22" rx="11" ry="36" fill="#a6a79d" />
                    <ellipse cx="22" rx="6" ry="21" fill="#252522" />
                    <path d="M24 -16H47V16H24Q14 0 24 -16Z" fill="#efefe8" />
                    <ellipse cx="47" rx="7" ry="16" fill="#bdbdb7" />
                </g>
            ))}
        </g>
    );
}

// `pairs` is how many matched pairs of plates are on the bar (0–4).
export function Barbell({ pairs }) {
    return (
        <svg viewBox="0 0 660 340" role="img" aria-label="Adjustable barbell viewed from the side">
            <g fill="none" stroke="currentColor" strokeWidth="1" opacity=".42">
                <path d="M22 175H638M160 41V295M500 41V295" strokeDasharray="4 5" />
                <path d="M160 56H500m0-6v12M160 50v12" />
            </g>
            <g stroke="#171817" strokeWidth="1.6">
                <rect x="150" y="166" width="360" height="18" rx="3" fill="#cdcdc6" />
                <path d="M156 170H503" stroke="white" strokeWidth="3" />
                {range(2).map((j) =>
                    range(29).map((i) => <path key={`${j}-${i}`} strokeWidth=".8" d={`M${186 + j * 200 + i * 3} 167l-5 16m0 -16 5 16`} />),
                )}
                <BarSide s={-1} pairs={pairs} />
                <BarSide s={1} pairs={pairs} />
            </g>
        </svg>
    );
}

const HEX_SHAPE = '0,-30 37,-15 37,15 0,30 -37,15 -37,-15';
const TOPS = { forest: '#bcbfb0', water: '#ff794b', peak: '#d4d2c5', hill: '#edeadf', house: '#fbf8ec' };

function TileIcon({ kind }) {
    if (kind === 'water') return <path d="M-21 0q6 5 12 0t12 0t12 0M-12 7q6 5 12 0t12 0" fill="none" />;
    if (kind === 'peak')
        return (
            <>
                <path d="M-29 6 -9 -31 4 -9 13 -20 30 5 0 18Z" fill="#f7f6f0" />
                <path d="M-9 -31 -7 6 11 10 4 -9ZM13 -20 17 6 30 5Z" fill="#32342e" />
            </>
        );
    if (kind === 'forest')
        return range(3).map((i) => (
            <g key={i} transform={`translate(${i * 15 - 15} ${i % 2 ? 9 : -3})`}>
                <path d="M0 6V14M-9 6 0 -22 9 6Z" fill="#555a50" />
            </g>
        ));
    if (kind === 'house')
        return (
            <>
                <path d="M-12 8V-10L0 -21 13 -10V8L0 15Z" fill="#fdfaf0" />
                <path d="M0 15V-2L13 -10V8Z" fill="#55554c" />
                <path d="M-12 -10 0 -2 13 -10 0 -21Z" fill="#ff531e" />
            </>
        );
    return <path d="M-22 7q12 -32 36 0M1 5q12 -20 24 0" fill="#d8d7ca" />;
}

// `seen[i]` says whether tile i is uncovered; `onSee(i)` uncovers one.
export function Terrain({ seen, onSee }) {
    return (
        <svg viewBox="0 0 670 385" role="img" aria-label="An isometric landscape of 37 hexagonal tiles">
            <g stroke="#1e201b" strokeWidth="1.35" strokeLinejoin="round">
                {hexes.map((c) => (
                    <g
                        key={c.id}
                        transform={`translate(${c.x} ${c.y})`}
                        className={seen[c.id] ? 'hex seen' : 'hex'}
                        onPointerEnter={() => onSee(c.id)}
                        onClick={() => onSee(c.id)}
                    >
                        <path d="M-37 -14V26L0 42 37 26V-14Z" fill="#73746a" />
                        <polygon points={HEX_SHAPE} fill="#e0dfd4" />
                        <g className="biome">
                            <polygon points={HEX_SHAPE} fill={TOPS[c.kind]} />
                            <TileIcon kind={c.kind} />
                        </g>
                    </g>
                ))}
            </g>
        </svg>
    );
}

function Sheet({ i, fill, back = '#191a17', offset, children }) {
    return (
        <g className="ow-sheet" style={{ transform: `translateY(${offset(i)}px)` }}>
            <g transform="matrix(1 .38 -.77 .52 295 76)" stroke="#1a1b18" strokeWidth="2">
                <rect width="234" height="281" x="4" y="5" rx="15" fill={back} />
                <rect width="234" height="281" rx="15" fill={fill} />
                {children}
            </g>
        </g>
    );
}

// `spread` is 0 (assembled) to 100 (exploded). Layer i moves by
// (1.5 − i) × (6 + 0.45 × spread) px.
export function Reader({ spread, onPointerEnter, onPointerLeave }) {
    const offset = (i) => (1.5 - i) * (6 + spread * 0.45);
    return (
        <svg
            viewBox="0 0 610 430"
            role="img"
            aria-label="Exploded view of a conceptual e-reader enclosure, board, display and bezel"
            onPointerEnter={onPointerEnter}
            onPointerLeave={onPointerLeave}
        >
            <path d="M295 10V159M529 101V250M78 155V304M313 245V392" stroke="currentColor" opacity=".5" strokeDasharray="3 4" />
            <Sheet i={0} fill="#babbb1" offset={offset}>
                <rect x="13" y="14" width="208" height="252" rx="9" fill="#73746c" />
            </Sheet>
            <Sheet i={1} fill="#f95721" offset={offset}>
                <rect x="18" y="60" width="149" height="202" fill="#e5e4db" />
                <path d="M26 72H148M26 78H124M26 84H103M33 224H150" fill="none" />
                {range(4).map((k) => (
                    <rect key={k} x="180" y={68 + k * 49} width="39" height="35" fill="#2e302a" />
                ))}
                {range(12).map((k) => (
                    <path key={k} d={`M${12 + 13 * k} 13V35L${23 + 13 * k} 46H221`} fill="none" strokeWidth="1" />
                ))}
            </Sheet>
            <Sheet i={2} fill="#fffdf3" offset={offset}>
                <rect x="16" y="17" width="202" height="244" fill="#f5f1e7" />
                <path d="M35 34H102V75H35Z" fill="#f95721" />
                {range(14).map((k) => (
                    <path key={k} d={`M34 ${92 + k * 11}h${k % 5 === 4 ? 98 : 163}`} strokeWidth="3" />
                ))}
            </Sheet>
            <Sheet i={3} fill="transparent" back="none" offset={offset}>
                <rect x="14" y="14" width="206" height="253" stroke="#21221f" strokeWidth="24" rx="7" fill="none" />
                <path d="M97 267h40" stroke="#bbbcb1" strokeWidth="3" />
            </Sheet>
        </svg>
    );
}
