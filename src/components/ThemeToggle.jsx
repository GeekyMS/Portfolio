import { toggleTheme } from '../lib/theme';
import { MoonIcon, SunIcon } from './icons';

// Both icons are always rendered and CSS shows the right one, so the markup is
// identical on the server and in the browser whatever the visitor's theme is.
export default function ThemeToggle() {
    return (
        <button type="button" className="icon-btn" onClick={toggleTheme} aria-label="Toggle dark mode" title="Toggle dark mode">
            <SunIcon className="theme-icon-light" />
            <MoonIcon className="theme-icon-dark" />
        </button>
    );
}
