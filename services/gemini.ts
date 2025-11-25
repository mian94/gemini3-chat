import { GoogleGenAI, Chat } from "@google/genai";
import { Message, MessageType, AI_BOT_ID } from "../types";

// Helper to interact with Google GenAI
export class GeminiService {
  private ai: GoogleGenAI;
  private chatSessions: Map<string, Chat>;

  constructor() {
    // Assumption: API Key is available in process.env.API_KEY
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
    this.chatSessions = new Map();
  }

  private getChatSession(conversationId: string): Chat {
    if (!this.chatSessions.has(conversationId)) {
      const chat = this.ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: "You are a cool, Gen-Z friendly AI assistant named 'DoodleBot'. You use slang occasionally, emojis, and keep answers concise and helpful. You are integrated into a hand-drawn style chat app.",
        },
      });
      this.chatSessions.set(conversationId, chat);
    }
    return this.chatSessions.get(conversationId)!;
  }

  async sendMessageStream(conversationId: string, userMessage: string, onChunk: (text: string) => void): Promise<string> {
    try {
      if (!process.env.API_KEY) {
        const errorMsg = "⚠️ API Key missing. Please set process.env.API_KEY.";
        onChunk(errorMsg);
        return errorMsg;
      }

      const chat = this.getChatSession(conversationId);
      const result = await chat.sendMessageStream({ message: userMessage });

      let fullText = '';
      for await (const chunk of result) {
        const text = chunk.text || '';
        fullText += text;
        onChunk(fullText);
      }
      return fullText;

    } catch (error) {
      console.error("Gemini Error:", error);
      const errText = "Sorry, my brain is buffering. Try again later!";
      onChunk(errText);
      return errText;
    }
  }
}

export const geminiService = new GeminiService();
