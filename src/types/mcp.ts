/**
 * Tipos e interfaces para MCP (Model Context Protocol)
 * @module types/mcp
 */

/**
 * Contexto de execução da ferramenta MCP
 */
export interface ToolContext {
	clientId: string;
}

/**
 * Conteúdo da resposta MCP (texto)
 */
export interface TextContent {
	type: "text";
	text: string;
}

/**
 * Conteúdo da resposta MCP (imagem)
 */
export interface ImageContent {
	type: "image";
	data: string;
	mimeType: string;
}

/**
 * Conteúdo da resposta MCP (recurso)
 */
export interface ResourceContent {
	type: "resource";
	resource: {
		uri: string;
		mimeType?: string;
		text?: string;
	};
}

/**
 * União de todos os tipos de conteúdo
 */
export type Content = TextContent | ImageContent | ResourceContent;

/**
 * Resposta padrão de uma ferramenta MCP
 */
export interface ToolResponse {
	content: Content[];
	isError?: boolean;
}

/**
 * Metadata de uma ferramenta MCP
 */
export interface ToolMetadata {
	name: string;
	description: string;
	inputSchema: Record<string, unknown>;
}
