import { Link } from 'react-router-dom';
import { useHead } from '../lib/head';

export default function NotFound() {
    useHead({ title: 'Not found', noindex: true });
    return (
        <div className="wrap page-head">
            <p className="meta">404</p>
            <h1 className="page-title" style={{ marginTop: 12 }}>
                Nothing at this address.
            </h1>
            <p className="lede">
                It may have moved when the site was rebuilt. <Link to="/work">Work</Link> and{' '}
                <Link to="/notes">Notes</Link> have everything, or press ⌘K to search.
            </p>
        </div>
    );
}
