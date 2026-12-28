// Plain external link. Opens in the same tab unless asked otherwise, which is
// what most people expect from an ordinary link.
export default function ExternalLink({ href, children, newTab = false, ...rest }) {
    const external = /^https?:/.test(href);
    return (
        <a
            href={href}
            {...(external && newTab ? { target: '_blank', rel: 'noopener noreferrer' } : external ? { rel: 'noopener' } : {})}
            {...rest}
        >
            {children}
        </a>
    );
}
