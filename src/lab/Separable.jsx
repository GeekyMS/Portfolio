import { Link } from 'react-router-dom';
import SeparableBlur from '../components/diagrams/SeparableBlur';
import { convolution } from '../content/benchmarks';

export default function Separable() {
    return (
        <>
            <figure className="wide figure" style={{ marginTop: 0 }}>
                <SeparableBlur />
            </figure>
            <div className="prose">
                <h2 id="reading">How to read it</h2>
                <p>
                    A 2D Gaussian kernel is the outer product of a 1D Gaussian with itself, so blurring every row and then
                    every column gives the same image as one 2D pass. The last tab computes the direct version so you can see
                    that: the largest difference between the two is at the level of floating-point rounding.
                </p>
                <p>
                    Click a pixel. The horizontal pass read {15} pixels along its row; the vertical pass read 15 down its
                    column of the horizontal result. The direct pass read all {convolution.taps.direct} around it.
                </p>
                <h2 id="measured">Arithmetic vs measurement</h2>
                <p>
                    {convolution.taps.direct} taps against {convolution.taps.separable} is {convolution.taps.direct / convolution.taps.separable}×
                    fewer operations, on paper. On a {convolution.size}, the measured separable version took{' '}
                    {convolution.ms} ms and was {convolution.speedup}× faster than direct convolution. Those are different
                    kinds of number, and the <Link to="/work/kernels#convolution">kernels write-up</Link> keeps them apart.
                </p>
            </div>
        </>
    );
}
