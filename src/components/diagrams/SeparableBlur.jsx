import { useEffect, useMemo, useRef, useState } from 'react';
import { convolution } from '../../content/benchmarks';
import { direct, gaussian1d, horizontal, maxAbsDiff, testImage, vertical } from '../../lib/convolution';

/*
 * A 48 × 48 test card blurred with a 15-tap Gaussian, computed in the browser.
 * Pick a stage to see the image after it, and click a pixel to see which
 * input pixels that stage read to produce it.
 */

const W = 48;
const H = 48;
const SCALE = 6;
const K = 15;
const R = (K - 1) / 2;

const STAGES = [
    { id: 'input', label: 'Original' },
    { id: 'h', label: 'Horizontal pass' },
    { id: 'v', label: 'Vertical pass' },
    { id: 'direct', label: 'Direct 2D, to compare' },
];

export default function SeparableBlur() {
    const [stage, setStage] = useState('v');
    const [probe, setProbe] = useState({ x: 19, y: 20 });
    const canvas = useRef(null);
    const images = useMemo(() => {
        const img = testImage(W, H);
        const k = gaussian1d(K, 2.5);
        const h = horizontal(img, W, H, k);
        const v = vertical(h, W, H, k);
        const d = direct(img, W, H, k);
        return { input: img, h, v, direct: d, diff: maxAbsDiff(v, d) };
    }, []);

    useEffect(() => {
        const c = canvas.current;
        if (!c) return undefined;
        const draw = () => paint(c, images[stage], stage, probe);
        draw();
        const mo = new MutationObserver(draw);
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
        return () => mo.disconnect();
    }, [images, stage, probe]);

    const pick = (e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.floor(((e.clientX - rect.left) / rect.width) * W);
        const y = Math.floor(((e.clientY - rect.top) / rect.height) * H);
        setProbe({ x: Math.max(0, Math.min(W - 1, x)), y: Math.max(0, Math.min(H - 1, y)) });
    };
    const onKeyDown = (e) => {
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d) return;
        e.preventDefault();
        setProbe((p) => ({ x: Math.max(0, Math.min(W - 1, p.x + d[0])), y: Math.max(0, Math.min(H - 1, p.y + d[1])) }));
    };

    const taps = stage === 'direct' ? K * K : stage === 'input' ? 0 : K;
    const reads = { input: 'Nothing read yet.', h: `${K} pixels along its row of the original.`, v: `${K} pixels down its column of the horizontal pass.`, direct: `${K} × ${K} = ${K * K} pixels around it in the original.` }[stage];

    return (
        <div className="figure-frame sb">
            <div className="figure-bar">
                <div className="seg seg-wrap" role="group" aria-label="Stage">
                    {STAGES.map((s) => (
                        <button key={s.id} type="button" aria-pressed={stage === s.id} onClick={() => setStage(s.id)} className={s.id === 'direct' ? 'is-optional' : ''}>
                            {s.label}
                        </button>
                    ))}
                </div>
                <span className="tag-illustrative">Computed live · 48 × 48, not the benchmark image</span>
            </div>

            <div className="sb-body">
                <canvas
                    ref={canvas}
                    width={W * SCALE}
                    height={H * SCALE}
                    className="sb-canvas"
                    onClick={pick}
                    onKeyDown={onKeyDown}
                    tabIndex={0}
                    role="img"
                    aria-label={`The test image at stage: ${STAGES.find((s) => s.id === stage).label}. Selected pixel ${probe.x}, ${probe.y}. Arrow keys move the selected pixel.`}
                />
                <div className="sb-side">
                    <p className="meta">Pixel ({probe.x}, {probe.y})</p>
                    <p className="sb-taps num">
                        {taps} <span className="meta">{taps === 1 ? 'tap' : 'taps'} at this stage</span>
                    </p>
                    <p className="sb-reads">{reads}</p>
                    <dl className="sb-facts">
                        <div>
                            <dt className="meta">Per output pixel</dt>
                            <dd>
                                direct {convolution.taps.direct} · separable {K} + {K} = {convolution.taps.separable}
                            </dd>
                        </div>
                        <div>
                            <dt className="meta">Vertical pass vs direct 2D</dt>
                            <dd className="num">largest difference {images.diff.toExponential(0)}</dd>
                        </div>
                    </dl>
                    <p className="sb-note meta">
                        Click a pixel, or focus the image and use the arrow keys. The outlined area is what that stage read.
                    </p>
                </div>
            </div>
        </div>
    );
}

function paint(c, img, stage, probe) {
    const ctx = c.getContext('2d');
    const style = getComputedStyle(c);
    const ink = style.getPropertyValue('--ink').trim() || '#191917';
    const accent = style.getPropertyValue('--vermilion').trim() || '#F34B21';
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = ink;
    for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
            ctx.globalAlpha = Math.max(0, Math.min(1, img[y * W + x]));
            ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
        }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    const box = (x0, y0, x1, y1) => {
        const cx0 = Math.max(0, x0) * SCALE;
        const cy0 = Math.max(0, y0) * SCALE;
        const cx1 = (Math.min(W - 1, x1) + 1) * SCALE;
        const cy1 = (Math.min(H - 1, y1) + 1) * SCALE;
        ctx.strokeRect(cx0 + 1, cy0 + 1, cx1 - cx0 - 2, cy1 - cy0 - 2);
    };
    const { x, y } = probe;
    if (stage === 'h') box(x - R, y, x + R, y);
    if (stage === 'v') box(x, y - R, x, y + R);
    if (stage === 'direct') box(x - R, y - R, x + R, y + R);
    ctx.fillStyle = accent;
    ctx.fillRect(x * SCALE + 1, y * SCALE + 1, SCALE - 2, SCALE - 2);
}

export function BlurPreview() {
    return (
        <svg viewBox="0 0 300 120" className="lab-preview" aria-hidden="true">
            <text x="0" y="16" className="lab-axis">
                15 + 15 taps
            </text>
            {Array.from({ length: 15 }, (_, i) => (
                <rect key={`h${i}`} x={40 + i * 9} y="62" width="8" height="8" className={i === 7 ? 'lab-cell is-active' : 'lab-cell is-live'} />
            ))}
            {Array.from({ length: 11 }, (_, i) => (
                <rect key={`v${i}`} x={103} y={26 + i * 9} width="8" height="8" className={i === 4 ? 'lab-cell is-active' : 'lab-cell is-live'} />
            ))}
            <rect x="196" y="26" width="90" height="90" className="lab-cell" />
            <text x="241" y="76" textAnchor="middle" className="lab-axis">
                225
            </text>
        </svg>
    );
}
