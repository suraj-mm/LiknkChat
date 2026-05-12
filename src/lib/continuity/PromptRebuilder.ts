import type { Chat } from '../../types/chat';

export class PromptRebuilder {
  static rebuild(chat: Chat): string {
    return `Reconstructed from ${chat.platform}...`;
  }
}
