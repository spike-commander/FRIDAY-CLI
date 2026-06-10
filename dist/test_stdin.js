import { createInterface } from 'node:readline';
const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '> ',
});
let count = 0;
rl.on('line', (line) => {
    if (line.trim().toLowerCase() === '/exit') {
        rl.close();
        return;
    }
    count++;
    console.log(`[${count}] You typed: "${line}"`);
    rl.prompt();
});
rl.on('close', () => {
    console.log('readline closed');
});
console.log('Type anything. Press Ctrl+C or type /exit to quit.');
rl.prompt();
//# sourceMappingURL=test_stdin.js.map