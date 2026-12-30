import { useCallback, useEffect, useRef, useState } from 'react';
import { usePalette, useShortcutLabel } from '../lib/palette';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { nav, resumeHref, site } from '../content/site';
import Mark from './Mark';
import ThemeToggle from './ThemeToggle';
import { CloseIcon, MenuIcon } from './icons';

const ResumeLink = (props) =>
    site.resumePdf ? (
        <a href={resumeHref} {...props}>
            Résumé
        </a>
    ) : (
        <NavLink to={resumeHref} {...props}>
            Résumé
        </NavLink>
    );

// Pages that belong to a nav section (such as /outside under About) light
// that section's link without claiming to be its page.
const inSection = (item, pathname) => item.also?.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export default function SiteHeader() {
    const { open } = usePalette();
    const { pathname } = useLocation();
    const shortcut = useShortcutLabel();
    const [menuOpen, setMenuOpen] = useState(false);
    const menuButton = useRef(null);
    const closeMenu = useCallback(() => {
        setMenuOpen(false);
        requestAnimationFrame(() => menuButton.current?.focus());
    }, []);
    const searchFromMenu = useCallback(() => {
        setMenuOpen(false);
        open();
    }, [open]);

    return (
        <header className="site-header">
            <div className="wrap bar">
                <Link to="/" className="brand" aria-label={`${site.name}, home`}>
                    <Mark />
                    <span aria-hidden="true">RA</span>
                </Link>
                <nav className="primary-nav" aria-label="Primary">
                    {nav.map((item) => (
                        <NavLink key={item.to} to={item.to} end={item.end} className={inSection(item, pathname) ? 'draw is-section' : 'draw'}>
                            {item.label}
                        </NavLink>
                    ))}
                    <ResumeLink className="draw" />
                </nav>
                <div className="header-tools">
                    <button type="button" className="icon-btn search-btn" onClick={open} aria-label="Search" title="Search">
                        <kbd>{shortcut}</kbd>
                    </button>
                    <ThemeToggle />
                    <button
                        ref={menuButton}
                        type="button"
                        className="icon-btn menu-btn"
                        aria-expanded={menuOpen}
                        aria-controls="site-menu"
                        aria-label="Menu"
                        onClick={() => setMenuOpen(true)}
                    >
                        <MenuIcon />
                    </button>
                </div>
            </div>
            {menuOpen &&
                createPortal(
                    <MenuSheet onClose={closeMenu} onSearch={searchFromMenu} />,
                    document.body,
                )}
        </header>
    );
}

function MenuSheet({ onClose, onSearch }) {
    const ref = useRef(null);
    const location = useLocation();
    const first = useRef(location.key);
    const { pathname } = location;

    useEffect(() => {
        if (location.key !== first.current) onClose();
    }, [location.key, onClose]);

    useEffect(() => {
        const el = ref.current;
        el.querySelector('a, button')?.focus();
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'Tab') {
                const focusables = [...el.querySelectorAll('a, button')];
                const [firstEl, lastEl] = [focusables[0], focusables.at(-1)];
                if (e.shiftKey && document.activeElement === firstEl) {
                    e.preventDefault();
                    lastEl.focus();
                } else if (!e.shiftKey && document.activeElement === lastEl) {
                    e.preventDefault();
                    firstEl.focus();
                }
            }
        };
        document.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prev;
            document.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    return (
        <div className="sheet" id="site-menu" role="dialog" aria-modal="true" aria-label="Menu" ref={ref}>
            <div className="wrap bar" style={{ display: 'flex', alignItems: 'center', height: 60, borderBottom: '1px solid var(--rule)' }}>
                <Link to="/" className="brand" aria-label={`${site.name}, home`}>
                    <Mark />
                    <span aria-hidden="true">RA</span>
                </Link>
                <div className="header-tools">
                    <ThemeToggle />
                    <button type="button" className="icon-btn" onClick={onClose} aria-label="Close menu">
                        <CloseIcon />
                    </button>
                </div>
            </div>
            <nav className="wrap sheet-nav" aria-label="Primary">
                {nav.map((item) => (
                    <NavLink key={item.to} to={item.to} end={item.end} className={inSection(item, pathname) ? 'is-section' : undefined}>
                        {item.label}
                    </NavLink>
                ))}
                <ResumeLink />
                <button type="button" onClick={onSearch}>
                    Search <span className="meta">notes and projects</span>
                </button>
            </nav>
        </div>
    );
}
