export interface User {
  id: string;
  username: string;
  avatar: string;
  isOnline: boolean;
}

export enum MessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  FILE = 'FILE',
}

export interface Message {
  id: string;
  senderId: string;
  content: string;
  type: MessageType;
  timestamp: number;
  fileName?: string;
}

export interface Conversation {
  id: string;
  type: 'dm' | 'group' | 'ai';
  participants: string[]; // User IDs
  name?: string; // For groups
  messages: Message[];
  unreadCount: number;
  lastMessageTimestamp: number;
}

export const AI_BOT_ID = 'gemini-ai-bot';
export const AI_BOT_USER: User = {
  id: AI_BOT_ID,
  username: 'Gemini AI',
  avatar: 'https://picsum.photos/id/237/200/200', // Dog as AI
  isOnline: true,
};
