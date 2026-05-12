import Dexie from 'dexie';
import type { Table } from 'dexie';
import type { Chat } from '../../types/chat';
import type { Fact, Goal, Task } from '../../types/continuity';

export class LinkChatDB extends Dexie {
  chats!: Table<Chat, string>;
  facts!: Table<Fact, string>;
  goals!: Table<Goal, string>;
  tasks!: Table<Task, string>;

  constructor() {
    super('LinkChatDB');
    this.version(1).stores({
      chats: 'id, platform, updatedAt',
      facts: 'id, chatId',
      goals: 'id, chatId, status',
      tasks: 'id, chatId, status'
    });
  }
}

export const db = new LinkChatDB();
