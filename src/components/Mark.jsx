// The RA mark: three exploded plates, the top one active. A tiny echo of the
// memory stack on the homepage.
export default function Mark({ size = 22 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="mark">
            <path d="M12 15.2l8 3.6-8 3.6-8-3.6z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M12 8.8l8 3.6-8 3.6-8-3.6z" fill="var(--paper)" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
            <path d="M12 2.4l8 3.6-8 3.6-8-3.6z" fill="var(--vermilion)" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
    );
}
