import chalk from 'chalk';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { createSession, chatInSession } from './llm.js';
import { speakText, recordMic, transcribeAudio } from './voice.js';
const BOSS = chalk.cyan.bold('You:');
const FRIDAY = chalk.magenta.bold('FRIDAY:');
const SYSTEM = chalk.gray('[system]');
const PROMPT = chalk.cyan('🎤 > ');
const DIVIDER = chalk.dim('─'.repeat(50));
let processing = false;
let lineBuffer = '';
function timestamp() {
    return chalk.dim(new Date().toLocaleTimeString());
}
function printHeader(config) {
    const W = 48;
    const bar = '─'.repeat(W);
    const empty = ' '.repeat(W);
    const l = (s) => s.padEnd(W);
    console.log(chalk.cyan(`┌${bar}┐
│${empty}│
│${l('    ███████╗██████╗ ██╗██████╗  █████╗ ██╗   ██╗')}│
│${l('    ██╔════╝██╔══██╗██║██╔══██╗██╔══██╗╚██╗ ██╔╝')}│
│${l('    █████╗  ██████╔╝██║██║  ██║███████║ ╚████╔╝')}│
│${l('    ██╔══╝  ██╔══██╗██║██║  ██║██╔══██║  ╚██╔╝')}│
│${l('    ██║     ██║  ██║██║██████╔╝██║  ██║   ██║')}│
│${l('    ╚═╝     ╚═╝  ╚═╝╚═╝╚═════╝ ╚═╝  ╚═╝   ╚═╝')}│
│${empty}│
├${bar}┤
│${l('  LLM      ' + config.llmProvider.toUpperCase())}│
│${l('  TTS      Windows SAPI')}│
│${l('  Status   ● Active')}│
└${bar}┘
  `));
}
function writeLine(text) {
    process.stdout.write(text + '\n');
}
function writePrompt() {
    process.stdout.write(PROMPT);
}
const execAsync = promisify(exec);
async function runCommand(cmdLine) {
    const { stdout, stderr } = await execAsync(cmdLine);
    return stderr ? `${stdout}\n${stderr}`.trim() : stdout.trim();
}
async function takeScreenshot() {
    const outPath = path.resolve(`screenshot_${Date.now()}.png`);
    const psPath = path.resolve(`_screenshot_temp.ps1`);
    const psScript = [
        'Add-Type -AssemblyName System.Windows.Forms',
        '$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds',
        `$bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height`,
        '$g = [System.Drawing.Graphics]::FromImage($bmp)',
        '$g.CopyFromScreen($b.X, $b.Y, 0, 0, $b.Size)',
        `$bmp.Save('${outPath.replace(/'/g, "''")}')`,
        '$g.Dispose(); $bmp.Dispose()',
    ].join('; ');
    await fs.promises.writeFile(psPath, psScript, 'utf8');
    try {
        await runCommand(`powershell -NoProfile -ExecutionPolicy Bypass -File "${psPath}"`);
    }
    finally {
        await fs.promises.unlink(psPath).catch(() => { });
    }
    return outPath;
}
function showHelp() {
    writeLine(DIVIDER);
    writeLine(chalk.yellow.bold('  Available Commands'));
    writeLine(DIVIDER);
    writeLine(`  ${chalk.yellow('/exit')}      ${chalk.dim('—')}  Shut down FRIDAY`);
    writeLine(`  ${chalk.yellow('/help')}      ${chalk.dim('—')}  Show this help`);
    writeLine(`  ${chalk.yellow('/clear')}     ${chalk.dim('—')}  Clear the screen`);
    writeLine(`  ${chalk.yellow('/chrome')}    ${chalk.dim('—')}  Open Google Chrome`);
    writeLine(`  ${chalk.yellow('/screenshot')}${chalk.dim('—')}  Take a screenshot`);
    writeLine(`  ${chalk.yellow('/open')}      ${chalk.dim('—')}  Open an app  (e.g. /open notepad)`);
    writeLine(`  ${chalk.yellow('/voice')}    ${chalk.dim('—')}  Record & transcribe voice input`);
    writeLine(DIVIDER);
}
export async function startCli(config) {
    printHeader(config);
    const session = await createSession(config);
    setInterval(() => { }, 2 ** 31 - 1);
    process.stdin.setEncoding('utf8');
    process.stdin.resume();
    process.stdin.on('data', async (chunk) => {
        lineBuffer += chunk;
        let nl;
        while ((nl = lineBuffer.indexOf('\n')) !== -1) {
            const line = lineBuffer.slice(0, nl).trimEnd();
            lineBuffer = lineBuffer.slice(nl + 1);
            if (processing)
                continue;
            const trimmed = line.trim();
            if (!trimmed) {
                writePrompt();
                continue;
            }
            const cmd = trimmed.toLowerCase();
            if (cmd === '/exit') {
                writeLine(DIVIDER);
                writeLine(FRIDAY + ' Shutting down. Standing by, boss.');
                process.exit(0);
            }
            if (cmd === '/help') {
                showHelp();
                writePrompt();
                continue;
            }
            if (cmd === '/clear') {
                process.stdout.write('\x1bc');
                printHeader(config);
                writePrompt();
                continue;
            }
            if (cmd === '/chrome') {
                writeLine(DIVIDER);
                writeLine(SYSTEM + ' Opening Chrome...');
                try {
                    await runCommand('start chrome');
                    writeLine(SYSTEM + ' Chrome launched.');
                }
                catch (err) {
                    writeLine(chalk.red('  ✖ [error]') + ' ' + err.message);
                }
                writeLine(DIVIDER);
                writePrompt();
                continue;
            }
            if (cmd === '/screenshot') {
                writeLine(DIVIDER);
                writeLine(SYSTEM + ' Taking screenshot...');
                try {
                    const filePath = await takeScreenshot();
                    writeLine(SYSTEM + ` Screenshot saved: ${chalk.underline(filePath)}`);
                }
                catch (err) {
                    writeLine(chalk.red('  ✖ [error]') + ' ' + err.message);
                }
                writeLine(DIVIDER);
                writePrompt();
                continue;
            }
            if (cmd.startsWith('/open ')) {
                const app = trimmed.slice('/open '.length).trim();
                if (!app) {
                    writeLine(chalk.yellow('  ⚠  Usage: /open <app-name>  (e.g. /open notepad)'));
                    writePrompt();
                    continue;
                }
                writeLine(DIVIDER);
                writeLine(SYSTEM + ` Opening "${app}"...`);
                try {
                    await runCommand(`start "" "${app}"`);
                    writeLine(SYSTEM + ` "${app}" launched.`);
                }
                catch (err) {
                    writeLine(chalk.red('  ✖ [error]') + ' ' + err.message);
                }
                writeLine(DIVIDER);
                writePrompt();
                continue;
            }
            if (cmd === '/voice') {
                writeLine(DIVIDER);
                writeLine(SYSTEM + ' Recording for 5 seconds...');
                writeLine(SYSTEM + ' Speak now.');
                try {
                    const audio = await recordMic(5000);
                    writeLine(SYSTEM + ' Transcribing...');
                    const result = await transcribeAudio(audio, config);
                    if (result.error || !result.transcript) {
                        writeLine(chalk.red('  ✖ [error]') + ' ' + (result.error || 'No speech detected'));
                        writeLine(DIVIDER);
                        writePrompt();
                        continue;
                    }
                    writeLine(SYSTEM + ` You said: "${result.transcript}"`);
                    writeLine(DIVIDER);
                    processing = true;
                    writeLine(`  ${timestamp()}  ${BOSS}  ${result.transcript}`);
                    writeLine(chalk.gray('  ⏳  FRIDAY is thinking...'));
                    try {
                        const response = await chatInSession(result.transcript, config, session);
                        if (response) {
                            writeLine(`  ${timestamp()}  ${FRIDAY}`);
                            writeLine(chalk.white('    ' + response));
                            const ttsResult = await speakText(response, config);
                            if (!ttsResult.success) {
                                writeLine(chalk.yellow('  [tts]') + ' ' + ttsResult.error);
                            }
                        }
                    }
                    catch (err) {
                        writeLine(chalk.red('  ✖ [error]') + ' ' + err.message);
                    }
                    finally {
                        processing = false;
                        writeLine(DIVIDER);
                        writePrompt();
                    }
                }
                catch (err) {
                    writeLine(chalk.red('  ✖ [error]') + ' ' + err.message);
                    writeLine(DIVIDER);
                    writePrompt();
                }
                continue;
            }
            processing = true;
            writeLine(DIVIDER);
            writeLine(`  ${timestamp()}  ${BOSS}  ${trimmed}`);
            writeLine(chalk.gray('  ⏳  FRIDAY is thinking...'));
            try {
                const response = await chatInSession(trimmed, config, session);
                if (response) {
                    writeLine(`  ${timestamp()}  ${FRIDAY}`);
                    writeLine(chalk.white('    ' + response));
                    const ttsResult = await speakText(response, config);
                    if (!ttsResult.success) {
                        writeLine(chalk.yellow('  [tts]') + ' ' + ttsResult.error);
                    }
                }
            }
            catch (err) {
                writeLine(chalk.red('  ✖ [error]') + ' ' + err.message);
            }
            finally {
                processing = false;
                writeLine(DIVIDER);
                writePrompt();
            }
        }
    });
    process.stdin.on('end', () => {
        process.exit(0);
    });
    process.stdin.on('error', () => {
        process.exit(1);
    });
    writePrompt();
}
//# sourceMappingURL=cli.js.map