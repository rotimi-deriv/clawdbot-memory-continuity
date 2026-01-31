---
name: memory-context
description: "Automatically load memory files before processing inbound messages"
homepage: https://github.com/rotimiakinyele/clawdbot-memory-context
metadata:
  {
    "clawdbot":
      {
        "emoji": "🧠",
        "events": ["message:before"],
        "requires": { "config": ["workspace.dir"] },
        "install": [{ "id": "custom", "kind": "custom", "label": "Custom Hook" }],
      },
  }
---

# Memory Context Hook

Automatically loads memory files before the LLM processes inbound messages, ensuring full context continuity across sessions.

## What It Does

Before every message is processed by the LLM:

1. **Loads workspace context files:**
   - `AGENTS.md` - Agent instructions and conventions
   - `MANDATORY_FIRST.md` - Critical first-action instructions
   - `MEMORY.md` - Long-term curated memory (main session only)

2. **Loads recent memory:**
   - `memory/YYYY-MM-DD.md` (today)
   - `memory/YYYY-MM-DD.md` (yesterday)

3. **Injects into message context** - Memory content is prepended to the message body BEFORE the LLM sees it

4. **Caches for performance** - Memory content cached for 1 minute to avoid excessive file I/O

## Why This Matters

**Without this hook:**
- Agent "forgets" context between messages
- Memory files are just advice, not enforced
- Inconsistent behavior across sessions

**With this hook:**
- Deterministic state reconstruction
- Memory always loaded before LLM runs
- Consistent context across all channels (Slack, Discord, etc.)

## Architecture

```
Message → derive session key → **RECONSTRUCT STATE** → LLM processes → respond
                                        ↓
                                Load memory files
                                Inject into context
                                (happens automatically)
```

## Configuration

Enable in `clawdbot.json`:

```json
{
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

## Performance

- **Caching:** 1-minute TTL reduces file I/O
- **Selective loading:** Only loads files that exist
- **Async:** Non-blocking file reads
- **Token overhead:** ~2-5K tokens per message (depending on memory file sizes)

## Disabling

To disable this hook:

```bash
clawdbot hooks disable memory-context
```

Or in config:

```json
{
  "hooks": {
    "internal": {
      "entries": {
        "memory-context": { "enabled": false }
      }
    }
  }
}
```

## Requirements

- **Workspace directory** must be configured
- **Memory files** should exist (gracefully handles missing files)
- **Core patch** required: `message:before` hook trigger in `get-reply.js`

## Troubleshooting

**Hook not loading?**
- Check `clawdbot.json` has `memory-context` enabled
- Verify `HOOK.md` exists in hook directory
- Check gateway logs: `clawdbot logs --follow`

**Memory not injecting?**
- Verify memory files exist in workspace
- Check console logs for `[memory-context]` messages
- Ensure workspace directory is correctly configured

## Technical Details

**Trigger:** `message:before` event  
**Handler:** `index.js` (default export)  
**Cache TTL:** 60 seconds  
**Files loaded:** AGENTS.md, MANDATORY_FIRST.md, MEMORY.md, memory/YYYY-MM-DD.md (today + yesterday)
