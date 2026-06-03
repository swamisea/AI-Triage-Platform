# Claude + Codex Orchestration Starter

Claude plans. Codex builds. You approve.

## How It Works

```
You: /plan "Add user authentication with JWT"
        │
        ▼
Claude decomposes into subtasks → presents plan table
        │
   You: "go"
        │
        ▼
Orchestrator writes .claude/tasks.md
Spawns one `codex exec` worker per task (parallel)
        │
   ┌────┴────┬──────────┬──────────┐
   ▼         ▼          ▼          ▼
 codex     codex      codex      codex
task-01  task-02    task-03    task-04
(schema) (API route) (UI comp)  (tests)
   │         │          │          │
   └────┬────┴──────────┴──────────┘
        ▼
Orchestrator polls tasks.md → streams progress to you
```

## Prerequisites

```bash
# Install Codex CLI
npm install -g @openai/codex

# Log in (browser-based OAuth or API key)
codex login

# Install Claude Code
npm install -g @anthropic-ai/claude-code
```

## Setup

1. Copy this `.claude/` folder into your project root
2. Copy `CLAUDE.md` into your project root
3. Fill in your `.env`:

```bash
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...        # for Codex workers
GEMINI_API_KEY=...           # optional
MONGODB_URI=mongodb://...
AI_PROVIDER=claude           # claude | gemini | ollama
OLLAMA_MODEL=llama3.2        # if using ollama
OLLAMA_BASE_URL=http://localhost:11434
```

4. Make hooks executable:
```bash
chmod +x .claude/hooks/*.sh
```

## Usage

```bash
# Start Claude Code
claude

# Plan a feature (presents breakdown, waits for approval)
/plan Add a user authentication system with JWT and refresh tokens

# After you approve → Claude writes tasks.md and spawns Codex workers
# Watch live progress in the terminal

# After all workers finish → run E2E tests
# Claude will invoke the e2e-tester subagent automatically
```

## Directory Structure

```
.claude/
├── commands/
│   └── plan.md           # /plan slash command
├── agents/
│   ├── orchestrator.md   # spawns + monitors Codex workers
│   └── e2e-tester.md     # Playwright E2E after workers finish
├── rules/
│   ├── ai-providers.md   # multi-provider abstraction rules
│   ├── mongodb.md        # DB conventions
│   ├── nextjs.md         # Next.js / React conventions
│   └── testing.md        # Jest + Playwright rules
├── hooks/
│   ├── pre-bash-check.sh # blocks dangerous commands
│   └── post-write-format.sh # auto-formats JS/TS on write
├── logs/                 # codex worker JSONL output (auto-created)
├── tasks.md              # shared task queue
├── .mcp.json             # Playwright + MongoDB MCP servers
└── settings.json         # permissions, hooks, model config
CLAUDE.md                 # top-level project rules
```

## Monitoring Worker Logs

```bash
# Watch a specific worker's output live
tail -f .claude/logs/task-02.jsonl | jq '.type, .content'

# Check if a worker process is still running
kill -0 $(cat .claude/logs/task-02.pid) && echo "running" || echo "done"

# See all task statuses at once
grep "|" .claude/tasks.md
```

## Cost Tips

- Orchestrator runs on Opus (complex reasoning for planning)
- Codex workers use codex-1 (optimized for implementation)
- Spawn max 6 workers at a time to avoid rate limits
- Use `/plan` on small, well-scoped features for best results
