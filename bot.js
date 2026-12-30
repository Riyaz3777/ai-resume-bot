import { extractText, getDocumentProxy } from 'unpdf';
import mammoth from 'mammoth';
import { buildReport } from './report.js';
import { analyse } from './rules.js';

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) { console.error('Set TELEGRAM_BOT_TOKEN in .env'); process.exit(1); }
const API = `https://api.telegram.org/bot${token}`;
const chats = new Map(); // chatId -> { jd, locked, results }

async function tg(method, body) {
  const res = await fetch(`${API}/${method}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`${method}: ${data.description}`);
  return data.result;
}

async function send(chat_id, text) {
  for (let i = 0; i < text.length; i += 4000) await tg('sendMessage', { chat_id, text: text.slice(i, i + 4000) });
}

async function readResume(doc) {
  const ext = doc.file_name?.split('.').pop().toLowerCase();
  if (!['pdf', 'docx', 'txt'].includes(ext)) throw new Error('Send a PDF, DOCX or TXT file.');
  if (doc.file_size > 5 * 1024 * 1024) throw new Error('File is over 5 MB.');
  const { file_path } = await tg('getFile', { file_id: doc.file_id });
  const res = await fetch(`https://api.telegram.org/file/bot${token}/${file_path}`);
  if (!res.ok) throw new Error('Could not download the file.');
  const buf = Buffer.from(await res.arrayBuffer());
  if (ext === 'txt') return buf.toString('utf8');
  if (ext === 'docx') return (await mammoth.extractRawText({ buffer: buf })).value;
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  return (await extractText(pdf, { mergePages: true })).text;
}

async function handle(msg) {
  const id = msg.chat.id;
  const state = chats.get(id) ?? { jd: '', locked: false, results: [] };
  chats.set(id, state);
  const text = msg.text?.trim();

  if (text === '/start' || text === '/newjd') {
    chats.set(id, { jd: '', locked: false, results: [] });
    return send(id, 'Paste the job description, then send one or more resumes (PDF, DOCX or TXT).');
  }
  if (text === '/rank') {
    const list = [...state.results].sort((a, b) => b.score - a.score)
      .map((r, i) => `${i + 1}. ${r.name}: ${r.score}/100`).join('\n');
    return send(id, list || 'No resumes scored yet.');
  }
  if (text?.startsWith('/')) return send(id, '/newjd new job description\n/rank compare resumes sent so far');
  if (text) {
    if (state.locked) return send(id, 'Send another resume, or /newjd to change the job description.');
    state.jd += `\n${text}`;
    return send(id, 'Job description saved. Now send the resume file(s).');
  }
  if (msg.document) {
    if (!state.jd) return send(id, 'Paste the job description first.');
    state.locked = true;
    try {
      const resume = await readResume(msg.document);
      if (resume.trim().length < 50) throw new Error('No readable text found. Scanned images are not supported.');
      const scored = analyse(resume, state.jd);
      if (scored) state.results.push({ name: msg.document.file_name, score: scored.score });
      await send(id, await buildReport(msg.document.file_name, resume, state.jd));
    } catch (e) {
      console.error(e.message);
      await send(id, `Could not analyse ${msg.document.file_name}: ${e.message}`);
    }
  }
}

console.log('Bot is running. Press Ctrl+C to stop.');
let offset = 0;
while (true) {
  try {
    for (const u of await tg('getUpdates', { offset, timeout: 30 })) {
      offset = u.update_id + 1;
      if (u.message) await handle(u.message).catch((e) => console.error(e.message));
    }
  } catch (e) {
    console.error('Telegram error:', e.message);
    await new Promise((r) => setTimeout(r, 5000));
  }
}
