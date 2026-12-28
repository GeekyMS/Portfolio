import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { projects, kinds } from '../content/projects';
import { experiments } from '../content/lab';
import { site, resumeHref } from '../content/site';
import { status } from '../content/status';
import { notes, pages } from '../lib/content';
import { toggleTheme } from '../lib/theme';
import { PaletteContext } from '../lib/palette';


function buildItems() {
    const items = [
        { group: 'Pages', title: 'Home', to: '/' },
        { group: 'Pages', title: 'Work', to: '/work', keywords: 'projects experience research archive' },
        { group: 'Pages', title: 'Lab', to: '/lab', keywords: 'experiments' },
        { group: 'Pages', title: 'Notes', to: '/notes', keywords: 'writing blog' },
        { group: 'Pages', title: 'About', to: '/about' },
        {
            group: 'Pages',
            title: 'Outside of work',
            to: '/outside',
            keywords: 'speedcubing cube 3x3 rubik formula 1 f1 lifting gym gaming tinkering hobbies',
        },
        { group: 'Pages', title: 'Résumé', to: resumeHref, keywords: 'resume cv', external: !!site.resumePdf },
        { group: 'Pages', title: 'Benchmarks', to: '/benchmarks', keywords: 'measurements gflops' },
        ...pages.filter((p) => !p.draft).map((p) => ({ group: 'Pages', title: p.title, to: `/${p.slug}` })),
        ...projects.map((p) => ({
            group: 'Work',
            title: p.title,
            hint: `${kinds[p.kind]} · ${p.year}`,
            to: `/work/${p.slug}`,
            keywords: [p.shortTitle, p.org, p.role, p.summary, (p.stack || []).join(' '), p.outcomes.map((o) => `${o.value} ${o.label}`).join(' ')].join(' '),
        })),
        {
            group: 'Work',
            title: `${status.next.org}, incoming`,
            hint: status.next.when,
            to: '/work',
            keywords: `${status.next.role} internship solidworks dassault next`,
        },
        ...notes.map((n) => ({
            group: 'Notes',
            title: n.title,
            hint: n.draft ? 'Draft' : n.stage || '',
            to: `/notes/${n.slug}`,
            keywords: [n.summary, (n.tags || []).join(' ')].join(' '),
        })),
        ...experiments.map((e) => ({ group: 'Lab', title: e.title, to: `/lab/${e.slug}`, keywords: e.summary })),
        { group: 'Actions', title: 'Copy email address', hint: site.email, action: 'copy-email', keywords: 'contact mail' },
        { group: 'Actions', title: 'Open GitHub', hint: `github.com/${site.githubHandle}`, href: site.github, keywords: 'code repositories' },
        { group: 'Actions', title: 'Open LinkedIn', href: site.linkedin },
        { group: 'Actions', title: 'Send an email', href: `mailto:${site.email}`, keywords: 'contact' },
        { group: 'Actions', title: 'Toggle dark mode', action: 'theme', keywords: 'theme light dark' },
    ];
    return items.map((item, id) => ({ ...item, id: `cmd-${id}`, haystack: `${item.title} ${item.hint || ''} ${item.keywords || ''}`.toLowerCase() }));
}

export function PaletteProvider({ children }) {
    const [isOpen, setOpen] = useState(false);
    const returnFocus = useRef(null);

    const open = useCallback(() => {
        returnFocus.current = document.activeElement;
        setOpen(true);
    }, []);
    const close = useCallback(() => {
        setOpen(false);
        const el = returnFocus.current;
        if (el && typeof el.focus === 'function') requestAnimationFrame(() => el.focus());
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                if (isOpen) close();
                else open();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, open, close]);

    const value = useMemo(() => ({ open }), [open]);
    return (
        <PaletteContext.Provider value={value}>
            {children}
            {isOpen && createPortal(<Palette onClose={close} />, document.body)}
        </PaletteContext.Provider>
    );
}

function Palette({ onClose }) {
    const navigate = useNavigate();
    const all = useMemo(buildItems, []);
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const [flash, setFlash] = useState('');
    const inputRef = useRef(null);
    const listRef = useRef(null);

    const results = useMemo(() => {
        const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
        return terms.length ? all.filter((item) => terms.every((t) => item.haystack.includes(t))) : all;
    }, [all, query]);

    useEffect(() => {
        inputRef.current?.focus();
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, []);

    useEffect(() => setActive(0), [query]);

    useEffect(() => {
        listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    const run = async (item) => {
        if (!item) return;
        if (item.action === 'copy-email') {
            try {
                await navigator.clipboard.writeText(site.email);
                setFlash(`Copied ${site.email}`);
            } catch {
                setFlash(site.email);
            }
            setTimeout(onClose, 900);
            return;
        }
        if (item.action === 'theme') {
            toggleTheme();
            onClose();
            return;
        }
        if (item.href) {
            if (item.href.startsWith('mailto:')) window.location.href = item.href;
            else window.open(item.href, '_blank', 'noopener');
            onClose();
            return;
        }
        if (item.external) {
            window.location.href = item.to;
            return;
        }
        onClose();
        navigate(item.to);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(results.length - 1, a + 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(0, a - 1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            run(results[active]);
        } else if (e.key === 'Tab') {
            // The input is the only focusable element; keep focus inside the dialog.
            e.preventDefault();
        }
    };

    let lastGroup = null;
    return (
        <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div className="palette" role="dialog" aria-modal="true" aria-label="Search the site">
                <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls="palette-list"
                    aria-activedescendant={results[active]?.id}
                    aria-autocomplete="list"
                    placeholder="Search notes, projects, or type “email”"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={onKeyDown}
                    spellCheck="false"
                    autoComplete="off"
                />
                {flash ? (
                    <p className="meta" role="status" style={{ padding: '18px' }}>
                        {flash}
                    </p>
                ) : (
                    <ul id="palette-list" role="listbox" ref={listRef} aria-label="Results">
                        {results.length === 0 && (
                            <li className="meta" style={{ padding: '12px 18px' }}>
                                Nothing matches “{query}”.
                            </li>
                        )}
                        {results.map((item, i) => {
                            const header = item.group !== lastGroup ? item.group : null;
                            lastGroup = item.group;
                            return [
                                header && (
                                    <li key={`${header}-h`} role="presentation" className="group">
                                        {header}
                                    </li>
                                ),
                                <li
                                    key={item.id}
                                    id={item.id}
                                    role="option"
                                    aria-selected={i === active}
                                    onMouseMove={() => setActive(i)}
                                    onClick={() => run(item)}
                                >
                                    <span>{item.title}</span>
                                    {item.hint && <span className="meta">{item.hint}</span>}
                                </li>,
                            ];
                        })}
                    </ul>
                )}
            </div>
        </div>
    );
}
