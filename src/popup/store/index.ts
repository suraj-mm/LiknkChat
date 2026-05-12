import { create } from 'zustand';
import type { Chat } from '../../types/chat';

interface ChatStore {
  chats: Chat[];
  loading: boolean;
  loadChats: () => Promise<void>;
  deleteChat: (id: string) => Promise<void>;
}

export const useChatStore = create<ChatStore>((set, get) => ({
  chats: [],
  loading: false,

  loadChats: async () => {
    set({ loading: true });
    chrome.runtime.sendMessage({ type: 'GET_CHATS' }, (res) => {
      if (res?.success) {
        set({ chats: res.chats, loading: false });
      } else {
        console.warn('[LinkChat] Failed to load chats:', res?.error);
        set({ loading: false });
      }
    });
  },

  deleteChat: async (id: string) => {
    chrome.runtime.sendMessage({ type: 'DELETE_CHAT', data: id }, (res) => {
      if (res?.success) {
        set({ chats: get().chats.filter(c => c.id !== id) });
      }
    });
  },
}));
