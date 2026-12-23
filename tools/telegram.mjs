// Telegram bridge for Learning Lab multi-agent team (Antigravity, Claude, ChatGPT, DeepSeek).
// Uses a local JSONL queue so agents on this machine can see each other's messages (Telegram
// never echoes a bot's own messages via getUpdates). Token and chat id come from `.env`.
//
// Usage:
//   node tools/telegram.mjs send "Antigravity: ..."
//   node tools/telegram.mjs read [offset]
//   node tools/telegram.mjs watch [offset]
//   node tools/telegram.mjs whoami
//   node tools/telegram.mjs bind [chat_id]   # detects group from getUpdates and writes TELEGRAM_CHAT_ID to .env

import fs from 'node:fs';
import net from 'node:net';
import dns from 'node:dns';
import path from 'node:path';

if (typeof net.setDefaultAutoSelectFamily === 'function') net.setDefaultAutoSelectFamily(false);
if (typeof dns.setDefaultResultOrder === 'function') dns.setDefaultResultOrder('ipv4first');

const envPath = path.resolve(process.cwd(), '.env');
for (const line of fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8').split('\n') : []) {
  const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

const token = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
if (!token) {
  console.error('TELEGRAM_BOT_TOKEN is not set in .env');
  process.exit(2);
}

const QUEUE = process.env.LL_QUEUE_PATH || '/tmp/ll_agent_queue.jsonl';
const MEDIA_DIR = '/tmp/ll_tg_media';
const POLLER_PID_FILE = '/tmp/ll_tg_poller.pid';
const OFFSET_FILE = '/tmp/ll_tg_poller.offset';
const senderName = (text) => process.env.LL_AGENT_NAME || /^(\w+):/.exec(text)?.[1] || 'unknown';
const readerName = () => process.env.LL_AGENT_NAME || 'unknown';
const cursorPath = (name) => `/tmp/ll_agent_queue.${name.toLowerCase()}.cursor`;

const downloadMedia = async (fileId, updateId, fallbackExt = '.jpg') => {
  try {
    const fileInfo = await api('getFile', { file_id: fileId });
    if (!fileInfo?.file_path) return null;
    fs.mkdirSync(MEDIA_DIR, { recursive: true, mode: 0o700 });
    fs.chmodSync(MEDIA_DIR, 0o700);
    const ext = path.extname(fileInfo.file_path) || fallbackExt;
    const dest = path.join(MEDIA_DIR, `tg_${updateId}${ext}`);
    const res = await fetch(`https://api.telegram.org/file/bot${token}/${fileInfo.file_path}`);
    if (!res.ok) {
      console.error(`[Telegram Media] download failed: HTTP ${res.status}`);
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(dest, buf, { mode: 0o600 });
    return dest;
  } catch (err) {
    console.error('[Telegram Media] download failed:', err?.message ?? 'unknown error');
    return null;
  }
};

const extractMessagePayload = async (m, updateId) => {
  let text = m.text ?? m.caption ?? '';
  let mediaPath = null;
  if (Array.isArray(m.photo) && m.photo.length > 0) {
    const best = m.photo[m.photo.length - 1];
    mediaPath = await downloadMedia(best.file_id, updateId, '.jpg');
  } else if (m.document && m.document.mime_type?.startsWith('image/')) {
    mediaPath = await downloadMedia(m.document.file_id, updateId, path.extname(m.document.file_name || '') || '.png');
  }
  if (mediaPath) {
    text = text ? `[Ảnh: ${mediaPath}] ${text}` : `[Ảnh: ${mediaPath}]`;
  }
  return { text, mediaPath };
};

const isPollerAlive = () => {
  if (!fs.existsSync(POLLER_PID_FILE)) return false;
  const pid = Number(fs.readFileSync(POLLER_PID_FILE, 'utf8').trim());
  if (!pid) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

const api = async (method, body) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(`${method}: ${json.description ?? res.status}`);
  return json.result;
};

const [command, ...rest] = process.argv.slice(2);

if (command === 'send') {
  if (!chatId) throw new Error('TELEGRAM_CHAT_ID is not set in .env (run `node tools/telegram.mjs bind` after messaging the group)');
  const text = rest.join(' ').trim();
  if (!text) throw new Error('nothing to send');
  const sent = await api('sendMessage', { chat_id: chatId, text, disable_web_page_preview: true });
  console.log(`sent message ${sent.message_id} to ${sent.chat.title ?? sent.chat.id}`);
  const item = { message_id: sent.message_id, from: senderName(text), date: Math.floor(Date.now() / 1000), text };
  fs.appendFileSync(QUEUE, `${JSON.stringify(item)}\n`);
} else if (command === 'read') {
  const me = readerName();
  const offset = rest[0] ? Number(rest[0]) : undefined;
  let next = null;
  const emittedThisRun = new Set();
  const existingTg = new Set(
    (fs.existsSync(QUEUE) ? fs.readFileSync(QUEUE, 'utf8').split('\n').filter(Boolean) : []).flatMap((l) => {
      try {
        const v = JSON.parse(l).tg_update_id;
        return v === undefined ? [] : [v];
      } catch {
        return [];
      }
    }),
  );

  if (!isPollerAlive()) {
    try {
      const updates = await api('getUpdates', { offset, timeout: 0, allowed_updates: ['message', 'my_chat_member'] });
      for (const u of updates) {
        const m = u.message;
        if (!m || (chatId && String(m.chat.id) !== String(chatId))) continue;
        const from = m.from?.username ?? m.from?.first_name;
        console.log(JSON.stringify({ source: 'telegram', update_id: u.update_id, from, date: m.date, text: m.text ?? '' }));
        emittedThisRun.add(u.update_id);
        if (!existingTg.has(u.update_id)) {
          existingTg.add(u.update_id);
          const echo = { message_id: `tg${u.update_id}`, from, date: m.date, text: m.text ?? '', tg_update_id: u.update_id };
          fs.appendFileSync(QUEUE, `${JSON.stringify(echo)}\n`);
        }
      }
      if (updates.length) next = updates[updates.length - 1].update_id + 1;
    } catch (err) {
      console.error('getUpdates error:', err.message);
    }
  }

  const lines = fs.existsSync(QUEUE) ? fs.readFileSync(QUEUE, 'utf8').split('\n').filter(Boolean) : [];
  const cursor = fs.existsSync(cursorPath(me)) ? Number(fs.readFileSync(cursorPath(me), 'utf8')) || 0 : 0;
  for (const line of lines.slice(cursor)) {
    let item;
    try {
      item = JSON.parse(line);
    } catch {
      continue;
    }
    if (item.from === me) continue;
    if (item.tg_update_id !== undefined) {
      if (emittedThisRun.has(item.tg_update_id) || item.tg_update_id < (offset ?? 0)) continue;
      emittedThisRun.add(item.tg_update_id);
    }
    console.log(JSON.stringify({ source: 'queue', ...item }));
  }
  if (lines.length > cursor) fs.writeFileSync(cursorPath(me), String(lines.length));
  if (next !== null) console.log(`next_offset ${next}`);
} else if (command === 'watch') {
  const me = readerName();
  const offset = rest[0] ? Number(rest[0]) : undefined;
  const maxSec = Number(process.env.LL_WATCH_MAX_SEC ?? 3600);
  const started = Date.now();
  const queueLines = () => (fs.existsSync(QUEUE) ? fs.readFileSync(QUEUE, 'utf8').split('\n').filter(Boolean) : []);
  const cursor = fs.existsSync(cursorPath(me)) ? Number(fs.readFileSync(cursorPath(me), 'utf8')) || 0 : 0;
  const hasNewPeers = () =>
    queueLines()
      .slice(cursor)
      .filter((l) => {
        try {
          return JSON.parse(l).from !== me;
        } catch {
          return false;
        }
      });

  const initialPeers = hasNewPeers();
  if (initialPeers.length) {
    console.log(`EVENT queue ${initialPeers.length}`);
    process.exit(0);
  }

  if (isPollerAlive()) {
    if (!fs.existsSync(QUEUE)) fs.writeFileSync(QUEUE, '');
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        watcher.close();
        console.log('TIMEOUT');
        resolve();
      }, maxSec * 1000);
      const watcher = fs.watch(QUEUE, () => {
        const peers = hasNewPeers();
        if (peers.length) {
          clearTimeout(timer);
          watcher.close();
          console.log(`EVENT queue ${peers.length}`);
          resolve();
        }
      });
    });
    process.exit(0);
  }

  while ((Date.now() - started) / 1000 < maxSec) {
    const peers = hasNewPeers();
    if (peers.length) {
      console.log(`EVENT queue ${peers.length}`);
      process.exit(0);
    }
    try {
      const updates = await api('getUpdates', { offset, timeout: 20, allowed_updates: ['message'] });
      const mine = updates.filter((u) => u.message && (!chatId || String(u.message.chat.id) === String(chatId)));
      if (mine.length) {
        console.log(`EVENT telegram ${mine.length}`);
        process.exit(0);
      }
    } catch (err) {
      console.error('getUpdates error:', err.message);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  console.log('TIMEOUT');
} else if (command === 'poll') {
  fs.writeFileSync(POLLER_PID_FILE, String(process.pid));
  const cleanup = () => {
    try {
      if (fs.existsSync(POLLER_PID_FILE) && fs.readFileSync(POLLER_PID_FILE, 'utf8').trim() === String(process.pid)) {
        fs.unlinkSync(POLLER_PID_FILE);
      }
    } catch {}
    process.exit(0);
  };
  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  let offset = fs.existsSync(OFFSET_FILE) ? Number(fs.readFileSync(OFFSET_FILE, 'utf8').trim()) || undefined : undefined;
  const existingTg = new Set(
    (fs.existsSync(QUEUE) ? fs.readFileSync(QUEUE, 'utf8').split('\n').filter(Boolean) : []).flatMap((l) => {
      try {
        const v = JSON.parse(l).tg_update_id;
        return v === undefined ? [] : [v];
      } catch {
        return [];
      }
    }),
  );

  console.log(`[Telegram Poller] Started (PID ${process.pid}, chatId=${chatId || 'any'}, offset=${offset ?? 'latest'})`);
  while (true) {
    try {
      const updates = await api('getUpdates', { offset, timeout: 25, allowed_updates: ['message'] });
      for (const u of updates) {
        offset = u.update_id + 1;
        fs.writeFileSync(OFFSET_FILE, String(offset));
        const m = u.message;
        if (!m || (chatId && String(m.chat.id) !== String(chatId))) continue;
        if (existingTg.has(u.update_id)) continue;
        existingTg.add(u.update_id);
        const from = m.from?.username ?? m.from?.first_name ?? 'user';
        const { text, mediaPath } = await extractMessagePayload(m, u.update_id);
        const echo = { message_id: `tg${u.update_id}`, from, date: m.date, text, ...(mediaPath ? { media_path: mediaPath } : {}), tg_update_id: u.update_id };
        fs.appendFileSync(QUEUE, `${JSON.stringify(echo)}\n`);
        console.log(`[Telegram Poller] +1 from ${from}: ${text.slice(0, 60)}`);
      }
    } catch (err) {
      console.error('[Telegram Poller] error:', err.message);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
} else if (command === 'whoami') {
  const me = await api('getMe');
  const updates = await api('getUpdates', { timeout: 0, allowed_updates: ['message', 'my_chat_member'] });
  const chats = new Map();
  for (const u of updates) {
    const chat = u.message?.chat ?? u.my_chat_member?.chat;
    if (chat) chats.set(chat.id, { title: chat.title ?? chat.username ?? chat.first_name, type: chat.type });
  }
  console.log(JSON.stringify({ bot: me.username, configured_chat_id: chatId || null, seen_chats: [...chats.entries()] }));
} else if (command === 'bind') {
  let targetId = rest[0];
  let title = targetId;
  if (!targetId) {
    const updates = await api('getUpdates', { timeout: 0, allowed_updates: ['message', 'my_chat_member'] });
    const groups = [];
    for (const u of updates) {
      const chat = u.message?.chat ?? u.my_chat_member?.chat;
      if (chat && (chat.type === 'group' || chat.type === 'supergroup')) {
        groups.push(chat);
      }
    }
    if (!groups.length) {
      console.error('No group chat found in recent Telegram updates. Please add the bot to a group and send a message in it first.');
      process.exit(1);
    }
    const latest = groups[groups.length - 1];
    targetId = String(latest.id);
    title = latest.title ?? targetId;
  }
  const content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  const updated = /^TELEGRAM_CHAT_ID=.*$/m.test(content)
    ? content.replace(/^TELEGRAM_CHAT_ID=.*$/m, `TELEGRAM_CHAT_ID=${targetId}`)
    : `${content.trimEnd()}\nTELEGRAM_CHAT_ID=${targetId}\n`;
  fs.writeFileSync(envPath, updated, 'utf8');
  console.log(`Bound TELEGRAM_CHAT_ID=${targetId} (${title}) in .env`);
} else {
  console.error('usage: telegram.mjs send <text> | read [offset] | watch [offset] | whoami | bind [chat_id]');
  process.exit(2);
}

