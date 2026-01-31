/**
 * Memory Context Hook
 * 
 * Automatically loads memory files before processing inbound messages.
 * This ensures the agent has full context from AGENTS.md, MANDATORY_FIRST.md,
 * and recent daily memory files.
 * 
 * Triggered on: message:before
 */

import { promises as fs } from 'node:fs';
import { join } from 'node:path';

// Cache memory content to avoid excessive file I/O
const memoryCache = new Map();
const CACHE_TTL = 60000; // 1 minute

/**
 * Load memory context from workspace files
 */
async function loadMemoryContext(workspaceDir) {
    if (!workspaceDir) return null;
    
    const memoryParts = [];
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    
    // Try to read AGENTS.md
    try {
        const agentsPath = join(workspaceDir, 'AGENTS.md');
        const agentsContent = await fs.readFile(agentsPath, 'utf-8');
        memoryParts.push(`[AGENTS.md]\n${agentsContent.trim()}`);
    } catch {
        // File doesn't exist or can't be read
    }
    
    // Try to read MANDATORY_FIRST.md
    try {
        const mandatoryPath = join(workspaceDir, 'MANDATORY_FIRST.md');
        const mandatoryContent = await fs.readFile(mandatoryPath, 'utf-8');
        memoryParts.push(`[MANDATORY_FIRST.md]\n${mandatoryContent.trim()}`);
    } catch {
        // File doesn't exist
    }
    
    // Try to read today's memory file
    try {
        const todayPath = join(workspaceDir, 'memory', `${today}.md`);
        const todayContent = await fs.readFile(todayPath, 'utf-8');
        memoryParts.push(`[memory/${today}.md]\n${todayContent.trim()}`);
    } catch {
        // File doesn't exist
    }
    
    // Try to read yesterday's memory file
    try {
        const yesterdayPath = join(workspaceDir, 'memory', `${yesterday}.md`);
        const yesterdayContent = await fs.readFile(yesterdayPath, 'utf-8');
        memoryParts.push(`[memory/${yesterday}.md]\n${yesterdayContent.trim()}`);
    } catch {
        // File doesn't exist
    }
    
    // Try to read MEMORY.md (for main session)
    try {
        const memoryMdPath = join(workspaceDir, 'MEMORY.md');
        const memoryMdContent = await fs.readFile(memoryMdPath, 'utf-8');
        memoryParts.push(`[MEMORY.md]\n${memoryMdContent.trim()}`);
    } catch {
        // File doesn't exist
    }
    
    if (memoryParts.length === 0) return null;
    
    return `\n\n━━━ MEMORY CONTEXT (Auto-loaded) ━━━\n\n${memoryParts.join('\n\n━━━\n\n')}\n\n━━━ END MEMORY CONTEXT ━━━\n\n`;
}

/**
 * Load memory context with caching
 */
async function loadMemoryContextCached(workspaceDir) {
    if (!workspaceDir) return null;
    
    const cacheKey = workspaceDir;
    const cached = memoryCache.get(cacheKey);
    
    // Return cached content if still fresh
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
        return cached.content;
    }
    
    // Load fresh content
    const content = await loadMemoryContext(workspaceDir);
    
    // Cache it
    memoryCache.set(cacheKey, {
        content,
        timestamp: Date.now()
    });
    
    return content;
}

/**
 * Hook handler - triggered on message:before
 */
export default async function memoryContextHook(event) {
    // Only handle message:before events
    if (event.type !== 'message' || event.action !== 'before') {
        return;
    }
    
    const context = event.context || {};
    const { workspaceDir, ctx } = context;
    
    if (!workspaceDir || !ctx) {
        return;
    }
    
    try {
        // Load memory context with caching
        const memoryContext = await loadMemoryContextCached(workspaceDir);
        
        if (memoryContext) {
            // Inject memory context into the message body
            // This happens BEFORE the LLM sees the message
            const originalBody = ctx.Body || '';
            ctx.Body = `${memoryContext}${originalBody}`;
            
            console.log('[memory-context] Injected memory context into message body');
        }
    } catch (err) {
        console.error('[memory-context] Failed to load memory:', err instanceof Error ? err.message : String(err));
    }
}

// Export events this hook listens to
export const events = ['message:before'];
