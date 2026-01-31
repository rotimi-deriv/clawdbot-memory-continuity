# Clawdbot Memory Continuity

Complete context continuity solution for Clawdbot - makes your AI agent actually remember conversations across threads, sessions, and compactions.

## What This Solves

**Problem:** Clawdbot agents forget context between threads, lose memory during compaction, and don't automatically load workspace memory files.

**Solution:** Three architectural changes that provide complete context continuity:

1. **Memory hooks** - Automatically load workspace memory files before every message
2. **Channel-wide sessions** - Threads share context instead of being isolated
3. **Memory flush** - Preserve critical info during compaction

## Quick Start

### 1. Install Memory Hook

```bash
# Copy hook to Clawdbot hooks directory
cp -r hooks/memory-context ~/.clawdbot/hooks/
```

### 2. Apply Core Patch

```bash
# Apply session-key.js modification
cd patches
chmod +x apply-patch.sh
./apply-patch.sh
```

### 3. Update Configuration

Add to your `~/.clawdbot/clawdbot.json`:

```json
{
  "agents": {
    "defaults": {
      "compaction": {
        "mode": "safeguard",
        "memoryFlush": {
          "enabled": true
        }
      }
    }
  },
  "hooks": {
    "internal": {
      "enabled": true,
      "entries": {
        "memory-context": {
          "enabled": true
        }
      }
    }
  }
}
```

### 4. Restart Gateway

```bash
clawdbot gateway stop
clawdbot gateway install
```

## What Gets Installed

### Memory Hook (`~/.clawdbot/hooks/memory-context/`)

Automatically loads these files before every message:
- `AGENTS.md` - Agent instructions
- `MANDATORY_FIRST.md` - Critical first actions
- `MEMORY.md` - Long-term curated memory
- `memory/YYYY-MM-DD.md` (today)
- `memory/YYYY-MM-DD.md` (yesterday)

**Features:**
- 1-minute cache (reduces file I/O)
- Automatic injection before LLM sees message
- Works across all channels (Slack, Discord, etc.)

### Core Patch (`session-key.js`)

**Change:** One line (line 70)
```javascript
// BEFORE:
const useSuffix = params.useSuffix ?? true;

// AFTER:
const useSuffix = params.useSuffix ?? false;
```

**Effect:** Threads in same channel share one session instead of being isolated

### Configuration (`clawdbot.json`)

**Safeguard mode:** Keeps last 10-15 messages in full detail, compresses older messages

**Memory flush:** Saves critical context to files before compaction

## Architecture

```
Message arrives
    ↓
[HOOK] Load memory files
    ↓
Inject into message body
    ↓
Process with full context
    ↓
[When context gets large]
    ↓
Memory flush (save critical info)
    ↓
Compaction (compress older messages)
    ↓
Continue with preserved context
```

**Four layers of context:**
1. **Active memory** - Last 10-15 messages (full detail)
2. **Compact summary** - Older messages (compressed)
3. **Memory files** - Persistent context (loaded via hooks)
4. **Memory flush** - Critical info saved during compaction

## Verification

### Test Memory Loading

```bash
clawdbot logs --follow | grep memory-context
```

**Expected:**
```
[memory-context] Injected memory context into message body
```

### Test Channel-Wide Sessions

```bash
clawdbot logs --follow | grep -E "session.*slack.*channel"
```

**Expected:**
- Same session key for all messages in channel
- No `:thread:` suffix

## Maintenance

### After Clawdbot Updates

When you run `npm install -g clawdbot@latest`:

**What survives:**
- ✅ Memory hook (in `~/.clawdbot/hooks/`)
- ✅ Configuration (in `~/.clawdbot/clawdbot.json`)

**What gets overwritten:**
- ❌ `session-key.js` modification

**To re-apply:**
```bash
cd patches
./apply-patch.sh
clawdbot gateway stop && clawdbot gateway install
```

## Trade-offs

**Benefits:**
- ✅ Complete context continuity
- ✅ Agent remembers across threads
- ✅ Persistent memory from workspace files
- ✅ No information loss during compaction

**Costs:**
- ~2-5K tokens per message (memory file content)
- Larger session transcripts (all threads combined)

**Worth it?** Absolutely. An agent that remembers is infinitely more useful than one that saves tokens.

## When It Works Best

**Perfect for:**
- Focused project channels
- Audit workflows
- Long-running conversations
- Multi-thread discussions

**May not be ideal for:**
- High-traffic channels with unrelated topics
- Multiple simultaneous conversations on different subjects

**Mitigation:** Use dedicated channels for focused work

## Troubleshooting

### Hook Not Loading

```bash
clawdbot logs --follow | grep -E "(Registered hook|memory-context)"
```

**Should see:**
```
Registered hook: memory-context -> message:before
```

**If missing:**
1. Verify `HOOK.md` exists in `~/.clawdbot/hooks/memory-context/`
2. Check `clawdbot.json` has hook enabled
3. Restart gateway

### Memory Not Injecting

**Check:**
1. Memory files exist in workspace
2. Workspace directory configured correctly
3. Hook enabled in config

### Thread Context Not Sharing

**Check:**
1. `session-key.js` modification applied
2. Gateway restarted after change
3. Backup wasn't accidentally restored

## Files Included

```
clawdbot-memory-continuity/
├── README.md                          # This file
├── hooks/
│   └── memory-context/
│       ├── index.js                   # Hook implementation (~130 lines)
│       ├── HOOK.md                    # Hook metadata
│       └── package.json               # Package info
├── patches/
│   ├── session-key.patch              # Patch file
│   └── apply-patch.sh                 # Auto-apply script
└── config/
    └── clawdbot.json.example          # Configuration example
```

## Learn More

Read the full article: [Lessons from Building an AI Agent That Actually Remembers](../CLAWDBOT_LESSONS_ARTICLE.md)

## License

MIT

## Contributing

Found a bug? Have an improvement? Open an issue or PR!

---

**Status:** Tested and working with Clawdbot 2026.1.24-3

**Last updated:** January 31, 2026
