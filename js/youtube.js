// Real YouTube videos for a topic (update 6), with the student's own optional YouTube Data API key.
// The key stays on this device and is never put in backups. Results are YouTube's search results, not checked.
// Google's YouTube Data API: a search costs 100 quota units and a new key gets 10,000 units a day, so about
// 100 searches a day; reading video lengths costs 1 unit more per search.
import { S } from './state.js';

export const hasYtKey = () => !!S.data.settings.ytKey;
const dur = iso => { const m = String(iso || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/); if (!m) return ''; const [hh, mm, ss] = [m[1], m[2], m[3]].map(x => +x || 0); return hh ? `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${mm}:${String(ss).padStart(2, '0')}`; };
const decode = s => { const t = document.createElement('textarea'); t.innerHTML = s || ''; return t.value; };

async function api(path, params) {
  const key = S.data.settings.ytKey;
  if (!key) throw new Error('Add a YouTube key in Settings first.');
  let r;
  try { r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?` + new URLSearchParams({ ...params, key })); }
  catch { throw new Error('Could not reach YouTube. Check the internet connection.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const reason = j.error?.errors?.[0]?.reason || '', msg = j.error?.message || 'error ' + r.status;
    if (/quota/i.test(reason)) throw new Error('Today\'s YouTube search allowance is used up. It resets each day (Pacific time).');
    if (/keyInvalid|badRequest/i.test(reason) || /API key/i.test(msg)) throw new Error('YouTube did not accept the key (' + msg + '). Check it in Settings.');
    if (/accessNotConfigured|SERVICE_DISABLED/i.test(reason + msg)) throw new Error('This key does not have the YouTube Data API v3 turned on. Turn it on in Google Cloud Console for the key\'s project.');
    throw new Error('YouTube answered with an error: ' + msg);
  }
  return j;
}
export async function findVideos(query, max = 8) {
  const s = await api('search', { part: 'snippet', type: 'video', maxResults: String(max), q: query, safeSearch: 'strict', relevanceLanguage: 'en', videoEmbeddable: 'true' });
  const items = (s.items || []).filter(x => x.id?.videoId);
  if (!items.length) return [];
  let lengths = {};
  try { const v = await api('videos', { part: 'contentDetails', id: items.map(x => x.id.videoId).join(',') }); for (const x of v.items || []) lengths[x.id] = dur(x.contentDetails?.duration); } catch {}
  return items.map(x => ({ yt: x.id.videoId, title: decode(x.snippet?.title), channel: decode(x.snippet?.channelTitle), thumb: x.snippet?.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${x.id.videoId}/mqdefault.jpg`, length: lengths[x.id.videoId] || '' }));
}
