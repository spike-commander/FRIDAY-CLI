import { Config } from './config.js';
export interface VoiceInputResult {
    transcript: string;
    error?: string;
}
export interface VoiceOutputResult {
    success: boolean;
    error?: string;
}
export declare function transcribeAudio(audioBuffer: Buffer, config: Config): Promise<VoiceInputResult>;
export declare function speakText(text: string, _config: Config): Promise<VoiceOutputResult>;
export declare function recordMic(durationMs?: number): Promise<Buffer>;
//# sourceMappingURL=voice.d.ts.map