// The browser offers to install the game (Chrome and Edge, on Android and on a computer, #240). The offer can come before the rest of the
// page, so this small file hears it at once.
let offer = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; });
  window.addEventListener('appinstalled', () => { offer = null; });
}
export const canInstall = () => Boolean(offer);
export async function install() {
  const now = offer;
  offer = null;
  await now?.prompt();
}
export const atHome = () => Boolean(window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone);
