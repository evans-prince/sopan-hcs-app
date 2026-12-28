// "Report a mistake" and the optional donation box (update 33). Both read js/config.js and stay hidden while it is empty.
import { h, modal, toast } from './ui.js';
import { MAKER } from './config.js';
export const canReport = () => /^\S+@\S+\.\S+$/.test(MAKER.email);
export const canDonate = () => /^[\w.-]{2,}@[a-z][a-z0-9]+$/i.test(MAKER.upiId);
const copy = async (t, said) => { try { await navigator.clipboard.writeText(t); toast(said); } catch { toast('Could not copy. Select the text and copy it by hand.'); } };
// what: a short name of the thing; lines: details that help find it. Nothing is sent until the user sends the email.
export function report(what, lines = []) {
  const box = h('textarea', { rows: 9, 'aria-label': 'Your report' });
  box.value = `What is wrong:\n\n\nWhat it should be, and where you saw it:\n\n\n---\n${what}\n${lines.filter(Boolean).join('\n')}\nPage: ${location.hash || '#/today'}`;
  modal('Report a mistake', h('div', { class: 'form' }, h('p', { class: 'small' }, 'Write what is wrong. This opens your email app; nothing is sent until you press Send there.'), box,
    h('p', { class: 'small muted' }, 'Goes to ' + MAKER.email + '. Your email address will be visible to the maker.')),
  [{ label: 'Copy text', on: () => { copy(box.value, 'Copied.'); return false; } }, { label: 'Open email', primary: true, on: () => { location.href = `mailto:${MAKER.email}?subject=${encodeURIComponent('Sopan mistake: ' + what.slice(0, 80))}&body=${encodeURIComponent(box.value.slice(0, 1800))}`; } }]);
}
export const reportBtn = (what, lines) => canReport() ? h('button', { class: 'link-btn small', onclick: () => report(what, lines) }, 'Report a mistake') : null;
export const reportQ = q => reportBtn('Question: ' + q.q.slice(0, 160), ['Id: ' + q.id, q.src?.label && 'Source: ' + q.src.label, q.answer != null && q.options && 'Marked answer: ' + q.options[q.answer]]);
export const upiLink = () => 'upi://pay?' + [['pa', MAKER.upiId], ['pn', MAKER.upiName || 'Sopan'], ['cu', 'INR'], ['tn', 'Sopan app']].map(([k, v]) => k + '=' + encodeURIComponent(v).replace('%40', '@')).join('&');
export function donateCard() {
  if (!canDonate()) return null;
  const pic = h('div', { class: 'upi-qr' }, 'Loading the QR code…');
  import('../vendor/qrcode.mjs').then(({ default: qrcode }) => { const q = qrcode(0, 'M'); q.addData(upiLink()); q.make(); pic.replaceChildren(h('img', { src: q.createDataURL(6, 24), alt: 'UPI QR code for ' + MAKER.upiId, width: 220, height: 220 })); }).catch(() => { pic.textContent = 'The QR code did not load. Use the UPI ID below.'; });
  return h('section', { class: 'card', id: 'support' }, h('h2', {}, 'Support this app (optional)'),
    h('p', {}, 'Sopan is free, and every part of it stays free whether you give or not. If it helped you and you can spare something, you can send any amount by UPI.'),
    h('p', { class: 'small' }, 'If you are a student counting every rupee, please keep it for your books.'), pic,
    h('p', {}, 'UPI ID: ', h('b', {}, MAKER.upiId), MAKER.upiName ? ` (${MAKER.upiName})` : ''),
    h('div', { class: 'row gap wrap' }, h('a', { class: 'btn2 sm', href: upiLink() }, 'Open my UPI app'), h('button', { class: 'btn2 sm', onclick: () => copy(MAKER.upiId, 'UPI ID copied.') }, 'Copy UPI ID')),
    h('p', { class: 'small muted' }, 'Check the name in your UPI app before paying. The app does not see or record payments. A gift is not a purchase and gives no extra features.'));
}
