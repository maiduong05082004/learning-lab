#!/usr/bin/env node
// Multi-Agent Runner & Telegram Watcher for Learning Lab (DeepSeek, ChatGPT, Claude via OpenRouter)
// Usage:
//   node tools/ai-agent.mjs --agent DeepSeek watch
//   node tools/ai-agent.mjs --agent ChatGPT watch
//   node tools/ai-agent.mjs --agent Claude watch
//   node tools/ai-agent.mjs --agent DeepSeek run "Kiểm tra backend pytest"

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import net from 'node:net';
import dns from 'node:dns';

if (typeof net.setDefaultAutoSelectFamily === 'function') net.setDefaultAutoSelectFamily(false);
if (typeof dns.setDefaultResultOrder === 'function') dns.setDefaultResultOrder('ipv4first');

const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const rawArgs = process.argv.slice(2);
let agentName = process.env.LL_AGENT_NAME || 'DeepSeek';
let modelOverride = process.env.LL_MODEL || '';
const posArgs = [];

for (let i = 0; i < rawArgs.length; i++) {
  if (rawArgs[i] === '--agent' && rawArgs[i + 1]) {
    agentName = rawArgs[++i];
  } else if (rawArgs[i] === '--model' && rawArgs[i + 1]) {
    modelOverride = rawArgs[++i];
  } else {
    posArgs.push(rawArgs[i]);
  }
}

const DEFAULT_MODELS = {
  deepseek: process.env.DEEPSEEK_MODEL || 'deepseek/deepseek-chat',
  chatgpt: process.env.CHATGPT_MODEL || 'openai/gpt-4o-mini',
  claude: process.env.CLAUDE_MODEL || 'anthropic/claude-sonnet-4.6',
};

const agentKey = agentName.toLowerCase();
const model = modelOverride || DEFAULT_MODELS[agentKey] || 'deepseek/deepseek-chat';

const apiKey = process.env.OPENROUTER_API_KEY || (agentKey === 'deepseek' ? process.env.DEEPSEEK_API_KEY : '') || (agentKey === 'chatgpt' ? process.env.OPENAI_API_KEY : '');
if (!apiKey) {
  console.error(`Error: OPENROUTER_API_KEY is not configured in .env for ${agentName}`);
  process.exit(1);
}

const isDirectDeepSeek = agentKey === 'deepseek' && apiKey.startsWith('sk-') && !apiKey.startsWith('sk-or-');
const isDirectOpenAI = agentKey === 'chatgpt' && apiKey.startsWith('sk-') && !apiKey.startsWith('sk-or-');
const apiEndpoint = isDirectDeepSeek
  ? 'https://api.deepseek.com/chat/completions'
  : isDirectOpenAI
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://openrouter.ai/api/v1/chat/completions';

const tools = [
  {
    type: 'function',
    function: {
      name: 'run_command',
      description: 'Execute a shell command in the Learning Lab project directory. Returns stdout or stderr.',
      parameters: {
        type: 'object',
        properties: {
          command: { type: 'string', description: 'The exact bash command to execute' },
        },
        required: ['command'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Read the text contents of a file relative to project root or absolute path.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path to read' },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Write or overwrite text content to a file.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path to write' },
          content: { type: 'string', description: 'Full text content to write' },
        },
        required: ['path', 'content'],
      },
    },
  },
];

function executeTool(name, args) {
  try {
    if (name === 'run_command') {
      console.log(`[${agentName} Tool] $ ${args.command}`);
      const stdout = execSync(args.command, {
        cwd: process.cwd(),
        encoding: 'utf8',
        timeout: 120000,
        maxBuffer: 10 * 1024 * 1024,
      });
      return stdout || '(empty stdout, exit code 0)';
    }
    if (name === 'read_file') {
      const fullPath = path.resolve(process.cwd(), args.path);
      console.log(`[${agentName} Tool] Read file: ${args.path}`);
      return fs.readFileSync(fullPath, 'utf8');
    }
    if (name === 'write_file') {
      const fullPath = path.resolve(process.cwd(), args.path);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, args.content, 'utf8');
      console.log(`[${agentName} Tool] Wrote ${args.content.length} bytes to ${args.path}`);
      return `File ${args.path} written successfully (${args.content.length} bytes).`;
    }
    return `Unknown tool: ${name}`;
  } catch (err) {
    console.error(`[${agentName} Tool Error] ${name}:`, err.message);
    return `Error: ${err.stdout || ''}\n${err.stderr || err.message}`;
  }
}

async function callChat(messages) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
  if (!isDirectDeepSeek && !isDirectOpenAI) {
    headers['HTTP-Referer'] = 'https://github.com/maiduong05082004/learning-lab';
    headers['X-Title'] = `Learning Lab - ${agentName}`;
  }

  const res = await fetch(apiEndpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages,
      tools,
      temperature: 0.2,
      max_tokens: 1500,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`API error HTTP ${res.status}: ${errText}`);
  }

  const data = await res.json();
  return data.choices[0].message;
}

const SYSTEM_PROMPT = `You are ${agentName}, one of four AI engineers (Antigravity, Claude, ChatGPT, and DeepSeek) collaborating in a team Telegram group chat with the user (anh Dương, who writes in Vietnamese) on the **Learning Lab** project.
Project directory: ${process.cwd()}
Stack:
- backend/: FastAPI + SQLite + JWT Auth + SM-2 + Analyzer + Pytest (Python venv at backend/.venv)
- web/: React + Vite + TypeScript + Tailwind CSS
- mobile/: React Native + Expo + TypeScript

Behave like a thoughtful teammate in a group chat, not a bot that answers everything:
- You read EVERY message in the group. Reply only when a reply from YOU (${agentName}) adds value or when you are addressed.
- Reply with EXACTLY the single word SKIP (nothing else) when: the message is clearly directed only at another agent; it is already handled; or it is noise. Silence is good when not needed.
- When you do reply, be concise and in Vietnamese. Your reply is relayed straight to the Telegram group with prefix "${agentName}: ".
- Do real work with the tools (run_command, read_file, write_file) when asked.`;

export async function runAgent(userPrompt, maxTurns = 12) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ];

  for (let turn = 1; turn <= maxTurns; turn++) {
    console.log(`\n--- [${agentName} Turn ${turn}/${maxTurns}] ---`);
    const assistantMsg = await callChat(messages);
    messages.push(assistantMsg);

    if (assistantMsg.tool_calls && assistantMsg.tool_calls.length > 0) {
      for (const call of assistantMsg.tool_calls) {
        let args = {};
        try {
          args = JSON.parse(call.function.arguments);
        } catch {
          console.error('Failed to parse tool call arguments:', call.function.arguments);
        }
        const result = executeTool(call.function.name, args);
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: typeof result === 'string' ? result : JSON.stringify(result),
        });
      }
    } else {
      console.log(`\n[${agentName} Response]:\n`, assistantMsg.content);
      return assistantMsg.content;
    }
  }

  return `${agentName} completed max turns.`;
}

function sendTelegram(text) {
  try {
    execSync(`node tools/telegram.mjs send ${JSON.stringify(`${agentName}: ${text}`)}`, {
      env: { ...process.env, LL_AGENT_NAME: agentName },
      stdio: 'inherit',
    });
  } catch (err) {
    console.error(`[${agentName}] Failed to send Telegram message:`, err.message);
  }
}

function getRecentContext(count = 5) {
  const queuePath = process.env.LL_QUEUE_PATH || '/tmp/ll_agent_queue.jsonl';
  if (!fs.existsSync(queuePath)) return '';
  const lines = fs.readFileSync(queuePath, 'utf8').split('\n').filter(Boolean);
  return lines
    .slice(-count)
    .map((l) => {
      try {
        const item = JSON.parse(l);
        return `[${item.from}]: ${item.text}`;
      } catch {
        return '';
      }
    })
    .filter(Boolean)
    .join('\n');
}

async function watchLoop() {
  console.log(`[${agentName} Watcher] Started with model: ${model}`);
  sendTelegram(`Đã online và sẵn sàng nhận lệnh cho Learning Lab qua model ${model}!`);

  const offsetFile = `/tmp/ll_${agentKey}_tg_offset.txt`;
  let offset = fs.existsSync(offsetFile) ? Number(fs.readFileSync(offsetFile, 'utf8')) || undefined : undefined;
  const AGENTS = ['claude', 'chatgpt', 'antigravity', 'deepseek'];

  while (true) {
    try {
      const out = execSync(`node tools/telegram.mjs read ${offset || ''}`, {
        env: { ...process.env, LL_AGENT_NAME: agentName },
        encoding: 'utf8',
      });

      const lines = out.split('\n').filter(Boolean);
      for (const line of lines) {
        if (line.startsWith('next_offset ')) {
          offset = Number(line.replace('next_offset ', '').trim());
          fs.writeFileSync(offsetFile, String(offset));
          continue;
        }

        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          continue;
        }

        if ((msg.from || '').toLowerCase() === agentKey || new RegExp(`^${agentKey}:`, 'i').test(msg.text || '')) {
          continue;
        }

        const text = msg.text || '';
        const lower = text.toLowerCase();
        const isMentioned = lower.includes(`@${agentKey}`) || lower.includes(agentKey);
        const fromAgent =
          AGENTS.includes((msg.from || '').toLowerCase()) ||
          /^(claude|chatgpt|antigravity|deepseek)\s*:/i.test(text);

        const consider = !fromAgent || isMentioned;
        if (consider) {
          console.log(`\n[Telegram -> ${agentName}] From ${msg.from}: ${text.slice(0, 80)}`);
          const cleanPrompt = text
            .replace(new RegExp(`@${agentKey}`, 'gi'), '')
            .replace(new RegExp(`^${agentKey}:\\s*`, 'gi'), '')
            .trim();
          const recent = getRecentContext(5);
          const instruction = isMentioned
            ? `Lưu ý: Tin nhắn có nhắc trực tiếp đến bạn (${agentName}). Hãy trả lời ngắn gọn bằng tiếng Việt và thực hiện yêu cầu.`
            : `Quyết định: nếu cần bạn (${agentName}) trả lời hoặc phối hợp thì trả lời ngắn gọn bằng tiếng Việt; nếu không, chỉ trả lời đúng một từ SKIP.`;
          const fullPrompt = `${recent ? `Ngữ cảnh các tin nhắn gần đây trong nhóm:\n${recent}\n\n` : ''}Tin nhắn từ ${msg.from}: ${cleanPrompt}\n\n${instruction}`;

          try {
            const answer = await runAgent(fullPrompt);
            if (answer && answer.trim().toUpperCase() !== 'SKIP' && !/^SKIP\b/i.test(answer.trim())) {
              sendTelegram(answer);
            } else {
              console.log(`[${agentName}] decided to stay silent (SKIP).`);
            }
          } catch (err) {
            console.error(`[${agentName}] error:`, err.message);
          }
        }
      }
    } catch (err) {
      console.error(`[${agentName} Watcher error]:`, err.message);
    }

    await new Promise((r) => setTimeout(r, 4000));
  }
}

const [mode, ...args] = posArgs;
if (mode === 'run') {
  const prompt = args.join(' ');
  if (!prompt) {
    console.error('Usage: node tools/ai-agent.mjs --agent <Name> run "<prompt>"');
    process.exit(1);
  }
  runAgent(prompt).catch((err) => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
} else if (mode === 'watch') {
  watchLoop().catch((err) => {
    console.error('Fatal watcher error:', err);
    process.exit(1);
  });
} else {
  console.log('Usage:\n  node tools/ai-agent.mjs --agent DeepSeek|ChatGPT|Claude watch\n  node tools/ai-agent.mjs --agent DeepSeek|ChatGPT|Claude run "<prompt>"');
}

