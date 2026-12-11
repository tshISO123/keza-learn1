import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { DEMO_MODE } from './core/config';
import 'katex/dist/katex.min.css';
import { initializeTutorHandlers } from './services/events/tutorHandlers';

// Boot logic handlers
initializeTutorHandlers();

// Force unregister old service workers to clear stale cache
// Wrapped in load listener to prevent "The document is in an invalid state" errors
if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.getRegistrations()
      .then(function(registrations) {
        for(let registration of registrations) {
          registration.unregister().catch(console.debug);
        }
      })
      .catch(e => console.debug('SW cleanup skipped:', e));
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
    {DEMO_MODE && (
      <div role="status" className="fixed bottom-2 left-2 z-[9999] rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-black shadow">
        Demo mode: sample data, not real students
      </div>
    )}
  </React.StrictMode>
);