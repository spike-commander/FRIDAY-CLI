import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

export interface Config {
  llmProvider: 'gemini' | 'groq';
  sttProvider: 'groq' | 'google';
  ttsProvider: 'edge-tts' | 'google';
  googleApiKey: string;
  groqApiKey: string;
  mcpServerUrl: string;
}

export function loadConfig(): Config {
  return {
    llmProvider: (process.env.LLM_PROVIDER as Config['llmProvider']) || 'gemini',
    sttProvider: (process.env.STT_PROVIDER as Config['sttProvider']) || 'groq',
    ttsProvider: (process.env.TTS_PROVIDER as Config['ttsProvider']) || 'edge-tts',
    googleApiKey: process.env.GOOGLE_API_KEY || '',
    groqApiKey: process.env.GROQ_API_KEY || '',
    mcpServerUrl: process.env.MCP_SERVER_URL || 'http://127.0.0.1:8000',
  };
}
