import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/geist';
import '@fontsource-variable/jetbrains-mono';
import './index.css';
import App from './App';
import { followSystemTheme } from './lib/theme';

followSystemTheme();

const container = document.getElementById('root');
const app = (
    <StrictMode>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </StrictMode>
);

// Pages are prerendered at build time. Hydrate when the HTML on the page was
// rendered for this URL; otherwise (dev server, 404 page) render from scratch.
const path = window.location.pathname.replace(/\/$/, '') || '/';
if (container.dataset.route === path && container.firstElementChild) {
    hydrateRoot(container, app);
} else {
    container.textContent = '';
    createRoot(container).render(app);
}
