/**
 * Ferramentas MCP para integração com Chatwoot
 * @module chatwoot-tools
 */

import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// Types
import type {
	ChatwootConfig,
	ChatwootErrorResponse,
	ConversationStatus,
	MessageType,
} from "./types";

// Errors
import {
	ChatwootConfigError,
	ChatwootErrorFactory,
	ChatwootError,
} from "./errors";

// Utils
import {
	createLogger,
	withRetry,
	formatTextResponse,
	formatSuccessMessage,
	formatErrorMessage,
	normalizeBaseUrl,
	isValidUrl,
	sanitizeString,
	chatwootCache,
	configCache,
} from "./utils";

// Constants
import {
	API_ENDPOINTS,
	DEFAULT_TIMEOUT,
	ERROR_MESSAGES,
	SUCCESS_MESSAGES,
	CONVERSATION_STATUSES,
	MESSAGE_TYPES,
} from "./constants";

/**
 * Classe principal que gerencia as ferramentas do Chatwoot
 */
export class ChatwootTools {
	private server: McpServer;
	private configs: Map<string, ChatwootConfig>;
	private logger = createLogger("ChatwootTools");

	constructor(server: McpServer) {
		this.server = server;
		this.configs = new Map();
		this.logger.info("Inicializando ChatwootTools");
		this.registerTools();
	}

	/**
	 * Obtém a configuração de um cliente
	 * @throws {ChatwootConfigError} Se o cliente não estiver configurado
	 */
	private getConfig(clientId: string): ChatwootConfig {
		const config = this.configs.get(clientId);
		if (!config) {
			throw new ChatwootConfigError(ERROR_MESSAGES.NOT_CONFIGURED);
		}
		return config;
	}

	/**
	 * Realiza requisição HTTP para a API do Chatwoot com retry e error handling
	 */
	private async makeRequest<T = unknown>(
		clientId: string,
		path: string,
		options: RequestInit = {},
	): Promise<T> {
		const config = this.getConfig(clientId);
		const url = `${config.baseUrl}${path}`;

		this.logger.debug("Fazendo requisição", {
			clientId,
			path,
			method: options.method || "GET",
		});

		// Usa retry automático
		return withRetry(
			async () => {
				const controller = new AbortController();
				const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);

				try {
					const response = await fetch(url, {
						...options,
						headers: {
							api_access_token: config.apiToken,
							"Content-Type": "application/json",
							...options.headers,
						},
						signal: controller.signal,
					});

					clearTimeout(timeoutId);

					// Trata erros HTTP
					if (!response.ok) {
						let errorResponse: ChatwootErrorResponse | undefined;

						try {
							errorResponse = await response.json();
						} catch {
							// Resposta não é JSON
						}

						throw ChatwootErrorFactory.fromResponse(
							response.status,
							response.statusText,
							errorResponse,
						);
					}

					const data = await response.json();

					this.logger.debug("Requisição bem-sucedida", {
						clientId,
						path,
						status: response.status,
					});

					return data as T;
				} catch (error) {
					clearTimeout(timeoutId);

					// Se já é um ChatwootError, propaga
					if (error instanceof ChatwootError) {
						this.logger.error("Erro na requisição", error, {
							clientId,
							path,
							statusCode: error.statusCode,
						});
						throw error;
					}

					// Converte outros erros
					const chatwootError = ChatwootErrorFactory.fromFetchError(
						error as Error,
					);

					this.logger.error("Erro na requisição", chatwootError, {
						clientId,
						path,
					});

					throw chatwootError;
				}
			},
			{
				maxAttempts: 3,
				initialDelay: 1000,
				onRetry: (error, attempt, delay) => {
					this.logger.warn(`Tentativa ${attempt} falhou, retry em ${delay}ms`, {
						error: error.message,
						clientId,
						path,
					});
				},
			},
		);
	}

	/**
	 * Registra todas as ferramentas MCP
	 */
	private registerTools() {
		this.registerSetupTool();
		this.registerListInboxesTool();
		this.registerListConversationsTool();
		this.registerSendMessageTool();
		this.registerUpdateConversationTool();

		this.logger.info("Ferramentas registradas com sucesso", {
			count: 5,
		});
	}

	/**
	 * Ferramenta: chatwoot_setup
	 * Configura as credenciais do Chatwoot para um cliente
	 */
	private registerSetupTool() {
		this.server.tool(
			"chatwoot_setup",
			{
				baseUrl: z
					.string()
					.url("baseUrl deve ser uma URL válida")
					.describe("URL base da instalação Chatwoot (ex: https://app.chatwoot.com)"),
				apiToken: z
					.string()
					.min(1, "apiToken não pode ser vazio")
					.describe("Token de API do Chatwoot"),
				accountId: z
					.string()
					.min(1, "accountId não pode ser vazio")
					.describe("ID da conta no Chatwoot"),
			},
			async ({ baseUrl, apiToken, accountId }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Configurando cliente", { clientId });

					// Valida URL
					if (!isValidUrl(baseUrl)) {
						throw new ChatwootConfigError(ERROR_MESSAGES.INVALID_URL);
					}

					// Normaliza baseUrl (remove trailing slash)
					const normalizedBaseUrl = normalizeBaseUrl(baseUrl);

					// Sanitiza accountId
					const sanitizedAccountId = sanitizeString(accountId);

					// Salva configuração
					this.configs.set(clientId, {
						baseUrl: normalizedBaseUrl,
						apiToken,
						accountId: sanitizedAccountId,
					});

					// Armazena no cache de configuração
					configCache.set(`config:${clientId}`, {
						baseUrl: normalizedBaseUrl,
						accountId: sanitizedAccountId,
					});

					this.logger.info("Cliente configurado com sucesso", {
						clientId,
						baseUrl: normalizedBaseUrl,
						accountId: sanitizedAccountId,
					});

					return {
						content: [formatSuccessMessage(SUCCESS_MESSAGES.SETUP_COMPLETE)],
					};
				} catch (error) {
					this.logger.error("Erro ao configurar cliente", error as Error, {
						clientId,
					});

					return {
						content: [
							formatErrorMessage(
								error instanceof Error ? error : new Error(String(error)),
							),
						],
						isError: true,
					};
				}
			},
		);
	}

	/**
	 * Ferramenta: chatwoot_list_inboxes
	 * Lista todas as caixas de entrada da conta
	 */
	private registerListInboxesTool() {
		this.server.tool(
			"chatwoot_list_inboxes",
			{},
			async (_, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando inboxes", { clientId });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `inboxes:${clientId}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Inboxes obtidos do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const inboxes = await this.makeRequest(
						clientId,
						API_ENDPOINTS.INBOXES(config.accountId),
					);

					// Armazena no cache por 5 minutos
					chatwootCache.set(cacheKey, inboxes, 5 * 60 * 1000);

					this.logger.info("Inboxes listados com sucesso", {
						clientId,
						count: Array.isArray(inboxes) ? inboxes.length : "unknown",
					});

					return {
						content: [formatTextResponse(inboxes)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar inboxes", error as Error, {
						clientId,
					});

					return {
						content: [
							formatErrorMessage(
								error instanceof Error ? error : new Error(String(error)),
							),
						],
						isError: true,
					};
				}
			},
		);
	}

	/**
	 * Ferramenta: chatwoot_list_conversations
	 * Lista conversas com filtros opcionais
	 */
	private registerListConversationsTool() {
		this.server.tool(
			"chatwoot_list_conversations",
			{
				inbox_id: z
					.number()
					.int()
					.positive()
					.optional()
					.describe("ID do inbox para filtrar"),
				status: z
					.enum(CONVERSATION_STATUSES as [ConversationStatus, ...ConversationStatus[]])
					.optional()
					.describe("Status da conversa: open, resolved, pending, snoozed"),
			},
			async ({ inbox_id, status }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando conversas", {
						clientId,
						inbox_id,
						status,
					});

					const config = this.getConfig(clientId);

					// Constrói URL com parâmetros
					let path = API_ENDPOINTS.CONVERSATIONS(config.accountId);
					const params = new URLSearchParams();

					if (inbox_id) {
						params.append("inbox_id", inbox_id.toString());
					}

					if (status) {
						params.append("status", status);
					}

					if (params.toString()) {
						path += `?${params.toString()}`;
					}

					const conversations = await this.makeRequest(clientId, path);

					this.logger.info("Conversas listadas com sucesso", {
						clientId,
						count: Array.isArray(conversations)
							? conversations.length
							: "unknown",
					});

					return {
						content: [formatTextResponse(conversations)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar conversas", error as Error, {
						clientId,
					});

					return {
						content: [
							formatErrorMessage(
								error instanceof Error ? error : new Error(String(error)),
							),
						],
						isError: true,
					};
				}
			},
		);
	}

	/**
	 * Ferramenta: chatwoot_send_message
	 * Envia uma mensagem em uma conversa
	 */
	private registerSendMessageTool() {
		this.server.tool(
			"chatwoot_send_message",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
				message: z
					.string()
					.min(1, "Mensagem não pode ser vazia")
					.describe("Conteúdo da mensagem"),
				message_type: z
					.enum(MESSAGE_TYPES as [MessageType, ...MessageType[]])
					.default("outgoing")
					.describe("Tipo da mensagem: incoming (cliente) ou outgoing (agente)"),
			},
			async ({ conversation_id, message, message_type }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Enviando mensagem", {
						clientId,
						conversation_id,
						message_type,
						messageLength: message.length,
					});

					const config = this.getConfig(clientId);

					// Sanitiza mensagem
					const sanitizedMessage = sanitizeString(message);

					const response = await this.makeRequest(
						clientId,
						API_ENDPOINTS.MESSAGES(config.accountId, conversation_id),
						{
							method: "POST",
							body: JSON.stringify({
								content: sanitizedMessage,
								message_type,
							}),
						},
					);

					// Invalida cache de mensagens da conversa
					chatwootCache.delete(`messages:${clientId}:${conversation_id}`);

					this.logger.info("Mensagem enviada com sucesso", {
						clientId,
						conversation_id,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.MESSAGE_SENT, response),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao enviar mensagem", error as Error, {
						clientId,
						conversation_id,
					});

					return {
						content: [
							formatErrorMessage(
								error instanceof Error ? error : new Error(String(error)),
							),
						],
						isError: true,
					};
				}
			},
		);
	}

	/**
	 * Ferramenta: chatwoot_update_conversation
	 * Atualiza o status de uma conversa
	 */
	private registerUpdateConversationTool() {
		this.server.tool(
			"chatwoot_update_conversation",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
				status: z
					.enum(["open", "resolved", "pending"] as const)
					.describe("Novo status da conversa"),
			},
			async ({ conversation_id, status }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atualizando conversa", {
						clientId,
						conversation_id,
						status,
					});

					const config = this.getConfig(clientId);

					const response = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONVERSATION(config.accountId, conversation_id),
						{
							method: "PATCH",
							body: JSON.stringify({ status }),
						},
					);

					// Invalida cache da conversa
					chatwootCache.delete(`conversation:${clientId}:${conversation_id}`);

					this.logger.info("Conversa atualizada com sucesso", {
						clientId,
						conversation_id,
						status,
					});

					return {
						content: [
							formatSuccessMessage(
								SUCCESS_MESSAGES.CONVERSATION_UPDATED,
								response,
							),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atualizar conversa", error as Error, {
						clientId,
						conversation_id,
					});

					return {
						content: [
							formatErrorMessage(
								error instanceof Error ? error : new Error(String(error)),
							),
						],
						isError: true,
					};
				}
			},
		);
	}

	/**
	 * Limpa cache e configurações de um cliente
	 */
	public clearClientData(clientId: string): void {
		this.configs.delete(clientId);
		configCache.delete(`config:${clientId}`);

		// Limpa caches relacionados ao cliente
		const prefix = `${clientId}:`;
		// Note: Este é um exemplo simples. Em produção, você pode querer
		// implementar um método clear por prefixo no Cache
		this.logger.info("Dados do cliente limpos", { clientId });
	}

	/**
	 * Obtém estatísticas do cache
	 */
	public getCacheStats() {
		return {
			chatwoot: chatwootCache.getStats(),
			config: configCache.getStats(),
		};
	}
}
