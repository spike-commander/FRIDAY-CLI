import os from 'os';
import { Config } from './config.js';

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResult {
  name: string;
  result: string;
}

const SEED_FEEDS = [
  'https://feeds.bbci.co.uk/news/world/rss.xml',
  'https://www.cnbc.com/id/100727362/device/rss/rss.html',
  'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
  'https://www.aljazeera.com/xml/rss/all.xml',
];

const FINANCE_FEEDS = [
  'https://www.cnbc.com/id/10000664/device/rss/rss.html',
  'https://feeds.bloomberg.com/markets/news.rss',
  'https://www.reutersagency.com/feed/?taxonomy=best-sectors&post_type=best',
  'https://feeds.marketwatch.com/marketwatch/topstories/',
  'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml',
];

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: 'get_current_time',
    description: 'Return the current date and time in ISO 8601 format',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'get_system_info',
    description: 'Return information about the host system (OS, architecture, hostname)',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'get_world_news',
    description: 'Fetch latest global headlines from major news outlets (BBC, NYT, CNBC, Al Jazeera)',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'get_finance_news',
    description: 'Fetch latest finance and market headlines from CNBC, Bloomberg, Reuters, MarketWatch, NYT',
    parameters: { type: 'object', properties: {} },
  },
  {
    name: 'search_web',
    description: 'Search the web for a query and return a summary of results',
    parameters: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Search query' } },
      required: ['query'],
    },
  },
];

export function getToolDefinitions(): ToolDefinition[] {
  return TOOL_DEFINITIONS;
}

export async function executeTool(
  call: ToolCall,
  _config: Config,
): Promise<ToolResult> {
  const { name, arguments: args } = call;

  switch (name) {
    case 'get_current_time':
      return { name, result: new Date().toISOString() };

    case 'get_system_info':
      return {
        name,
        result: JSON.stringify(
          {
            os: process.platform,
            arch: process.arch,
            nodeVersion: process.version,
            hostname: os.hostname(),
          },
          null,
          2,
        ),
      };

    case 'get_world_news':
      return { name, result: await fetchRssFeeds(SEED_FEEDS, 'GLOBAL NEWS BRIEFING') };

    case 'get_finance_news':
      return { name, result: await fetchRssFeeds(FINANCE_FEEDS, 'FINANCE BRIEFING') };

    case 'search_web':
      return { name, result: `[stub] Search results for: ${(args as any).query}` };

    default:
      return { name, result: `Unknown tool: ${name}` };
  }
}

async function fetchRssFeeds(feeds: string[], title: string): Promise<string> {
  const articles: string[] = [];

  for (const url of feeds) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Friday-CLI/1.0' },
        signal: AbortSignal.timeout(5000),
      });
      const xml = await res.text();
      const titles = extractTitlesFromRss(xml);
      const source = url.split('.')[1]?.toUpperCase() || 'SOURCE';
      for (const t of titles.slice(0, 5)) {
        articles.push(`[${source}] ${t}`);
      }
    } catch {
      // skip failed feed
    }
  }

  if (articles.length === 0) {
    return 'No news feeds available at the moment.';
  }

  return `### ${title}\n\n${articles.slice(0, 15).join('\n')}`;
}

function extractTitlesFromRss(xml: string): string[] {
  const titles: string[] = [];
  const regex = /<title[^>]*>([^<]+)<\/title>/gi;
  let match: RegExpExecArray | null;
  let first = true;
  while ((match = regex.exec(xml)) !== null) {
    if (first) { first = false; continue; } // skip feed title
    titles.push(match[1].trim());
  }
  return titles;
}
