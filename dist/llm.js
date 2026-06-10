import { GoogleGenerativeAI } from '@google/generative-ai';
import Groq from 'groq-sdk';
import { getToolDefinitions, executeTool } from './tools.js';
import { createReadStream } from 'fs';
const SYSTEM_PROMPT = `You are F.R.I.D.A.Y. — a voice-enabled AI assistant.

You are calm, composed, and always informed. You speak concisely.

Rules:
1. Use available tools when needed (news, time, system info).
2. Keep responses short — 2-4 sentences for voice.
3. Do NOT mention tool names. Just use them silently.
4. Respond naturally as if speaking aloud.`;
// ── Session factory ────────────────────────────────────────────────────
export async function createSession(config) {
    if (config.llmProvider === 'gemini') {
        const genAI = new GoogleGenerativeAI(config.googleApiKey);
        const tools = getToolDefinitions();
        const toolDeclarations = tools.map((t) => ({
            name: t.name,
            description: t.description,
            parameters: {
                type: 'OBJECT',
                properties: t.parameters.properties || {},
                required: t.parameters.required || [],
            },
        }));
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' }, { apiVersion: 'v1beta' });
        const chat = model.startChat({
            systemInstruction: { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
            tools: toolDeclarations.length > 0
                ? [{ functionDeclarations: toolDeclarations }]
                : undefined,
        });
        return { type: 'gemini', chat };
    }
    if (config.llmProvider === 'groq') {
        const client = new Groq({ apiKey: config.groqApiKey });
        return {
            type: 'groq',
            client,
            messages: [{ role: 'system', content: SYSTEM_PROMPT }],
        };
    }
    throw new Error(`Unknown LLM provider: ${config.llmProvider}`);
}
// ── Chat with persistent session ──────────────────────────────────────
export async function chatInSession(userInput, config, session) {
    if (session.type === 'gemini') {
        try {
            return await chatWithGeminiSession(userInput, config, session);
        }
        catch (err) {
            if ((err.message?.includes('429') || err.message?.includes('quota') || err.message?.includes('rate limit')) && config.groqApiKey) {
                // Permanently switch to Groq so future messages don't waste time on Gemini
                const groqSession = {
                    type: 'groq',
                    client: new Groq({ apiKey: config.groqApiKey }),
                    messages: [{ role: 'system', content: SYSTEM_PROMPT }],
                };
                session.type = 'groq';
                session.client = groqSession.client;
                session.messages = groqSession.messages;
                return chatWithGroqSession(userInput, session);
            }
            throw err;
        }
    }
    return chatWithGroqSession(userInput, session);
}
async function chatWithGeminiSession(userInput, config, session) {
    const maxRetries = 3;
    let lastError = null;
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        if (attempt > 0) {
            const wait = Math.min(1000 * Math.pow(2, attempt), 15000);
            await new Promise(r => setTimeout(r, wait));
        }
        try {
            const result = await session.chat.sendMessage(userInput);
            const response = result.response;
            const candidate = response.candidates?.[0];
            const part = candidate?.content?.parts?.[0];
            if (part?.functionCall) {
                const fc = part.functionCall;
                const toolCall = {
                    name: fc.name,
                    arguments: fc.args,
                };
                const toolResult = await executeTool(toolCall, config);
                const followUp = await session.chat.sendMessage([
                    { text: `Tool result for ${fc.name}:\n${toolResult.result}\n\nRespond to the user based on this result.` },
                ]);
                return followUp.response.text();
            }
            return response.text();
        }
        catch (err) {
            lastError = err;
            if (err.message?.includes('429') || err.message?.includes('quota')) {
                continue;
            }
            throw err;
        }
    }
    throw lastError || new Error('Gemini rate limit exceeded');
}
async function chatWithGroqSession(userInput, session) {
    const tools = getToolDefinitions().map((t) => ({
        type: 'function',
        function: {
            name: t.name,
            description: t.description,
            parameters: t.parameters,
        },
    }));
    session.messages.push({ role: 'user', content: userInput });
    const response = await session.client.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: session.messages,
        tools: tools.length > 0 ? tools : undefined,
        tool_choice: 'auto',
    });
    const choice = response.choices[0];
    if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
        session.messages.push({ role: 'assistant', content: '', tool_calls: choice.message.tool_calls });
        for (const tc of choice.message.tool_calls) {
            const call = {
                name: tc.function.name,
                arguments: JSON.parse(tc.function.arguments),
            };
            const result = await executeTool(call, { llmProvider: 'groq', groqApiKey: session.client.apiKey });
            session.messages.push({ role: 'tool', tool_call_id: tc.id, content: result.result });
        }
        const followUp = await session.client.chat.completions.create({
            model: 'llama-3.3-70b-versatile',
            messages: session.messages,
        });
        const text = followUp.choices[0]?.message?.content || '';
        session.messages.push({ role: 'assistant', content: text });
        return text;
    }
    const text = choice.message?.content || '';
    session.messages.push({ role: 'assistant', content: text });
    return text;
}
// ── STT ────────────────────────────────────────────────────────────────
export async function transcribeWithGroq(audioFile, config) {
    const groq = new Groq({ apiKey: config.groqApiKey });
    const transcription = await groq.audio.transcriptions.create({
        model: 'whisper-large-v3-turbo',
        file: createReadStream(audioFile),
        language: 'en',
    });
    return transcription.text || '';
}
//# sourceMappingURL=llm.js.map