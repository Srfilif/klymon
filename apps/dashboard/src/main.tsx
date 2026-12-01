import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './App';
import './styles/index.css';

// Emailed links point at real paths (/verify-email?token=...), but this app routes on the hash.
const emailedPath = ['/verify-email', '/reset-password'].find((path) => window.location.pathname === path);
if (emailedPath) window.location.replace(`${window.location.origin}/#${emailedPath}${window.location.search}`);

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element.');
createRoot(root).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
