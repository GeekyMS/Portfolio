// A plain code excerpt in an article, styled like the code blocks in notes.
// No highlighter at runtime; excerpts are short enough to read without one.
export default function Code({ lang, children, caption }) {
    return (
        <figure className="code-block">
            {lang && <span className="code-lang">{lang}</span>}
            <pre>
                <code>{String(children).replace(/^\n/, '').replace(/\s+$/, '')}</code>
            </pre>
            {caption && <figcaption>{caption}</figcaption>}
        </figure>
    );
}
