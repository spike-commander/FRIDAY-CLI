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
export declare const TOOL_DEFINITIONS: ToolDefinition[];
export declare function getToolDefinitions(): ToolDefinition[];
export declare function executeTool(call: ToolCall, _config: Config): Promise<ToolResult>;
//# sourceMappingURL=tools.d.ts.map