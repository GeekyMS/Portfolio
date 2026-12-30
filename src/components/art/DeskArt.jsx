// /uses: the laptop, the keyboard and the mouse, as plain line drawings.
// Shapes only, no logos; the keyboard is drawn as a generic 75% layout.
export default function DeskArt() {
    const keys = [];
    const rows = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1],
        [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 1],
        [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25, 1],
        [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.75, 1, 1],
        [1.25, 1.25, 1.25, 6.25, 1, 1, 1, 1, 1, 1],
    ];
    const U = 15;
    const kx = 372;
    const ky = 196;
    rows.forEach((row, r) => {
        let x = 0;
        row.forEach((w, c) => {
            keys.push(<rect key={`${r}-${c}`} x={kx + x * U + 1.2} y={ky + r * U + 1.2} width={w * U - 2.4} height={U - 2.4} rx="2" className="desk-key" />);
            x += w;
        });
    });
    return (
        <figure className="wide desk">
            <svg viewBox="0 0 760 320" role="img" aria-label="Line drawing of a laptop, a 75% keyboard and a mouse">
                {/* laptop */}
                <path d="M60 60 h250 a8 8 0 0 1 8 8 v150 h-266 v-150 a8 8 0 0 1 8 -8 z" className="desk-line" />
                <rect x="66" y="68" width="238" height="144" rx="3" className="desk-screen" />
                <path d="M30 218 h316 l-12 14 h-292 z" className="desk-line" />
                <path d="M160 222 h56" className="desk-line desk-thin" />
                {/* a few lines of a terminal on the screen */}
                <path d="M80 86 h60 M80 98 h120 M80 110 h90 M80 122 h40" className="desk-line desk-thin" />
                <rect x="124" y="118" width="6" height="8" className="desk-cursor" />
                <path d="M190 86 v110" className="desk-line desk-thin desk-dash" />
                <path d="M202 86 h70 M202 98 h50 M202 110 h84" className="desk-line desk-thin" />
                {/* keyboard */}
                <rect x={kx - 10} y={ky - 10} width={16 * U + 20} height={6 * U + 20} rx="8" className="desk-line" />
                {keys}
                {/* mouse */}
                <path d="M660 210 c0 -34 16 -52 34 -52 c18 0 30 18 30 50 c0 40 -10 64 -32 64 c-22 0 -32 -26 -32 -62 z" className="desk-line" />
                <path d="M692 158 v36" className="desk-line desk-thin" />
                <rect x="688" y="170" width="8" height="14" rx="4" className="desk-line desk-thin" />
                <path d="M664 230 c6 2 10 2 14 0" className="desk-line desk-thin" />
                <text x="60" y="270" className="desk-label">MacBook Air M3</text>
                <text x={kx - 10} y="320" dy="-12" className="desk-label">AULA F75 Pro</text>
                <text x="648" y="300" className="desk-label">MX Master 3S</text>
            </svg>
        </figure>
    );
}
