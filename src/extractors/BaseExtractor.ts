export interface ExtractedMessage {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
}

export interface ExtractedConversation {
  platform: string;
  title: string;
  url: string;
  extractedAt: string;
  messages: ExtractedMessage[];
}

export abstract class BaseExtractor {
  abstract platformName: string;
  
  abstract detect(): boolean;
  abstract extractMessages(): ExtractedMessage[];
  
  extractTitle(): string {
    const titleEl = document.querySelector('title');
    const title = titleEl ? titleEl.textContent || '' : document.title;
    return title.split('-')[0].trim() || 'Untitled Conversation';
  }
  
  cleanText(el: Element): string {
    const clone = el.cloneNode(true) as Element;
    // Remove common UI noise
    clone.querySelectorAll('button, svg, [aria-label], .copy-button, [data-radix-tooltip-trigger]')
      .forEach(n => n.remove());
    return (clone.textContent || '').trim().replace(/\s+/g, ' ');
  }

  extract(): ExtractedConversation {
    console.log(`[LinkChat] Platform detected:`, this.platformName);
    const messages = this.extractMessages();
    
    if (messages.length === 0) {
      console.error(`[LinkChat] Extraction failed: 0 messages found on ${this.platformName}`);
    } else {
      console.log(`[LinkChat] Messages extracted:`, messages.length);
      console.log(`[LinkChat] Extraction success`);
    }

    return {
      platform: this.platformName,
      title: this.extractTitle(),
      url: window.location.href,
      extractedAt: new Date().toISOString(),
      messages
    };
  }
}
