import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

// Display preferences from Cài đặt, applied before the first paint.
try {
  const prefs = JSON.parse(localStorage.getItem('sv-prefs') ?? '{}') as Record<string, boolean>;
  for (const k of ['calm', 'flat'])
    document.documentElement.toggleAttribute(`data-${k}`, !!prefs[k]);
} catch {
  /* unreadable storage: defaults apply */
}

async function boot() {
  // MSW only answers endpoints the API does not have yet; real calls pass through.
  if (import.meta.env.VITE_ENABLE_MSW === 'true') {
    const { worker } = await import('./mocks/browser');
    await worker.start({ onUnhandledRequest: 'bypass', quiet: true });
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
void boot();
