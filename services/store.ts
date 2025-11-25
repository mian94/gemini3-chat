import { User, Conversation, Message, MessageType, AI_BOT_ID, AI_BOT_USER } from '../types';

// Keys
const USERS_KEY = 'doodlechat_users';
const CONVOS_KEY = 'doodlechat_conversations';
const CURRENT_USER_KEY = 'doodlechat_current_user_id';

class StoreService {
  private getUsers(): User[] {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [AI_BOT_USER];
  }

  private saveUsers(users: User[]) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  private getConversations(): Conversation[] {
    const data = localStorage.getItem(CONVOS_KEY);
    return data ? JSON.parse(data) : [];
  }

  private saveConversations(convos: Conversation[]) {
    localStorage.setItem(CONVOS_KEY, JSON.stringify(convos));
  }

  register(username: string): User {
    const users = this.getUsers();
    if (users.find(u => u.username === username)) {
      throw new Error('Username taken!');
    }
    const newUser: User = {
      id: crypto.randomUUID(),
      username,
      avatar: `https://picsum.photos/seed/${username}/200/200`,
      isOnline: true,
    };
    users.push(newUser);
    this.saveUsers(users);
    localStorage.setItem(CURRENT_USER_KEY, newUser.id);
    return newUser;
  }

  login(username: string): User {
    const users = this.getUsers();
    const user = users.find(u => u.username === username);
    if (!user) throw new Error('User not found');
    localStorage.setItem(CURRENT_USER_KEY, user.id);
    return user;
  }

  getCurrentUser(): User | null {
    const id = localStorage.getItem(CURRENT_USER_KEY);
    if (!id) return null;
    const users = this.getUsers();
    return users.find(u => u.id === id) || null;
  }

  logout() {
    localStorage.removeItem(CURRENT_USER_KEY);
  }

  // Get conversations for current user
  getUserConversations(userId: string): Conversation[] {
    const allConvos = this.getConversations();
    return allConvos.filter(c => c.participants.includes(userId)).sort((a, b) => b.lastMessageTimestamp - a.lastMessageTimestamp);
  }

  // Create or get DM
  getOrCreateDM(userId: string, targetId: string): Conversation {
    const convos = this.getConversations();
    let conv = convos.find(c => 
      c.type === 'dm' && 
      c.participants.includes(userId) && 
      c.participants.includes(targetId)
    );

    if (!conv) {
      conv = {
        id: crypto.randomUUID(),
        type: targetId === AI_BOT_ID ? 'ai' : 'dm',
        participants: [userId, targetId],
        messages: [],
        unreadCount: 0,
        lastMessageTimestamp: Date.now(),
      };
      convos.push(conv);
      this.saveConversations(convos);
    }
    return conv;
  }

  createGroup(creatorId: string, name: string, participantIds: string[]): Conversation {
    const convos = this.getConversations();
    const conv: Conversation = {
      id: crypto.randomUUID(),
      type: 'group',
      name,
      participants: [creatorId, ...participantIds],
      messages: [],
      unreadCount: 0,
      lastMessageTimestamp: Date.now(),
    };
    convos.push(conv);
    this.saveConversations(convos);
    return conv;
  }

  addMessage(conversationId: string, message: Message) {
    const convos = this.getConversations();
    const idx = convos.findIndex(c => c.id === conversationId);
    if (idx !== -1) {
      convos[idx].messages.push(message);
      convos[idx].lastMessageTimestamp = message.timestamp;
      this.saveConversations(convos);
    }
  }

  getAllUsers(): User[] {
    return this.getUsers().filter(u => u.id !== AI_BOT_ID);
  }
}

export const store = new StoreService();
