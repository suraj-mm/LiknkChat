export interface ExtractedMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface ExtractedChat {
  platform: 'chatgpt' | 'claude' | 'gemini';
  url: string;
  title: string;
  messages: ExtractedMessage[];
}

export function generateChatId(url: string): string {
  // Use URL path segments as a stable ID
  const clean = url.replace(/[^a-zA-Z0-9]/g, '').slice(-24);
  return clean || btoa(url).replace(/[^a-zA-Z0-9]/g, '').slice(0, 24);
}

export function debounce<T extends (...args: any[]) => void>(fn: T, delay: number): T {
  let timer: ReturnType<typeof setTimeout>;
  return ((...args: any[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  }) as T;
}
