// Installing the app from the browser (update 35). Chrome and Edge offer a real install button; other browsers need the steps.
import { DOWNLOADS } from './config.js';
export const file = name => `https://github.com/${DOWNLOADS.repo}/releases/download/${DOWNLOADS.tag}/${name}`;
export const inst = { ask: null };
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst.ask = e; document.dispatchEvent(new CustomEvent('install-change')); });
window.addEventListener('appinstalled', () => { inst.ask = null; document.dispatchEvent(new CustomEvent('install-change')); });
export const installed = () => /SopanDesktop/.test(navigator.userAgent) || navigator.standalone === true || !!window.matchMedia?.('(display-mode: standalone)').matches;
export function device(ua = navigator.userAgent, touch = navigator.maxTouchPoints || 0) {
  return /iPhone|iPod/.test(ua) ? 'iphone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1) ? 'ipad' : /Android/.test(ua) ? 'android' : /Windows/.test(ua) ? 'windows' : /CrOS|Linux/.test(ua) ? 'linux' : 'mac';
}
