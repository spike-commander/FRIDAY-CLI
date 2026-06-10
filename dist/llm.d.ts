import Groq from 'groq-sdk';
import { Config } from './config.js';
export interface GeminiSession {
    type: 'gemini';
    chat: any;
}
export interface GroqSession {
    type: 'groq';
    client: Groq;
    messages: any[];
}
export type Session = GeminiSession | GroqSession;
export declare function createSession(config: Config): Promise<Session>;
export declare function chatInSession(userInput: string, config: Config, session: Session): Promise<string>;
export declare function transcribeWithGroq(audioFile: string, config: Config): Promise<string>;
//# sourceMappingURL=llm.d.ts.map