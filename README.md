# FRIDAY CLI

A voice + text AI assistant for the command line, powered by Google Gemini and Groq.

## Features

- **Multi-provider LLM** — Google Gemini (free) or Groq (free tier)
- **Voice input** — Record 5 seconds of speech, transcribed via Groq STT
- **Voice output** — TTS via edge-tts or Windows SAPI
- **Local data awareness** — Place files in `data/` and FRIDAY answers based on their content
- **App launcher** — Open Chrome, Notepad, Calculator, and more
- **Screenshot capture** — Save screenshots directly from the CLI

## Prerequisites

- Node.js v18+
- npm

## Installation

```bash
npm install
```

## Configuration

Copy the environment template and fill in your API keys:

```bash
cp .env.example .env
```

Get free API keys at:
- [Google AI Studio](https://aistudio.google.com) — Gemini API key (no billing)
- [Groq Console](https://console.groq.com/keys) — Groq API key (free tier)

At least one of `GOOGLE_API_KEY` or `GROQ_API_KEY` is required.

| Variable | Description | Default |
|---|---|---|
| `LLM_PROVIDER` | LLM backend (`gemini` or `groq`) | `gemini` |
| `STT_PROVIDER` | Speech-to-text (`groq` or `google`) | `groq` |
| `TTS_PROVIDER` | Text-to-speech (`edge-tts` or SAPI fallback) | `edge-tts` |
| `GOOGLE_API_KEY` | Gemini API key | — |
| `GROQ_API_KEY` | Groq API key | — |
| `MCP_SERVER_URL` | Python backend URL | `http://127.0.0.1:8000` |

## Usage

### Development (hot-reload, no build step)

```bash
npm run dev
```

### Production

```bash
npm run build
npm start
```

### CLI Commands

| Command | Description |
|---|---|
| `/help` | Show available commands |
| `/clear` | Clear the screen |
| `/exit` | Quit the CLI |
| `/chrome` | Open Google Chrome |
| `/screenshot` | Take a screenshot |
| `/open <app>` | Open an app (e.g. `/open notepad`) |
| `/voice` | Record voice (5s) and transcribe |


## Tech Stack

- **Runtime:** Node.js, TypeScript
- **LLM:** `@google/generative-ai`, `groq-sdk`
- **CLI:** `chalk`, `ora`
- **Config:** `dotenv`
