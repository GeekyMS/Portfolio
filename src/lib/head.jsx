import { createContext, useContext, useEffect } from 'react';
import { site } from '../content/site';

// During prerendering a collector object is provided and filled in during
// render; in the browser the same hook updates the live <head>.
export const HeadContext = createContext(null);

const setMeta = (selector, attr, value) => {
    let el = document.head.querySelector(selector);
    if (!el) return;
    el.setAttribute(attr, value);
};

export function useHead({ title, description, path, noindex = false } = {}) {
    const collector = useContext(HeadContext);
    const fullTitle = title ? `${title} · ${site.name}` : `${site.name}`;
    const desc = description || site.description;

    if (collector) {
        collector.title = fullTitle;
        collector.description = desc;
        collector.path = path;
        collector.noindex = noindex;
    }

    useEffect(() => {
        document.title = fullTitle;
        setMeta('meta[name="description"]', 'content', desc);
        setMeta('meta[property="og:title"]', 'content', fullTitle);
        setMeta('meta[property="og:description"]', 'content', desc);
        if (path) setMeta('link[rel="canonical"]', 'href', site.url + path);
    }, [fullTitle, desc, path]);
}
