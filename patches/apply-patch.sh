#!/bin/bash

# Apply session-key.js patch for Clawdbot memory continuity
# This script modifies the thread session isolation behavior

set -e

CLAWDBOT_PATH="/opt/homebrew/lib/node_modules/clawdbot/dist/routing/session-key.js"

echo "🔧 Applying Clawdbot memory continuity patch..."

# Check if file exists
if [ ! -f "$CLAWDBOT_PATH" ]; then
    echo "❌ Error: session-key.js not found at $CLAWDBOT_PATH"
    echo "   Make sure Clawdbot is installed: npm install -g clawdbot"
    exit 1
fi

# Backup original file
echo "📦 Creating backup..."
cp "$CLAWDBOT_PATH" "${CLAWDBOT_PATH}.backup"

# Apply the change (line 70: change useSuffix ?? true to useSuffix ?? false)
echo "✏️  Modifying session-key.js..."
sed -i.tmp 's/const useSuffix = params\.useSuffix ?? true;/const useSuffix = params.useSuffix ?? false;/' "$CLAWDBOT_PATH"
rm "${CLAWDBOT_PATH}.tmp"

# Add comments
sed -i.tmp '/const useSuffix = params\.useSuffix ?? false;/i\
    // Changed default to false: threads share channel session for continuity\
    // This enables "same user in same channel = ONE session" behavior
' "$CLAWDBOT_PATH"
rm "${CLAWDBOT_PATH}.tmp"

echo "✅ Patch applied successfully!"
echo ""
echo "📝 Next steps:"
echo "   1. Restart Clawdbot gateway: clawdbot gateway stop && clawdbot gateway install"
echo "   2. Verify in logs: clawdbot logs --follow | grep session"
echo ""
echo "💡 To restore original: cp ${CLAWDBOT_PATH}.backup $CLAWDBOT_PATH"
