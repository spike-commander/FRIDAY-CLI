import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
export function loadConfig() {
    return {
        llmProvider: process.env.LLM_PROVIDER || 'gemini',
        sttProvider: process.env.STT_PROVIDER || 'groq',
        ttsProvider: process.env.TTS_PROVIDER || 'edge-tts',
        googleApiKey: process.env.GOOGLE_API_KEY || '',
        groqApiKey: process.env.GROQ_API_KEY || '',
        mcpServerUrl: process.env.MCP_SERVER_URL || 'http://127.0.0.1:8000',
    };
}
//# sourceMappingURL=config.js.map