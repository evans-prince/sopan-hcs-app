// AI assistant helper. The student adds his own keys in Settings (Gemini, Claude, OpenAI, Grok, Groq, OpenRouter).
// Keys are kept only in this device's storage and are never put in backups. Requests go straight from this device
// to the provider that owns the key; nothing passes through any other server.
// Calls try the keys in the order he set. If a key is busy (rate limit, overload, network or browser block),
// the next key is tried and the busy one rests for a minute. A wrong key or a refused model is shown, not skipped.
// The AI can explain, draw, quiz and suggest. It can never change the syllabus order: suggestions wait for his OK.
import { S, crumbs, node } from './state.js';

export const PROVIDERS = {
  gemini: { name: 'Google Gemini', model: 'gemini-3.8-flash', keyUrl: 'https://aistudio.google.com/apikey', modelsUrl: 'https://ai.google.dev/gemini-api/docs/models', browser: 'yes',
    privacy: 'On the free tier Google says it may use what you send to improve its products, and people may review it.' },
  anthropic: { name: 'Anthropic Claude', model: 'claude-haiku-5-5', keyUrl: 'https://platform.claude.com', modelsUrl: 'https://platform.claude.com/docs/en/about-claude/models/overview', browser: 'yes',
    privacy: 'Anthropic API keys are paid (no free tier). Check Anthropic\'s commercial terms for how API data is kept.' },
  openai: { name: 'OpenAI', model: '', keyUrl: 'https://platform.openai.com/api-keys', modelsUrl: 'https://platform.openai.com/docs/models', browser: 'yes', base: 'https://api.openai.com/v1',
    privacy: 'Check OpenAI\'s API data policy for how long requests are kept.' },
  xai: { name: 'xAI Grok', model: '', keyUrl: 'https://console.x.ai', modelsUrl: 'https://docs.x.ai/docs/models', browser: 'unknown', base: 'https://api.x.ai/v1',
    privacy: 'Check xAI\'s terms for how API data is used.' },
  groq: { name: 'Groq', model: '', keyUrl: 'https://console.groq.com/keys', modelsUrl: 'https://console.groq.com/docs/models', browser: 'unknown', base: 'https://api.groq.com/openai/v1',
    privacy: 'Groq has a free tier with low limits. Check Groq\'s terms for how API data is used.' },
  openrouter: { name: 'OpenRouter', model: '', keyUrl: 'https://openrouter.ai/keys', modelsUrl: 'https://openrouter.ai/models', browser: 'yes', base: 'https://openrouter.ai/api/v1',
    privacy: 'OpenRouter passes requests on to other companies; some free models there log what you send. Check each model\'s page.' },
};

// Plain-word guides for getting a key (update 10). Links go to each provider's own site; most ask you to sign in first.
export const GUIDES = {
  gemini: { free: 'Free tier: yes, no card needed. Limits per minute and per day; on the free tier Google may use what you send to improve its products. Web source search needs billing turned on.',
    steps: ['Open Google AI Studio (link below) and sign in with a Google account.', 'Accept the terms if asked.', 'Press "Create API key". If asked, let it create a new project.', 'Copy the key (it starts with "AIza").', 'Here in Settings press "Add a key", choose Google Gemini, paste it, Save, then Test.'],
    restrict: 'Safer: in Google Cloud Console > APIs & Services > Credentials, open the key and set "Website restrictions" to this app\'s address (for example https://princeevans.dev/*), and "API restrictions" to the Generative Language API. Then the key only works from your app.' },
  anthropic: { free: 'No free tier: you buy credit first (card needed). New accounts sometimes get a small trial credit.',
    steps: ['Open the Claude Console (link below) and create an account.', 'Add credit under Billing.', 'Go to API keys and press "Create key". Give it a name.', 'Copy the key (it starts with "sk-ant-"). It is shown only once.', 'Here press "Add a key", choose Anthropic Claude, paste it, Save, then Test.'],
    restrict: 'Keys cannot be locked to one website. Set a monthly spend limit in the Console under Limits, and keep the credit small.' },
  openai: { free: 'No free tier for the API: add credit first (card needed). ChatGPT Plus does not include API credit.',
    steps: ['Open the OpenAI platform (link below) and sign in.', 'Add credit under Settings > Billing.', 'Go to API keys and press "Create new secret key".', 'Copy the key (it starts with "sk-"). It is shown only once.', 'Here press "Add a key", choose OpenAI, type a model name from their models page, paste the key, Save, then Test.'],
    restrict: 'Keys cannot be locked to one website. Set a monthly budget for the project under Settings > Limits.' },
  xai: { free: 'Check xAI\'s console for current pricing; plan on adding credit (card needed).',
    steps: ['Open the xAI console (link below) and sign in.', 'Add credit if asked.', 'Go to API keys and create a key.', 'Copy the key (it starts with "xai-").', 'Here press "Add a key", choose xAI Grok, type a model name from their models page, paste the key, Save, then Test. If Test says it cannot reach xAI, its servers may not accept browser apps; the app then uses your other keys.'],
    restrict: 'Keys cannot be locked to one website. Keep the credit small.' },
  groq: { free: 'Free tier: yes, no card needed, with low per-minute and per-day limits. Good as a free backup key.',
    steps: ['Open the Groq console (link below) and sign in.', 'Go to API Keys and press "Create API Key".', 'Copy the key (it starts with "gsk_"). It is shown only once.', 'Here press "Add a key", choose Groq, type a model name from their models page, paste the key, Save, then Test.'],
    restrict: 'Keys cannot be locked to one website. The free tier cannot charge you.' },
  openrouter: { free: 'Some models are free (their names end in ":free"), with daily limits; others need credit.',
    steps: ['Open OpenRouter (link below) and sign in.', 'Go to Keys and press "Create Key". You can set a credit limit for the key.', 'Copy the key (it starts with "sk-or-").', 'Here press "Add a key", choose OpenRouter, type a model name from their models page (for a free one, pick a name ending in ":free"), paste the key, Save, then Test.'],
    restrict: 'Set a credit limit on the key when you create it.' },
};
export const YT_GUIDE = { free: 'Free: 10,000 units a day, no card needed. One topic search uses about 101 units, so about 100 searches a day.',
  steps: ['Open Google Cloud Console (link below) and sign in with a Google account. Create a project if asked (any name).', 'Open the YouTube Data API v3 page (link below) and press "Enable".', 'Go to APIs & Services > Credentials, press "Create credentials" > "API key".', 'Copy the key (it starts with "AIza").', 'Paste it in "YouTube videos (optional key)" here, press Save key, then Test key.'],
  restrict: 'Safer: open the key in Credentials and set "Website restrictions" to this app\'s address (for example https://princeevans.dev/*), and "API restrictions" to YouTube Data API v3.',
  links: [['Google Cloud Console', 'https://console.cloud.google.com/'], ['YouTube Data API v3 page', 'https://console.cloud.google.com/apis/library/youtube.googleapis.com'], ['Credentials', 'https://console.cloud.google.com/apis/credentials']] };

// All usable keys, in the order calls try them. The old single Gemini key is moved into this list by state.js.
export const keys = () => (S.data.settings.aiKeys || []).filter(k => k.key && (k.model || PROVIDERS[k.provider]?.model));
export const hasKey = () => keys().length > 0;
export const hasSearchKey = () => keys().some(k => k.provider === 'gemini');
export let lastUsed = null; // { label, provider, model } of the key that answered last
export const usedLabel = () => lastUsed ? `${lastUsed.label} (${PROVIDERS[lastUsed.provider]?.name || lastUsed.provider}, ${lastUsed.model})` : 'AI assistant';
const rest = {}; // key id -> time it may be used again
const BUSY_MS = 60000;
const nameOf = k => k.label || PROVIDERS[k.provider]?.name || k.provider;
const modelOf = k => k.model || PROVIDERS[k.provider]?.model;

class AIError extends Error { constructor(msg, retry, wait) { super(msg); this.retry = retry; this.wait = wait; } }

export async function ask(prompt, opts = {}) {
  const list = keys();
  if (!list.length) throw new Error('Add an AI key in Settings first.');
  let pool = opts.search ? list.filter(k => k.provider === 'gemini') : list;
  if (opts.search && !pool.length) throw new Error('Finding sources on the web needs a Gemini key with billing turned on (Google Search grounding). Your keys are for other providers.');
  if (opts.only) pool = (S.data.settings.aiKeys || []).filter(k => k.id === opts.only);
  const now = Date.now();
  const ready = pool.filter(k => !(rest[k.id] > now));
  const order = ready.length ? ready : pool; // if every key is resting, try them anyway
  const busy = [];
  for (const k of order) {
    try {
      const out = await callKey(k, prompt, opts);
      lastUsed = { label: nameOf(k), provider: k.provider, model: modelOf(k) };
      if (busy.length && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ai-fallback', { detail: { used: usedLabel(), busy } }));
      return out;
    } catch (e) {
      if (!(e instanceof AIError) || !e.retry || opts.only) throw new Error(`${nameOf(k)}: ${e.message}`);
      rest[k.id] = Date.now() + (e.wait || BUSY_MS);
      busy.push(`${nameOf(k)}: ${e.message}`);
    }
  }
  throw new Error(order.length > 1 ? 'Every key was busy. ' + busy.join(' | ') : busy[0] || 'No key answered.');
}

async function send(url, init) {
  let r;
  try { r = await fetch(url, init); }
  catch { throw new AIError('could not reach the provider (no internet, or it does not allow requests from a browser app)', true); }
  const j = await r.json().catch(() => ({}));
  return { r, j };
}
function waitOf(r) { const s = parseFloat(r.headers?.get?.('retry-after')); return s > 0 ? Math.min(s, 600) * 1000 : 0; }
const busyStatus = st => st === 429 || st === 500 || st === 502 || st === 503 || st === 504 || st === 529;

function jsonHint(schema) {
  return '\n\nReply with only valid JSON, no other text' + (schema ? ', in exactly this shape (JSON Schema): ' + JSON.stringify(toJsonSchema(schema)) : '.');
}
// The quiz schema uses Gemini's upper-case types; other providers read standard JSON Schema.
function toJsonSchema(s) {
  if (!s || typeof s !== 'object') return s;
  const o = {};
  for (const [k, v] of Object.entries(s)) o[k] = k === 'type' ? String(v).toLowerCase() : (k === 'properties' ? Object.fromEntries(Object.entries(v).map(([p, d]) => [p, toJsonSchema(d)])) : (k === 'items' ? toJsonSchema(v) : v));
  return o;
}
function parseJson(text, who) {
  const t = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
  try { return JSON.parse(t); } catch {}
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(t.slice(a, b + 1)); } catch {} }
  throw new AIError(who + ' did not return valid JSON. Try again.', false);
}

async function callKey(k, prompt, { json = false, system, temperature = 0.4, schema, search = false, raw = false } = {}) {
  const P = PROVIDERS[k.provider];
  if (!P) throw new AIError('unknown provider', false);
  const model = modelOf(k);
  if (!model) throw new AIError('no model name set for this key. Add one in Settings.', false);
  if (k.provider === 'gemini') {
    const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}), ...(schema ? { responseSchema: schema } : {}) } };
    if (search) body.tools = [{ google_search: {} }];
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    const { r, j } = await send(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': k.key }, body: JSON.stringify(body) });
    if (!r.ok) {
      const msg = j.error?.message || `error ${r.status}`;
      if (search && /search|ground|tool/i.test(msg)) throw new AIError('Google Search grounding was refused for this key (' + msg + '). Google\'s pricing page (checked 26 Dec 2026) says grounding is not available on the free tier; it needs a key with billing turned on.', true);
      if (busyStatus(r.status) || j.error?.status === 'RESOURCE_EXHAUSTED' || j.error?.status === 'UNAVAILABLE') throw new AIError('busy or over its limit (' + msg + ')', true, waitOf(r));
      if ((r.status === 400 && /api key/i.test(msg)) || r.status === 401 || (r.status === 403 && /key|permission/i.test(msg))) throw new AIError('Google did not accept this key (' + msg + '). Check it in Settings.', false);
      if (r.status === 404 || /model|not found|not supported|no longer available/i.test(msg)) throw new AIError(`the model "${model}" was refused (${msg}). Change the model for this key in Settings.`, false);
      throw new AIError('error: ' + msg, false);
    }
    const text = j.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    if (raw) return { text, grounding: j.candidates?.[0]?.groundingMetadata || null };
    if (!text) throw new AIError('returned no text' + (j.promptFeedback?.blockReason ? ' (blocked: ' + j.promptFeedback.blockReason + ')' : '.'), false);
    return json ? parseJson(text, 'Gemini') : text;
  }
  if (search) throw new AIError('web search needs a Gemini key', true);
  const fullPrompt = json ? prompt + jsonHint(schema) : prompt;
  let text = '';
  if (k.provider === 'anthropic') {
    // Direct browser call; Anthropic asks browser apps to send this header to show they accept the key is on the device.
    const body = { model, max_tokens: 8000, messages: [{ role: 'user', content: fullPrompt }], output_config: { effort: 'low' } };
    if (system) body.system = system;
    const { r, j } = await send('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': k.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify(body) });
    if (!r.ok) {
      const msg = j.error?.message || `error ${r.status}`;
      if (busyStatus(r.status) || j.error?.type === 'overloaded_error' || j.error?.type === 'rate_limit_error') throw new AIError('busy or over its limit (' + msg + ')', true, waitOf(r));
      if (r.status === 401 || r.status === 403) throw new AIError('Anthropic did not accept this key (' + msg + '). Check it in Settings.', false);
      if (r.status === 404 || /model/i.test(msg)) throw new AIError(`the model "${model}" was refused (${msg}). Change the model for this key in Settings.`, false);
      throw new AIError('error: ' + msg, false);
    }
    if (j.stop_reason === 'refusal') throw new AIError('Claude declined this request.', false);
    text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  } else {
    // OpenAI-style chat API (OpenAI, xAI Grok, Groq, OpenRouter).
    const messages = [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: fullPrompt }];
    const body = { model, messages, ...(json ? { response_format: { type: 'json_object' } } : {}) };
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + k.key };
    if (k.provider === 'openrouter') headers['X-Title'] = 'Sopan HCS';
    const { r, j } = await send(P.base + '/chat/completions', { method: 'POST', headers, body: JSON.stringify(body) });
    if (!r.ok) {
      const msg = j.error?.message || (typeof j.error === 'string' ? j.error : '') || `error ${r.status}`;
      if (busyStatus(r.status) && !/quota|billing|credit/i.test(msg)) throw new AIError('busy or over its limit (' + msg + ')', true, waitOf(r));
      if (r.status === 429 || r.status === 402) throw new AIError('out of credit or quota (' + msg + ')', true, 10 * BUSY_MS);
      if (r.status === 401 || r.status === 403) throw new AIError(P.name + ' did not accept this key (' + msg + '). Check it in Settings.', false);
      if (r.status === 404 || /model/i.test(msg)) throw new AIError(`the model "${model}" was refused (${msg}). Change the model for this key in Settings.`, false);
      throw new AIError('error: ' + msg, false);
    }
    text = j.choices?.[0]?.message?.content || '';
  }
  if (raw) return { text, grounding: null };
  if (!text) throw new AIError('returned no text.', false);
  return json ? parseJson(text, P.name) : text;
}

export function topicContext(id, extra = '') {
  const n = node(id);
  const path = crumbs(id).map(x => x.title).join(' > ');
  const notes = S.data.settings.geminiSendNotes ? S.data.notes.filter(x => x.topicIds?.includes(id)).map(x => '- ' + (x.title ? x.title + ': ' : '') + x.body.slice(0, 400)).join('\n').slice(0, 3000) : '';
  return `The student is preparing for the Haryana Civil Services (HCS Executive Branch) exam conducted by HPSC.
Syllabus location: ${path}
Current topic: ${n.title}
${notes ? 'His own notes on this topic:\n' + notes + '\n' : ''}${extra}`;
}
export const SYSTEM = 'You are a careful tutor for the HCS (Haryana Civil Services) exam. Be accurate and exam-focused. Prefer Haryana and India examples. When you state a fact that could be checked, name a reliable source (NCERT book and class, official website, Constitution article, Economic Survey of Haryana) so the student can verify it. If you are not sure, say so. Use plain English.';

// Structured quiz questions: the AI must return exactly this shape, so they can be clicked and marked.
export const QUIZ_SCHEMA = { type: 'OBJECT', properties: { questions: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
  question: { type: 'STRING' }, options: { type: 'ARRAY', items: { type: 'STRING' } }, answer: { type: 'INTEGER' }, explanation: { type: 'STRING' }, subtopic: { type: 'STRING' }, verify: { type: 'STRING' }, level: { type: 'STRING' } },
  required: ['question', 'options', 'answer', 'explanation'] } } }, required: ['questions'] };
export function cleanQuiz(j) {
  return (j?.questions || []).map(q => ({ q: String(q.question || '').trim(), options: (q.options || []).map(o => String(o).trim()).filter(Boolean).slice(0, 4), answer: Number.isInteger(q.answer) ? q.answer : parseInt(q.answer, 10), explain: String(q.explanation || ''), subtopic: q.subtopic || '', verify: q.verify || '', level: ['basic', 'moderate', 'exam', 'tough'].includes(String(q.level || '').toLowerCase()) ? String(q.level).toLowerCase() : '' }))
    .filter(q => q.q && q.options.length === 4 && q.answer >= 0 && q.answer < 4);
}
