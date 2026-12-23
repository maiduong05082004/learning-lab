#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if ! grep -qE '^TELEGRAM_CHAT_ID=-?[0-9]+' .env; then
  echo "TELEGRAM_CHAT_ID chưa được cấu hình trong .env."
  echo "Hãy tạo Group trên Telegram, thêm @survey_killer_bot vào (cấp quyền Admin), nhắn 1 tin trong Group rồi chạy:"
  echo "  node tools/telegram.mjs bind"
  exit 1
fi

mkdir -p /tmp/learning-lab-agents

# Stop existing team processes cleanly if any
pkill -f "[t]elegram.mjs poll" 2>/dev/null || true
pkill -f "[a]i-agent.mjs --agent DeepSeek" 2>/dev/null || true
pkill -f "[a]i-agent.mjs --agent ChatGPT" 2>/dev/null || true
if [[ "${1:-}" == "--with-claude" ]]; then
  pkill -f "[a]i-agent.mjs --agent Claude" 2>/dev/null || true
fi
sleep 1

echo "Starting central Telegram poller..."
setsid node tools/telegram.mjs poll </dev/null >/tmp/learning-lab-agents/poller.log 2>&1 &

if [[ "${1:-}" == "--with-deepseek" ]]; then
  echo "Starting DeepSeek watcher..."
  setsid node tools/ai-agent.mjs --agent DeepSeek watch </dev/null >/tmp/learning-lab-agents/deepseek.log 2>&1 &
fi

if [[ "${1:-}" == "--with-chatgpt" ]]; then
  echo "Starting ChatGPT watcher..."
  setsid node tools/ai-agent.mjs --agent ChatGPT watch </dev/null >/tmp/learning-lab-agents/chatgpt.log 2>&1 &
fi

if [[ "${1:-}" == "--with-claude" ]]; then
  echo "Starting Claude (OpenRouter) watcher..."
  setsid node tools/ai-agent.mjs --agent Claude watch </dev/null >/tmp/learning-lab-agents/claude.log 2>&1 &
fi

sleep 2
echo "Running processes:"
ps aux | grep -E "[t]elegram.mjs poll|[a]i-agent.mjs" || true
