// Gemini helper. The key is the student's own, entered in Settings and kept in this device's storage.
// Requests go straight from this device to Google's Gemini API; nothing passes through any other server.
// Gemini can explain, draw, quiz and suggest. It can never change the syllabus order: suggestions wait for his OK.
import { S, crumbs, node } from './state.js';
export const hasKey = () => !!S.data.settings.geminiKey;
export async function ask(prompt, { json = false, system, temperature = 0.4, schema, search = false, raw = false } = {}) {
  const key = S.data.settings.geminiKey;
  if (!key) throw new Error('Add your Gemini API key in Settings first.');
  const model = S.data.settings.geminiModel || 'gemini-3.8-flash';
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}), ...(schema ? { responseSchema: schema } : {}) },
  };
  if (search) body.tools = [{ google_search: {} }];
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j.error?.message || `error ${r.status}`;
    if (search && /search|ground|tool/i.test(msg)) throw new Error('Google Search grounding was refused for this key (' + msg + '). Google\'s pricing page (checked 26 Dec 2026) says grounding is not available on the free tier; it needs a key with billing turned on.');
    if (r.status === 404 || /model|not found|not supported|no longer available|access/i.test(msg) && r.status !== 429 && r.status !== 400)
      throw new Error(`Gemini refused the model "${model}" (${msg}). Pick another model in Settings > Gemini; the newest stable Flash is the default.`);
    if (r.status === 400 && /api key/i.test(msg)) throw new Error('Gemini did not accept the API key. Check it in Settings > Gemini.');
    if (r.status === 429) throw new Error('Gemini says you have hit your usage limit for now (' + msg + '). Wait a bit, or try a Flash-Lite model.');
    throw new Error('Gemini answered with an error: ' + msg);
  }
  const text = j.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
  if (raw) return { text, grounding: j.candidates?.[0]?.groundingMetadata || null };
  if (!text) throw new Error('Gemini returned no text' + (j.promptFeedback?.blockReason ? ' (blocked: ' + j.promptFeedback.blockReason + ')' : '.'));
  if (!json) return text;
  try { return JSON.parse(text.replace(/^```json\s*|```\s*$/g, '')); } catch { throw new Error('Gemini did not return valid JSON. Try again.'); }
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

// Structured quiz questions: Gemini must return exactly this shape, so they can be clicked and marked.
export const QUIZ_SCHEMA = { type: 'OBJECT', properties: { questions: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
  question: { type: 'STRING' }, options: { type: 'ARRAY', items: { type: 'STRING' } }, answer: { type: 'INTEGER' }, explanation: { type: 'STRING' }, subtopic: { type: 'STRING' }, verify: { type: 'STRING' } },
  required: ['question', 'options', 'answer', 'explanation'] } } }, required: ['questions'] };
export function cleanQuiz(j) {
  return (j?.questions || []).map(q => ({ q: String(q.question || '').trim(), options: (q.options || []).map(o => String(o).trim()).filter(Boolean).slice(0, 4), answer: Number.isInteger(q.answer) ? q.answer : parseInt(q.answer, 10), explain: String(q.explanation || ''), subtopic: q.subtopic || '', verify: q.verify || '' }))
    .filter(q => q.q && q.options.length === 4 && q.answer >= 0 && q.answer < 4);
}
