// Start: first the page with the large button, and then the game behind it (#238). The page is drawn before the game loads.
import { startFirst } from './ui/first.js';

const root = document.getElementById('app');
const drawn = () => new Promise((go) => { setTimeout(go, 300); requestAnimationFrame(() => setTimeout(go, 0)); });
const first = await startFirst(root).catch((e) => { console.warn('first page', e); return null; });
await drawn();
const { start } = await import('./start.js');
start(root, first);
