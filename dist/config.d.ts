export interface Config {
    llmProvider: 'gemini' | 'groq';
    sttProvider: 'groq' | 'google';
    ttsProvider: 'edge-tts' | 'google';
    googleApiKey: string;
    groqApiKey: string;
    mcpServerUrl: string;
}
export declare function loadConfig(): Config;
//# sourceMappingURL=config.d.ts.map