export interface Fact {
  id: string;
  chatId: string;
  content: string;
  confidence: number;
  timestamp: number;
}

export interface Goal {
  id: string;
  chatId: string;
  description: string;
  status: 'active' | 'completed' | 'abandoned';
  timestamp: number;
}

export interface Task {
  id: string;
  chatId: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface ExtractedContext {
  facts: Fact[];
  goals: Goal[];
  tasks: Task[];
  summary: string;
}
