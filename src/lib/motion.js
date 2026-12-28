import { useEffect, useState } from 'react';

export const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Starts false on the server and on the first client render so hydration
// matches, then follows the system setting.
export function useReducedMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        setReduced(mq.matches);
        const onChange = (e) => setReduced(e.matches);
        mq.addEventListener('change', onChange);
        return () => mq.removeEventListener('change', onChange);
    }, []);
    return reduced;
}

// Pauses a playing figure when it scrolls out of view or the tab is hidden.
// It doesn't resume on its own: the reader presses play again.
export function usePauseWhenHidden(ref, playing, pause) {
    useEffect(() => {
        const el = ref.current;
        if (!el || !playing) return undefined;
        const io = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) pause();
        });
        io.observe(el);
        const onVis = () => document.hidden && pause();
        document.addEventListener('visibilitychange', onVis);
        return () => {
            io.disconnect();
            document.removeEventListener('visibilitychange', onVis);
        };
    }, [ref, playing, pause]);
}
