#!/usr/bin/env node
import { loadConfig } from './config.js';
import { startCli } from './cli.js';
import chalk from 'chalk';
async function main() {
    const config = loadConfig();
    if (!config.googleApiKey && !config.groqApiKey) {
        console.error(chalk.red('✖ No API keys found.'));
        console.error(chalk.gray('  Copy .env.example → .env and fill in your keys.'));
        process.exit(1);
    }
    await startCli(config);
}
main().catch((err) => {
    console.error(chalk.red('[fatal]'), err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map