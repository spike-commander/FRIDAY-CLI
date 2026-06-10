import { transcribeWithGroq } from './llm.js';
import { spawn } from 'child_process';
import { writeFileSync, unlinkSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
// ── STT ──────────────────────────────────────────────────────────────────
export async function transcribeAudio(audioBuffer, config) {
    const tmpFile = path.join(tmpdir(), `friday_stt_${Date.now()}.wav`);
    writeFileSync(tmpFile, audioBuffer);
    try {
        if (config.sttProvider === 'groq') {
            const text = await transcribeWithGroq(tmpFile, config);
            return { transcript: text };
        }
        return { transcript: '', error: `STT "${config.sttProvider}" not implemented` };
    }
    catch (err) {
        return { transcript: '', error: err.message };
    }
    finally {
        try {
            unlinkSync(tmpFile);
        }
        catch { }
    }
}
// ── TTS — Windows SAPI ─────────────────────────────────────────────────
export async function speakText(text, _config) {
    try {
        const escapedText = text.replace(/'/g, "''").replace(/\r?\n/g, ' ');
        const psScript = `Add-Type -AssemblyName System.Speech; ` +
            `$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer; ` +
            `$synth.Volume = 100; ` +
            `$synth.Rate = 0; ` +
            `try { $synth.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::Female) } catch {}; ` +
            `$synth.Speak('${escapedText}');`;
        const proc = spawn('powershell', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
            stdio: ['ignore', 'pipe', 'pipe'],
        });
        let stdout = '';
        let stderr = '';
        proc.stdout.on('data', (d) => { stdout += d.toString(); });
        proc.stderr.on('data', (d) => { stderr += d.toString(); });
        return new Promise((resolve) => {
            const timer = setTimeout(() => {
                proc.kill();
                resolve({ success: false, error: 'TTS timed out' });
            }, 60000);
            proc.on('close', (code) => {
                clearTimeout(timer);
                if (code === 0)
                    resolve({ success: true });
                else
                    resolve({ success: false, error: `TTS exited with code ${code}: ${stderr}` });
            });
            proc.on('error', (err) => {
                clearTimeout(timer);
                resolve({ success: false, error: err.message });
            });
        });
    }
    catch (err) {
        return { success: false, error: `TTS failed: ${err?.message || err}` };
    }
}
// ── Microphone recording (Windows via PowerShell + temp script) ─────────
export function recordMic(durationMs = 5000) {
    return new Promise(async (resolve, reject) => {
        const tmpFile = path.resolve(tmpdir(), `friday_rec_${Date.now()}.wav`);
        const psFile = path.resolve(tmpdir(), `friday_rec_${Date.now()}.ps1`);
        const psScript = [
            `$path = '${tmpFile.replace(/'/g, "''")}'`,
            '$sig = @\'',
            '[DllImport("winmm.dll", SetLastError=true)]',
            'public static extern int mciSendString(string command, StringBuilder buffer, int bufferSize, IntPtr hwndCallback);',
            '\'@',
            'Add-Type -TypeDefinition $sig -Name WinMM -Namespace Audio',
            '[Audio.WinMM]::mciSendString("open new Type waveaudio Alias rec", $null, 0, [IntPtr]::Zero) | Out-Null',
            '[Audio.WinMM]::mciSendString("record rec", $null, 0, [IntPtr]::Zero) | Out-Null',
            `Start-Sleep -Milliseconds ${durationMs}`,
            '[Audio.WinMM]::mciSendString("stop rec", $null, 0, [IntPtr]::Zero) | Out-Null',
            '[Audio.WinMM]::mciSendString("save rec " + $path, $null, 0, [IntPtr]::Zero) | Out-Null',
            '[Audio.WinMM]::mciSendString("close rec", $null, 0, [IntPtr]::Zero) | Out-Null',
            'if (Test-Path $path) { Write-Output "DONE" } else { Write-Error "Save failed"; exit 1 }',
        ].join('; ');
        try {
            writeFileSync(psFile, psScript, 'utf8');
        }
        catch (err) {
            reject(new Error(`Failed to write temp script: ${err.message}`));
            return;
        }
        const proc = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psFile]);
        let stderr = '';
        proc.stderr.on('data', (d) => { stderr += d.toString(); });
        proc.on('close', (code) => {
            try {
                unlinkSync(psFile);
            }
            catch { }
            if (code !== 0) {
                reject(new Error(`Recording failed (exit ${code}): ${stderr.trim() || 'unknown error'}`));
                return;
            }
            try {
                const buf = readFileSync(tmpFile);
                try {
                    unlinkSync(tmpFile);
                }
                catch { }
                if (buf.length < 100)
                    reject(new Error('Recording too short'));
                else
                    resolve(buf);
            }
            catch (err) {
                reject(new Error(`Recording file not found: ${err.message}`));
            }
        });
    });
}
//# sourceMappingURL=voice.js.map