export type AppView = 'home' | 'chatbot' | 'userinfo' | 'login' | 'signup';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: number;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  emailVerified: boolean;
  providerId: string;
}
