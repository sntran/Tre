// The whole game. src/main.js shows the first page and then loads this file.
import { startApp } from './ui/app.js';
import './ui/modals.js';
import './ui/worldmap.js';
import './ui/voyage.js';
import './ui/vanmieu.js';
import './ui/parent.js';
import './ui/notebook.js';

// first: the page that is there already (src/ui/first.js), or null.
export const start = (root, first) => startApp(root, first);

// Offline play: register the service worker (only on http and https).
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then((r) => r.active?.postMessage('keep-rest'))
    .catch((e) => console.warn('Service worker', e));
}
