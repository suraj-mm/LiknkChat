export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface Chat {
  id: string;
  title: string;
  platform: 'chatgpt' | 'claude' | 'gemini';
  url: string;
  messages: Message[];
  updatedAt: number;
}
