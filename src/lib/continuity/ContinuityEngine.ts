import type { Chat } from '../../types/chat';

export interface ContextSummary {
  goals: string[];
  facts: string[];
  decisions: string[];
  tasks: string[];
  progress: string;
  rawSummary: string;
}

export class ContinuityEngine {
  // ── Summarize ────────────────────────────────────────────────────────────
  static summarize(chat: Chat): ContextSummary {
    const msgs = chat.messages;
    if (!msgs.length) return { goals: [], facts: [], decisions: [], tasks: [], progress: '', rawSummary: '' };

    const userMsgs = msgs.filter(m => m.role === 'user').map(m => m.content);
    const assistantMsgs = msgs.filter(m => m.role === 'assistant').map(m => m.content);

    // Extract goals: sentences containing goal-keywords from user messages
    const goals = ContinuityEngine.extractPatterns(userMsgs, [
      /(?:i want|i need|i'm trying|goal is|objective|build|create|make|implement|fix|solve)\s+(.+)/gi,
    ]);

    // Extract decisions: sentences from assistant messages containing decision-keywords
    const decisions = ContinuityEngine.extractPatterns(assistantMsgs, [
      /(?:we(?:'ll)? use|decided|approach is|best option|should use|recommended|chosen)\s+(.+)/gi,
    ]);

    // Extract tasks: action items
    const tasks = ContinuityEngine.extractPatterns([...userMsgs, ...assistantMsgs], [
      /(?:next step|todo|need to|should|must|have to|action item)[:–\-]?\s*(.+)/gi,
    ]);

    // Extract key facts: technical terms, tools, names
    const facts = ContinuityEngine.extractPatterns(assistantMsgs, [
      /(?:using|with|via|built with|stack includes|technology|framework|library|tool)[:–]?\s*(.+)/gi,
    ]);

    const firstUserMsg = userMsgs[0]?.substring(0, 200) || '';
    const lastAssistantMsg = assistantMsgs[assistantMsgs.length - 1]?.substring(0, 300) || '';
    const progress = `Conversation has ${msgs.length} messages across ${chat.platform}. Latest assistant response: "${lastAssistantMsg.substring(0, 150)}..."`;

    const rawSummary = [
      `Platform: ${chat.platform.toUpperCase()}`,
      `Title: ${chat.title}`,
      `Messages: ${msgs.length} (${userMsgs.length} user, ${assistantMsgs.length} assistant)`,
      `Started with: "${firstUserMsg.substring(0, 150)}..."`,
      goals.length ? `Goals: ${goals.slice(0, 3).join('; ')}` : '',
      decisions.length ? `Key decisions: ${decisions.slice(0, 2).join('; ')}` : '',
      tasks.length ? `Pending tasks: ${tasks.slice(0, 3).join('; ')}` : '',
    ].filter(Boolean).join('\n');

    return {
      goals: goals.slice(0, 5),
      facts: facts.slice(0, 5),
      decisions: decisions.slice(0, 5),
      tasks: tasks.slice(0, 5),
      progress,
      rawSummary,
    };
  }

  // ── Generate Continuity Prompt ────────────────────────────────────────────
  static generateContinuityPrompt(chat: Chat): string {
    const summary = ContinuityEngine.summarize(chat);
    const lastMessages = chat.messages.slice(-6);

    let prompt = `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    prompt += `🔗 LINKCHAT — CONVERSATION CONTINUITY\n`;
    prompt += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
    prompt += `I am continuing a previous conversation from ${chat.platform.toUpperCase()}.\n`;
    prompt += `Please treat this as a continuation of that session. No need to re-introduce yourself.\n\n`;

    prompt += `## CONTEXT SUMMARY\n`;
    prompt += summary.rawSummary + '\n\n';

    if (summary.goals.length) {
      prompt += `## GOALS\n`;
      summary.goals.forEach(g => { prompt += `• ${g}\n`; });
      prompt += '\n';
    }

    if (summary.decisions.length) {
      prompt += `## KEY DECISIONS MADE\n`;
      summary.decisions.forEach(d => { prompt += `• ${d}\n`; });
      prompt += '\n';
    }

    if (summary.tasks.length) {
      prompt += `## PENDING TASKS\n`;
      summary.tasks.forEach(t => { prompt += `• ${t}\n`; });
      prompt += '\n';
    }

    prompt += `## LAST EXCHANGE\n`;
    lastMessages.forEach(m => {
      const role = m.role === 'user' ? '👤 USER' : '🤖 ASSISTANT';
      prompt += `${role}:\n${m.content.substring(0, 400)}${m.content.length > 400 ? '...' : ''}\n\n`;
    });

    prompt += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`;
    prompt += `Please continue from where we left off.\n`;
    prompt += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`;

    return prompt;
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  private static extractPatterns(texts: string[], patterns: RegExp[]): string[] {
    const results = new Set<string>();
    for (const text of texts) {
      for (const pattern of patterns) {
        pattern.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = pattern.exec(text)) !== null) {
          const extracted = (match[1] || match[0]).trim().replace(/\n/g, ' ').substring(0, 120);
          if (extracted.length > 10) results.add(extracted);
          if (results.size >= 10) break;
        }
      }
    }
    return Array.from(results);
  }
}
