import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App';
import './theme.css';

registerSW({ immediate: true });

// no StrictMode: sheets manage browser history entries in effects
createRoot(document.getElementById('root')!).render(<App />);
