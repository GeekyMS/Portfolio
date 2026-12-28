// The inline script in index.html applies the theme before first paint.
// This module handles the toggle and keeps following the system setting
// until the visitor makes a choice.
const KEY = 'theme';

const apply = (mode) => {
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.style.colorScheme = mode;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) =>
        m.setAttribute('content', mode === 'dark' ? '#131311' : '#FAF9F4'),
    );
};

export const currentTheme = () =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light';

export const toggleTheme = () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    try {
        localStorage.setItem(KEY, next);
    } catch {
        /* private mode */
    }
    apply(next);
    return next;
};

export const followSystemTheme = () => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => {
        let stored = null;
        try {
            stored = localStorage.getItem(KEY);
        } catch {
            /* ignore */
        }
        if (!stored) apply(e.matches ? 'dark' : 'light');
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
};
