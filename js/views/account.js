// Account: optional sign-in with Google, sync, sign out, delete (update 35).
import { h, toast, confirmBox } from '../ui.js';
import { canSync, me, signIn, finish, sync, signOut, deleteOnline, oldCopy, bringBack } from '../sync.js';
const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export async function render() {
  const code = /^#\/account\/([\w-]+)$/.exec(location.hash)?.[1], el = h('div', { class: 'page' }), box = h('div', { class: 'grid-2' });
  const doing = (b, f) => async () => { b.disabled = true; try { await f(); } catch (e) { toast(e.message, 5000); } b.disabled = false; draw(); };
  const btn = (label, cls, f) => { const b = h('button', { class: cls }, label); b.onclick = doing(b, f); return b; };
  const draw = async () => {
    const old = me.on ? await oldCopy() : null;
    box.replaceChildren(...[
      !canSync() ? h('section', { class: 'card' }, h('h2', {}, 'Sign-in is not switched on yet'), h('p', {}, 'The app works fully without it. To move your work to another device, use a backup file in ', h('a', { href: '#/settings' }, 'Settings'), '.'))
      : me.on ? h('section', { class: 'card' }, h('h2', {}, 'You are signed in'), h('p', {}, h('b', {}, me.email)), h('p', { class: me.note ? 'warn-text' : 'good-text' }, me.note || (me.at ? 'Last synced ' + when(me.at) + '.' : 'Not synced yet.')),
          h('div', { class: 'row gap wrap' }, btn('Sync now', 'btn', () => sync(true)), btn('Sign out', 'btn2', signOut)), h('p', { class: 'small muted' }, 'It also syncs by itself when you open or leave the app. Signing out keeps your work on this device.'),
          old ? h('p', {}, btn(`Bring back the older copy (${when(old.at)})`, 'btn2 sm', async () => { if (await confirmBox('Bring back the older copy?', 'It replaces your progress here and online. What you have now is kept as the older copy.', 'Bring it back')) await bringBack(); })) : null)
      : h('section', { class: 'card' }, h('h2', {}, 'Sign in to use it on all your devices'), h('p', {}, 'Optional. Your progress follows you from phone to laptop, and is safe if you lose a device.'), btn('Sign in with Google', 'btn', signIn), h('p', { class: 'small muted' }, 'You do not need an account to use the app.')),
      canSync() ? h('section', { class: 'card' }, h('h2', {}, 'What is saved online'), h('ul', { class: 'src-list' }, ['Saved: your progress, quiz answers, mistakes, notes, flashcards, study time and settings.', 'Not saved: your AI keys, and files or photos you added.', 'Your email and Google password are not kept on the server. The email shown here stays on this device.', 'The copy is not locked with your own password, so the maker could technically open it. Do not keep private things in notes.', 'It is a small free service. Keep a backup file too.'].map(t => h('li', {}, t))),
        me.on ? btn('Delete my account and online copy', 'btn2 sm danger', async () => { if (await confirmBox('Delete your online copy?', 'Your account and the copy on the server are deleted at once and cannot be brought back. Your work on this device stays.', 'Delete')) { await deleteOnline(); toast('Deleted from the server.'); } }) : null) : null].filter(Boolean));
  };
  el.append(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Account'), h('h1', {}, 'Account and sync'))), box);
  if (code) { history.replaceState(null, '', '#/account'); box.append(h('p', {}, 'Signing you in…')); finish(code).then(() => me.on && toast('Signed in.')).catch(e => toast(e.message, 6000)).finally(draw); } else await draw();
  document.addEventListener('sync-change', draw);
  return { el, title: 'Account', crumb: 'Account', ctx: 'app', cleanup: () => document.removeEventListener('sync-change', draw) };
}
