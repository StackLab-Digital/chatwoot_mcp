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
	ConversationPriority,
	MessageType,
} from "./types";

// Errors
import {
	ChatwootConfigError,
	ChatwootErrorFactory,
	ChatwootError,
	ChatwootValidationError,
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
	isValidEmail,
	isValidPhoneNumber,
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
	CONVERSATION_PRIORITIES,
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
		// Setup e configuração
		this.registerSetupTool();

		// Account & Profile
		this.registerGetAccountTool();
		this.registerGetProfileTool();
		this.registerUpdateProfileTool();
		this.registerSetAvailabilityTool();

		// Inboxes & Conversations
		this.registerListInboxesTool();
		this.registerListConversationsTool();

		// Messages
		this.registerSendMessageTool();
		this.registerUpdateConversationTool();

		// Advanced Conversation Management
		this.registerListMessagesTool();
		this.registerGetConversationTool();
		this.registerAssignConversationTool();
		this.registerAddConversationLabelsTool();
		this.registerRemoveConversationLabelsTool();
		this.registerSetConversationPriorityTool();
		this.registerSendPrivateNoteTool();
		this.registerToggleConversationStatusTool();

		// Agents & Teams
		this.registerListAgentsTool();
		this.registerListTeamsTool();

		// Labels
		this.registerListLabelsTool();
		this.registerCreateLabelTool();
		this.registerUpdateLabelTool();
		this.registerDeleteLabelTool();

		// Canned Responses
		this.registerListCannedResponsesTool();
		this.registerCreateCannedResponseTool();
		this.registerUpdateCannedResponseTool();
		this.registerDeleteCannedResponseTool();

		// Contacts
		this.registerListContactsTool();
		this.registerGetContactTool();
		this.registerCreateContactTool();
		this.registerUpdateContactTool();
		this.registerSearchContactsTool();
		this.registerDeleteContactTool();
		this.registerGetContactConversationsTool();

		// Team Management
		this.registerCreateTeamTool();
		this.registerUpdateTeamTool();
		this.registerDeleteTeamTool();
		this.registerListTeamMembersTool();
		this.registerAddTeamMemberTool();
		this.registerRemoveTeamMemberTool();

		// Agent Management
		this.registerCreateAgentTool();
		this.registerUpdateAgentTool();
		this.registerRemoveAgentTool();

		// Message Management
		this.registerDeleteMessageTool();

		// Reports & Analytics
		this.registerGetConversationMetricsTool();
		this.registerGetAgentMetricsTool();
		this.registerGetTeamMetricsTool();
		this.registerGetInboxMetricsTool();
		this.registerGetLabelMetricsTool();
		this.registerGetAccountSummaryTool();

		// Custom Attributes
		this.registerListCustomAttributesTool();
		this.registerGetCustomAttributeTool();
		this.registerCreateCustomAttributeTool();
		this.registerUpdateCustomAttributeTool();
		this.registerDeleteCustomAttributeTool();

		this.logger.info("Ferramentas registradas com sucesso", {
			count: 55,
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
	 * Ferramenta: chatwoot_get_account
	 * Obtém informações da conta Chatwoot
	 */
	private registerGetAccountTool() {
		this.server.tool(
			"chatwoot_get_account",
			{},
			async (_, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo informações da conta", { clientId });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `account:${clientId}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Account obtido do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const account = await this.makeRequest(
						clientId,
						API_ENDPOINTS.ACCOUNT(config.accountId),
					);

					// Armazena no cache por 30 minutos
					chatwootCache.set(cacheKey, account, 30 * 60 * 1000);

					this.logger.info("Account obtido com sucesso", { clientId });

					return {
						content: [formatTextResponse(account)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter account", error as Error, {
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
	 * Ferramenta: chatwoot_get_profile
	 * Obtém perfil do agente logado
	 */
	private registerGetProfileTool() {
		this.server.tool(
			"chatwoot_get_profile",
			{},
			async (_, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo perfil do agente", { clientId });

					// Tenta obter do cache primeiro
					const cacheKey = `profile:${clientId}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Profile obtido do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const profile = await this.makeRequest(
						clientId,
						API_ENDPOINTS.PROFILE,
					);

					// Armazena no cache por 10 minutos
					chatwootCache.set(cacheKey, profile, 10 * 60 * 1000);

					this.logger.info("Profile obtido com sucesso", { clientId });

					return {
						content: [formatTextResponse(profile)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter profile", error as Error, {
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
	 * Ferramenta: chatwoot_update_profile
	 * Atualiza perfil do agente logado
	 */
	private registerUpdateProfileTool() {
		this.server.tool(
			"chatwoot_update_profile",
			{
				name: z.string().optional().describe("Nome do agente"),
				display_name: z.string().optional().describe("Nome de exibição"),
				email: z.string().email().optional().describe("Email do agente"),
				avatar_url: z.string().url().optional().describe("URL do avatar"),
			},
			async (params, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atualizando profile", {
						clientId,
						fields: Object.keys(params),
					});

					// Validação de email se fornecido
					if (params.email && !isValidEmail(params.email)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_EMAIL);
					}

					// Validação de URL se fornecida
					if (params.avatar_url && !isValidUrl(params.avatar_url)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_URL);
					}

					const profile = await this.makeRequest(
						clientId,
						API_ENDPOINTS.PROFILE,
						{
							method: "PUT",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache do profile
					chatwootCache.delete(`profile:${clientId}`);

					this.logger.info("Profile atualizado com sucesso", { clientId });

					return {
						content: [
							formatSuccessMessage("Perfil atualizado com sucesso!", profile),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atualizar profile", error as Error, {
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
	 * Ferramenta: chatwoot_set_availability
	 * Define status de disponibilidade do agente
	 */
	private registerSetAvailabilityTool() {
		this.server.tool(
			"chatwoot_set_availability",
			{
				availability: z
					.enum(["online", "offline", "busy"] as const)
					.describe("Status de disponibilidade do agente"),
			},
			async ({ availability }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Definindo disponibilidade", {
						clientId,
						availability,
					});

					const response = await this.makeRequest(
						clientId,
						API_ENDPOINTS.PROFILE_AVAILABILITY,
						{
							method: "POST",
							body: JSON.stringify({ availability }),
						},
					);

					// Invalida cache do profile
					chatwootCache.delete(`profile:${clientId}`);

					this.logger.info("Disponibilidade atualizada com sucesso", {
						clientId,
						availability,
					});

					return {
						content: [
							formatSuccessMessage(
								`Status alterado para ${availability}`,
								response,
							),
						],
					};
				} catch (error) {
					this.logger.error(
						"Erro ao definir disponibilidade",
						error as Error,
						{ clientId },
					);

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
	 * Ferramenta: chatwoot_list_agents
	 * Lista todos os agentes da conta
	 */
	private registerListAgentsTool() {
		this.server.tool(
			"chatwoot_list_agents",
			{},
			async (_, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando agentes", { clientId });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `agents:${clientId}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Agents obtidos do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const agents = await this.makeRequest(
						clientId,
						API_ENDPOINTS.AGENTS(config.accountId),
					);

					// Armazena no cache por 10 minutos
					chatwootCache.set(cacheKey, agents, 10 * 60 * 1000);

					this.logger.info("Agentes listados com sucesso", {
						clientId,
						count: Array.isArray(agents) ? agents.length : "unknown",
					});

					return {
						content: [formatTextResponse(agents)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar agentes", error as Error, {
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
	 * Ferramenta: chatwoot_list_teams
	 * Lista todas as equipes da conta
	 */
	private registerListTeamsTool() {
		this.server.tool(
			"chatwoot_list_teams",
			{},
			async (_, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando equipes", { clientId });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `teams:${clientId}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Teams obtidos do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const teams = await this.makeRequest(
						clientId,
						API_ENDPOINTS.TEAMS(config.accountId),
					);

					// Armazena no cache por 10 minutos
					chatwootCache.set(cacheKey, teams, 10 * 60 * 1000);

					this.logger.info("Equipes listadas com sucesso", {
						clientId,
						count: Array.isArray(teams) ? teams.length : "unknown",
					});

					return {
						content: [formatTextResponse(teams)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar equipes", error as Error, {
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
	 * Ferramenta: chatwoot_list_labels
	 * Lista todas as etiquetas da conta
	 */
	private registerListLabelsTool() {
		this.server.tool(
			"chatwoot_list_labels",
			{},
			async (_, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando labels", { clientId });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `labels:${clientId}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Labels obtidos do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const labels = await this.makeRequest(
						clientId,
						API_ENDPOINTS.LABELS(config.accountId),
					);

					// Armazena no cache por 15 minutos
					chatwootCache.set(cacheKey, labels, 15 * 60 * 1000);

					this.logger.info("Labels listados com sucesso", {
						clientId,
						count: Array.isArray(labels) ? labels.length : "unknown",
					});

					return {
						content: [formatTextResponse(labels)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar labels", error as Error, {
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
	 * Ferramenta: chatwoot_create_label
	 * Cria uma nova etiqueta
	 */
	private registerCreateLabelTool() {
		this.server.tool(
			"chatwoot_create_label",
			{
				title: z.string().min(1, "Título não pode ser vazio").describe("Título da etiqueta"),
				description: z.string().optional().describe("Descrição da etiqueta"),
				color: z.string().regex(/^#[A-Fa-f0-9]{6}$/, "Cor deve ser um código hexadecimal válido (ex: #FF5733)").describe("Cor da etiqueta em hexadecimal"),
				show_on_sidebar: z.boolean().default(true).describe("Mostrar na barra lateral"),
			},
			async (params, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Criando label", {
						clientId,
						title: params.title,
					});

					const config = this.getConfig(clientId);

					const label = await this.makeRequest(
						clientId,
						API_ENDPOINTS.LABELS(config.accountId),
						{
							method: "POST",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de labels
					chatwootCache.delete(`labels:${clientId}`);

					this.logger.info("Label criado com sucesso", {
						clientId,
						title: params.title,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.CREATED("Label"), label),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao criar label", error as Error, {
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
	 * Ferramenta: chatwoot_list_canned_responses
	 * Lista todas as respostas prontas da conta
	 */
	private registerListCannedResponsesTool() {
		this.server.tool(
			"chatwoot_list_canned_responses",
			{},
			async (_, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando respostas prontas", { clientId });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `canned:${clientId}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Canned responses obtidos do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const cannedResponses = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CANNED_RESPONSES(config.accountId),
					);

					// Armazena no cache por 15 minutos
					chatwootCache.set(cacheKey, cannedResponses, 15 * 60 * 1000);

					this.logger.info("Respostas prontas listadas com sucesso", {
						clientId,
						count: Array.isArray(cannedResponses) ? cannedResponses.length : "unknown",
					});

					return {
						content: [formatTextResponse(cannedResponses)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar respostas prontas", error as Error, {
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
	 * Ferramenta: chatwoot_list_contacts
	 * Lista todos os contatos da conta
	 */
	private registerListContactsTool() {
		this.server.tool(
			"chatwoot_list_contacts",
			{
				page: z.number().int().positive().optional().describe("Número da página"),
				sort: z.enum(["name", "email", "phone_number", "last_activity_at"]).optional().describe("Campo para ordenação"),
			},
			async (params, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando contatos", { clientId, params });

					const config = this.getConfig(clientId);

					// Constrói URL com parâmetros
					let path = API_ENDPOINTS.CONTACTS(config.accountId);
					const queryParams = new URLSearchParams();

					if (params.page) {
						queryParams.append("page", params.page.toString());
					}

					if (params.sort) {
						queryParams.append("sort", params.sort);
					}

					if (queryParams.toString()) {
						path += `?${queryParams.toString()}`;
					}

					const contacts = await this.makeRequest(clientId, path);

					this.logger.info("Contatos listados com sucesso", {
						clientId,
						count: Array.isArray(contacts) ? contacts.length : "unknown",
					});

					return {
						content: [formatTextResponse(contacts)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar contatos", error as Error, {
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
	 * Ferramenta: chatwoot_get_contact
	 * Obtém detalhes de um contato específico
	 */
	private registerGetContactTool() {
		this.server.tool(
			"chatwoot_get_contact",
			{
				contact_id: z.number().int().positive("contact_id deve ser um número positivo").describe("ID do contato"),
			},
			async ({ contact_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo contato", { clientId, contact_id });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `contact:${clientId}:${contact_id}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Contact obtido do cache", { clientId, contact_id });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const contact = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONTACT(config.accountId, contact_id),
					);

					// Armazena no cache por 5 minutos
					chatwootCache.set(cacheKey, contact, 5 * 60 * 1000);

					this.logger.info("Contato obtido com sucesso", { clientId, contact_id });

					return {
						content: [formatTextResponse(contact)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter contato", error as Error, {
						clientId,
						contact_id,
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
	 * Ferramenta: chatwoot_create_contact
	 * Cria um novo contato
	 */
	private registerCreateContactTool() {
		this.server.tool(
			"chatwoot_create_contact",
			{
				name: z.string().optional().describe("Nome do contato"),
				email: z.string().email().optional().describe("Email do contato"),
				phone_number: z.string().optional().describe("Número de telefone"),
				identifier: z.string().optional().describe("Identificador único personalizado"),
				avatar_url: z.string().url().optional().describe("URL do avatar"),
				custom_attributes: z.record(z.unknown()).optional().describe("Atributos personalizados"),
			},
			async (params, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Criando contato", {
						clientId,
						email: params.email,
					});

					// Validações
					if (params.email && !isValidEmail(params.email)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_EMAIL);
					}

					if (params.avatar_url && !isValidUrl(params.avatar_url)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_URL);
					}

					if (params.phone_number && !isValidPhoneNumber(params.phone_number)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_PHONE);
					}

					// Sanitiza nome se fornecido
					if (params.name) {
						params.name = sanitizeString(params.name);
					}

					const config = this.getConfig(clientId);

					const contact = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONTACTS(config.accountId),
						{
							method: "POST",
							body: JSON.stringify(params),
						},
					);

					this.logger.info("Contato criado com sucesso", { clientId });

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.CREATED("Contato"), contact),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao criar contato", error as Error, {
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
	 * Ferramenta: chatwoot_update_contact
	 * Atualiza um contato existente
	 */
	private registerUpdateContactTool() {
		this.server.tool(
			"chatwoot_update_contact",
			{
				contact_id: z.number().int().positive("contact_id deve ser um número positivo").describe("ID do contato"),
				name: z.string().optional().describe("Nome do contato"),
				email: z.string().email().optional().describe("Email do contato"),
				phone_number: z.string().optional().describe("Número de telefone"),
				avatar_url: z.string().url().optional().describe("URL do avatar"),
				custom_attributes: z.record(z.unknown()).optional().describe("Atributos personalizados"),
			},
			async ({ contact_id, ...params }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atualizando contato", {
						clientId,
						contact_id,
						fields: Object.keys(params),
					});

					// Validações
					if (params.email && !isValidEmail(params.email)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_EMAIL);
					}

					if (params.avatar_url && !isValidUrl(params.avatar_url)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_URL);
					}

					if (params.phone_number && !isValidPhoneNumber(params.phone_number)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_PHONE);
					}

					// Sanitiza nome se fornecido
					if (params.name) {
						params.name = sanitizeString(params.name);
					}

					const config = this.getConfig(clientId);

					const contact = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONTACT(config.accountId, contact_id),
						{
							method: "PUT",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache do contato
					chatwootCache.delete(`contact:${clientId}:${contact_id}`);

					this.logger.info("Contato atualizado com sucesso", {
						clientId,
						contact_id,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.UPDATED("Contato"), contact),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atualizar contato", error as Error, {
						clientId,
						contact_id,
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
	 * Ferramenta: chatwoot_search_contacts
	 * Busca contatos por nome, email ou telefone
	 */
	private registerSearchContactsTool() {
		this.server.tool(
			"chatwoot_search_contacts",
			{
				query: z.string().min(1, "Query de busca não pode ser vazia").describe("Termo de busca (nome, email ou telefone)"),
			},
			async ({ query }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Buscando contatos", { clientId, query });

					const config = this.getConfig(clientId);

					// Busca da API
					const path = `${API_ENDPOINTS.CONTACT_SEARCH(config.accountId)}?q=${encodeURIComponent(query)}`;

					const contacts = await this.makeRequest(clientId, path);

					this.logger.info("Busca de contatos concluída", {
						clientId,
						query,
						count: Array.isArray(contacts) ? contacts.length : "unknown",
					});

					return {
						content: [formatTextResponse(contacts)],
					};
				} catch (error) {
					this.logger.error("Erro ao buscar contatos", error as Error, {
						clientId,
						query,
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
	 * Ferramenta: chatwoot_update_label
	 * Atualiza uma etiqueta existente
	 */
	private registerUpdateLabelTool() {
		this.server.tool(
			"chatwoot_update_label",
			{
				label_id: z.number().int().positive("label_id deve ser um número positivo").describe("ID da label"),
				title: z.string().optional().describe("Novo título da etiqueta"),
				description: z.string().optional().describe("Nova descrição da etiqueta"),
				color: z.string().regex(/^#[A-Fa-f0-9]{6}$/, "Cor deve ser um código hexadecimal válido (ex: #FF5733)").optional().describe("Nova cor em hexadecimal"),
				show_on_sidebar: z.boolean().optional().describe("Mostrar na barra lateral"),
			},
			async ({ label_id, ...params }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atualizando label", {
						clientId,
						label_id,
						fields: Object.keys(params),
					});

					const config = this.getConfig(clientId);

					const label = await this.makeRequest(
						clientId,
						API_ENDPOINTS.LABEL(config.accountId, label_id),
						{
							method: "PUT",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de labels
					chatwootCache.delete(`labels:${clientId}`);

					this.logger.info("Label atualizado com sucesso", {
						clientId,
						label_id,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.UPDATED("Label"), label),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atualizar label", error as Error, {
						clientId,
						label_id,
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
	 * Ferramenta: chatwoot_delete_label
	 * Deleta uma etiqueta
	 */
	private registerDeleteLabelTool() {
		this.server.tool(
			"chatwoot_delete_label",
			{
				label_id: z.number().int().positive("label_id deve ser um número positivo").describe("ID da label"),
			},
			async ({ label_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Deletando label", { clientId, label_id });

					const config = this.getConfig(clientId);

					await this.makeRequest(
						clientId,
						API_ENDPOINTS.LABEL(config.accountId, label_id),
						{
							method: "DELETE",
						},
					);

					// Invalida cache de labels
					chatwootCache.delete(`labels:${clientId}`);

					this.logger.info("Label deletado com sucesso", { clientId, label_id });

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.DELETED("Label")),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao deletar label", error as Error, {
						clientId,
						label_id,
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
	 * Ferramenta: chatwoot_create_team
	 * Cria uma nova equipe
	 */
	private registerCreateTeamTool() {
		this.server.tool(
			"chatwoot_create_team",
			{
				name: z.string().min(1, "Nome não pode ser vazio").describe("Nome da equipe"),
				description: z.string().optional().describe("Descrição da equipe"),
				allow_auto_assign: z.boolean().default(true).describe("Permitir atribuição automática"),
			},
			async (params, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Criando equipe", {
						clientId,
						name: params.name,
					});

					const config = this.getConfig(clientId);

					const team = await this.makeRequest(
						clientId,
						API_ENDPOINTS.TEAMS(config.accountId),
						{
							method: "POST",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de teams
					chatwootCache.delete(`teams:${clientId}`);

					this.logger.info("Equipe criada com sucesso", {
						clientId,
						name: params.name,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.CREATED("Equipe"), team),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao criar equipe", error as Error, {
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
	 * Ferramenta: chatwoot_update_team
	 * Atualiza uma equipe existente
	 */
	private registerUpdateTeamTool() {
		this.server.tool(
			"chatwoot_update_team",
			{
				team_id: z.number().int().positive("team_id deve ser um número positivo").describe("ID da equipe"),
				name: z.string().optional().describe("Novo nome da equipe"),
				description: z.string().optional().describe("Nova descrição da equipe"),
				allow_auto_assign: z.boolean().optional().describe("Permitir atribuição automática"),
			},
			async ({ team_id, ...params }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atualizando equipe", {
						clientId,
						team_id,
						fields: Object.keys(params),
					});

					const config = this.getConfig(clientId);

					const team = await this.makeRequest(
						clientId,
						API_ENDPOINTS.TEAM(config.accountId, team_id),
						{
							method: "PUT",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de teams
					chatwootCache.delete(`teams:${clientId}`);

					this.logger.info("Equipe atualizada com sucesso", {
						clientId,
						team_id,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.UPDATED("Equipe"), team),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atualizar equipe", error as Error, {
						clientId,
						team_id,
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
	 * Ferramenta: chatwoot_delete_team
	 * Deleta uma equipe
	 */
	private registerDeleteTeamTool() {
		this.server.tool(
			"chatwoot_delete_team",
			{
				team_id: z.number().int().positive("team_id deve ser um número positivo").describe("ID da equipe"),
			},
			async ({ team_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Deletando equipe", { clientId, team_id });

					const config = this.getConfig(clientId);

					await this.makeRequest(
						clientId,
						API_ENDPOINTS.TEAM(config.accountId, team_id),
						{
							method: "DELETE",
						},
					);

					// Invalida cache de teams
					chatwootCache.delete(`teams:${clientId}`);

					this.logger.info("Equipe deletada com sucesso", { clientId, team_id });

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.DELETED("Equipe")),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao deletar equipe", error as Error, {
						clientId,
						team_id,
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
	 * Ferramenta: chatwoot_list_team_members
	 * Lista todos os membros de uma equipe
	 */
	private registerListTeamMembersTool() {
		this.server.tool(
			"chatwoot_list_team_members",
			{
				team_id: z.number().int().positive("team_id deve ser um número positivo").describe("ID da equipe"),
			},
			async ({ team_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando membros da equipe", { clientId, team_id });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `team_members:${clientId}:${team_id}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Team members obtidos do cache", { clientId, team_id });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const members = await this.makeRequest(
						clientId,
						API_ENDPOINTS.TEAM_MEMBERS(config.accountId, team_id),
					);

					// Armazena no cache por 10 minutos
					chatwootCache.set(cacheKey, members, 10 * 60 * 1000);

					this.logger.info("Membros da equipe listados com sucesso", {
						clientId,
						team_id,
						count: Array.isArray(members) ? members.length : "unknown",
					});

					return {
						content: [formatTextResponse(members)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar membros da equipe", error as Error, {
						clientId,
						team_id,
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
	 * Ferramenta: chatwoot_add_team_member
	 * Adiciona um agente a uma equipe
	 */
	private registerAddTeamMemberTool() {
		this.server.tool(
			"chatwoot_add_team_member",
			{
				team_id: z.number().int().positive("team_id deve ser um número positivo").describe("ID da equipe"),
				user_ids: z.array(z.number().int().positive()).min(1, "Deve fornecer pelo menos um user_id").describe("Array de IDs de usuários"),
			},
			async ({ team_id, user_ids }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Adicionando membros à equipe", {
						clientId,
						team_id,
						user_ids,
					});

					const config = this.getConfig(clientId);

					const response = await this.makeRequest(
						clientId,
						API_ENDPOINTS.TEAM_MEMBERS(config.accountId, team_id),
						{
							method: "POST",
							body: JSON.stringify({ user_ids }),
						},
					);

					// Invalida cache de team members
					chatwootCache.delete(`team_members:${clientId}:${team_id}`);
					chatwootCache.delete(`teams:${clientId}`);

					this.logger.info("Membros adicionados com sucesso", {
						clientId,
						team_id,
						user_ids,
					});

					return {
						content: [
							formatSuccessMessage("Membros adicionados à equipe com sucesso!", response),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao adicionar membros", error as Error, {
						clientId,
						team_id,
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
	 * Ferramenta: chatwoot_remove_team_member
	 * Remove um agente de uma equipe
	 */
	private registerRemoveTeamMemberTool() {
		this.server.tool(
			"chatwoot_remove_team_member",
			{
				team_id: z.number().int().positive("team_id deve ser um número positivo").describe("ID da equipe"),
				user_ids: z.array(z.number().int().positive()).min(1, "Deve fornecer pelo menos um user_id").describe("Array de IDs de usuários"),
			},
			async ({ team_id, user_ids }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Removendo membros da equipe", {
						clientId,
						team_id,
						user_ids,
					});

					const config = this.getConfig(clientId);

					const response = await this.makeRequest(
						clientId,
						API_ENDPOINTS.TEAM_MEMBERS(config.accountId, team_id),
						{
							method: "DELETE",
							body: JSON.stringify({ user_ids }),
						},
					);

					// Invalida cache de team members
					chatwootCache.delete(`team_members:${clientId}:${team_id}`);
					chatwootCache.delete(`teams:${clientId}`);

					this.logger.info("Membros removidos com sucesso", {
						clientId,
						team_id,
						user_ids,
					});

					return {
						content: [
							formatSuccessMessage("Membros removidos da equipe com sucesso!", response),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao remover membros", error as Error, {
						clientId,
						team_id,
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
	 * Ferramenta: chatwoot_create_agent
	 * Cria um novo agente na conta
	 */
	private registerCreateAgentTool() {
		this.server.tool(
			"chatwoot_create_agent",
			{
				name: z.string().min(1, "Nome não pode ser vazio").describe("Nome do agente"),
				email: z.string().email("Email inválido").describe("Email do agente"),
				role: z.enum(["agent", "administrator"]).describe("Função do agente"),
			},
			async (params, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Criando agente", {
						clientId,
						email: params.email,
					});

					// Validação de email
					if (!isValidEmail(params.email)) {
						throw new ChatwootValidationError(ERROR_MESSAGES.INVALID_EMAIL);
					}

					const config = this.getConfig(clientId);

					const agent = await this.makeRequest(
						clientId,
						API_ENDPOINTS.AGENTS(config.accountId),
						{
							method: "POST",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de agents
					chatwootCache.delete(`agents:${clientId}`);

					this.logger.info("Agente criado com sucesso", {
						clientId,
						email: params.email,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.CREATED("Agente"), agent),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao criar agente", error as Error, {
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
	 * Ferramenta: chatwoot_update_agent
	 * Atualiza um agente existente
	 */
	private registerUpdateAgentTool() {
		this.server.tool(
			"chatwoot_update_agent",
			{
				agent_id: z.number().int().positive("agent_id deve ser um número positivo").describe("ID do agente"),
				name: z.string().optional().describe("Novo nome do agente"),
				role: z.enum(["agent", "administrator"]).optional().describe("Nova função do agente"),
				availability: z.enum(["online", "offline", "busy"]).optional().describe("Nova disponibilidade"),
			},
			async ({ agent_id, ...params }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atualizando agente", {
						clientId,
						agent_id,
						fields: Object.keys(params),
					});

					const config = this.getConfig(clientId);

					const agent = await this.makeRequest(
						clientId,
						API_ENDPOINTS.AGENT(config.accountId, agent_id),
						{
							method: "PUT",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de agents
					chatwootCache.delete(`agents:${clientId}`);

					this.logger.info("Agente atualizado com sucesso", {
						clientId,
						agent_id,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.UPDATED("Agente"), agent),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atualizar agente", error as Error, {
						clientId,
						agent_id,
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
	 * Ferramenta: chatwoot_remove_agent
	 * Remove um agente da conta
	 */
	private registerRemoveAgentTool() {
		this.server.tool(
			"chatwoot_remove_agent",
			{
				agent_id: z.number().int().positive("agent_id deve ser um número positivo").describe("ID do agente"),
			},
			async ({ agent_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Removendo agente", { clientId, agent_id });

					const config = this.getConfig(clientId);

					await this.makeRequest(
						clientId,
						API_ENDPOINTS.AGENT(config.accountId, agent_id),
						{
							method: "DELETE",
						},
					);

					// Invalida cache de agents
					chatwootCache.delete(`agents:${clientId}`);

					this.logger.info("Agente removido com sucesso", { clientId, agent_id });

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.DELETED("Agente")),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao remover agente", error as Error, {
						clientId,
						agent_id,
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
	 * Ferramenta: chatwoot_create_canned_response
	 * Cria uma nova resposta pronta
	 */
	private registerCreateCannedResponseTool() {
		this.server.tool(
			"chatwoot_create_canned_response",
			{
				short_code: z.string().min(1, "Short code não pode ser vazio").describe("Código curto para ativar a resposta"),
				content: z.string().min(1, "Conteúdo não pode ser vazio").describe("Conteúdo da resposta pronta"),
			},
			async (params, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Criando resposta pronta", {
						clientId,
						short_code: params.short_code,
					});

					const config = this.getConfig(clientId);

					const cannedResponse = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CANNED_RESPONSES(config.accountId),
						{
							method: "POST",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de canned responses
					chatwootCache.delete(`canned:${clientId}`);

					this.logger.info("Resposta pronta criada com sucesso", {
						clientId,
						short_code: params.short_code,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.CREATED("Resposta pronta"), cannedResponse),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao criar resposta pronta", error as Error, {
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
	 * Ferramenta: chatwoot_update_canned_response
	 * Atualiza uma resposta pronta existente
	 */
	private registerUpdateCannedResponseTool() {
		this.server.tool(
			"chatwoot_update_canned_response",
			{
				id: z.number().int().positive("id deve ser um número positivo").describe("ID da resposta pronta"),
				short_code: z.string().optional().describe("Novo código curto"),
				content: z.string().optional().describe("Novo conteúdo"),
			},
			async ({ id, ...params }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atualizando resposta pronta", {
						clientId,
						id,
						fields: Object.keys(params),
					});

					const config = this.getConfig(clientId);

					const cannedResponse = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CANNED_RESPONSE(config.accountId, id),
						{
							method: "PUT",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de canned responses
					chatwootCache.delete(`canned:${clientId}`);

					this.logger.info("Resposta pronta atualizada com sucesso", {
						clientId,
						id,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.UPDATED("Resposta pronta"), cannedResponse),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atualizar resposta pronta", error as Error, {
						clientId,
						id,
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
	 * Ferramenta: chatwoot_delete_canned_response
	 * Deleta uma resposta pronta
	 */
	private registerDeleteCannedResponseTool() {
		this.server.tool(
			"chatwoot_delete_canned_response",
			{
				id: z.number().int().positive("id deve ser um número positivo").describe("ID da resposta pronta"),
			},
			async ({ id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Deletando resposta pronta", { clientId, id });

					const config = this.getConfig(clientId);

					await this.makeRequest(
						clientId,
						API_ENDPOINTS.CANNED_RESPONSE(config.accountId, id),
						{
							method: "DELETE",
						},
					);

					// Invalida cache de canned responses
					chatwootCache.delete(`canned:${clientId}`);

					this.logger.info("Resposta pronta deletada com sucesso", { clientId, id });

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.DELETED("Resposta pronta")),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao deletar resposta pronta", error as Error, {
						clientId,
						id,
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
	 * Ferramenta: chatwoot_delete_contact
	 * Deleta um contato
	 */
	private registerDeleteContactTool() {
		this.server.tool(
			"chatwoot_delete_contact",
			{
				contact_id: z.number().int().positive("contact_id deve ser um número positivo").describe("ID do contato"),
			},
			async ({ contact_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Deletando contato", { clientId, contact_id });

					const config = this.getConfig(clientId);

					await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONTACT(config.accountId, contact_id),
						{
							method: "DELETE",
						},
					);

					// Invalida cache do contato
					chatwootCache.delete(`contact:${clientId}:${contact_id}`);

					this.logger.info("Contato deletado com sucesso", { clientId, contact_id });

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.DELETED("Contato")),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao deletar contato", error as Error, {
						clientId,
						contact_id,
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
	 * Ferramenta: chatwoot_get_contact_conversations
	 * Obtém o histórico de conversas de um contato
	 */
	private registerGetContactConversationsTool() {
		this.server.tool(
			"chatwoot_get_contact_conversations",
			{
				contact_id: z.number().int().positive("contact_id deve ser um número positivo").describe("ID do contato"),
			},
			async ({ contact_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo conversas do contato", { clientId, contact_id });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `contact_conversations:${clientId}:${contact_id}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Contact conversations obtidos do cache", { clientId, contact_id });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const conversations = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONTACT_CONVERSATIONS(config.accountId, contact_id),
					);

					// Armazena no cache por 3 minutos
					chatwootCache.set(cacheKey, conversations, 3 * 60 * 1000);

					this.logger.info("Conversas do contato obtidas com sucesso", {
						clientId,
						contact_id,
						count: Array.isArray(conversations) ? conversations.length : "unknown",
					});

					return {
						content: [formatTextResponse(conversations)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter conversas do contato", error as Error, {
						clientId,
						contact_id,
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
	 * Ferramenta: chatwoot_delete_message
	 * Deleta uma mensagem de uma conversa
	 */
	private registerDeleteMessageTool() {
		this.server.tool(
			"chatwoot_delete_message",
			{
				conversation_id: z.number().int().positive("conversation_id deve ser um número positivo").describe("ID da conversa"),
				message_id: z.number().int().positive("message_id deve ser um número positivo").describe("ID da mensagem"),
			},
			async ({ conversation_id, message_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Deletando mensagem", { clientId, conversation_id, message_id });

					const config = this.getConfig(clientId);

					await this.makeRequest(
						clientId,
						API_ENDPOINTS.MESSAGE(config.accountId, conversation_id, message_id),
						{
							method: "DELETE",
						},
					);

					// Invalida cache de mensagens
					chatwootCache.delete(`messages:${clientId}:${conversation_id}`);

					this.logger.info("Mensagem deletada com sucesso", { clientId, conversation_id, message_id });

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.DELETED("Mensagem")),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao deletar mensagem", error as Error, {
						clientId,
						conversation_id,
						message_id,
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
	 * Ferramenta: chatwoot_list_messages
	 * Lista todas as mensagens de uma conversa
	 */
	private registerListMessagesTool() {
		this.server.tool(
			"chatwoot_list_messages",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
			},
			async ({ conversation_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando mensagens", { clientId, conversation_id });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `messages:${clientId}:${conversation_id}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Messages obtidos do cache", { clientId, conversation_id });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const messages = await this.makeRequest(
						clientId,
						API_ENDPOINTS.MESSAGES(config.accountId, conversation_id),
					);

					// Armazena no cache por 2 minutos (mensagens mudam frequentemente)
					chatwootCache.set(cacheKey, messages, 2 * 60 * 1000);

					this.logger.info("Mensagens listadas com sucesso", {
						clientId,
						conversation_id,
						count: Array.isArray(messages) ? messages.length : "unknown",
					});

					return {
						content: [formatTextResponse(messages)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar mensagens", error as Error, {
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
	 * Ferramenta: chatwoot_get_conversation
	 * Obtém detalhes completos de uma conversa específica
	 */
	private registerGetConversationTool() {
		this.server.tool(
			"chatwoot_get_conversation",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
			},
			async ({ conversation_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo conversa", { clientId, conversation_id });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `conversation:${clientId}:${conversation_id}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Conversation obtido do cache", { clientId, conversation_id });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const conversation = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONVERSATION(config.accountId, conversation_id),
					);

					// Armazena no cache por 3 minutos
					chatwootCache.set(cacheKey, conversation, 3 * 60 * 1000);

					this.logger.info("Conversa obtida com sucesso", {
						clientId,
						conversation_id,
					});

					return {
						content: [formatTextResponse(conversation)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter conversa", error as Error, {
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
	 * Ferramenta: chatwoot_assign_conversation
	 * Atribui uma conversa a um agente ou equipe
	 */
	private registerAssignConversationTool() {
		this.server.tool(
			"chatwoot_assign_conversation",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
				assignee_id: z
					.number()
					.int()
					.positive("assignee_id deve ser um número positivo")
					.optional()
					.describe("ID do agente (opcional)"),
				team_id: z
					.number()
					.int()
					.positive("team_id deve ser um número positivo")
					.optional()
					.describe("ID da equipe (opcional)"),
			},
			async ({ conversation_id, assignee_id, team_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atribuindo conversa", {
						clientId,
						conversation_id,
						assignee_id,
						team_id,
					});

					const config = this.getConfig(clientId);

					const body: Record<string, unknown> = {};
					if (assignee_id !== undefined) {
						body.assignee_id = assignee_id;
					}
					if (team_id !== undefined) {
						body.team_id = team_id;
					}

					const response = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONVERSATION(config.accountId, conversation_id),
						{
							method: "PATCH",
							body: JSON.stringify(body),
						},
					);

					// Invalida cache da conversa
					chatwootCache.delete(`conversation:${clientId}:${conversation_id}`);

					this.logger.info("Conversa atribuída com sucesso", {
						clientId,
						conversation_id,
					});

					return {
						content: [
							formatSuccessMessage("Conversa atribuída com sucesso!", response),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atribuir conversa", error as Error, {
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
	 * Ferramenta: chatwoot_add_conversation_labels
	 * Adiciona etiquetas a uma conversa
	 */
	private registerAddConversationLabelsTool() {
		this.server.tool(
			"chatwoot_add_conversation_labels",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
				labels: z
					.array(z.string())
					.min(1, "Deve fornecer pelo menos uma label")
					.describe("Array de títulos de labels a adicionar"),
			},
			async ({ conversation_id, labels }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Adicionando labels à conversa", {
						clientId,
						conversation_id,
						labels,
					});

					const config = this.getConfig(clientId);

					const response = await this.makeRequest(
						clientId,
						`${API_ENDPOINTS.CONVERSATION(config.accountId, conversation_id)}/labels`,
						{
							method: "POST",
							body: JSON.stringify({ labels }),
						},
					);

					// Invalida cache da conversa
					chatwootCache.delete(`conversation:${clientId}:${conversation_id}`);

					this.logger.info("Labels adicionados com sucesso", {
						clientId,
						conversation_id,
						labels,
					});

					return {
						content: [
							formatSuccessMessage("Labels adicionados com sucesso!", response),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao adicionar labels", error as Error, {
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
	 * Ferramenta: chatwoot_remove_conversation_labels
	 * Remove etiquetas de uma conversa
	 */
	private registerRemoveConversationLabelsTool() {
		this.server.tool(
			"chatwoot_remove_conversation_labels",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
				labels: z
					.array(z.string())
					.min(1, "Deve fornecer pelo menos uma label")
					.describe("Array de títulos de labels a remover"),
			},
			async ({ conversation_id, labels }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Removendo labels da conversa", {
						clientId,
						conversation_id,
						labels,
					});

					const config = this.getConfig(clientId);

					const response = await this.makeRequest(
						clientId,
						`${API_ENDPOINTS.CONVERSATION(config.accountId, conversation_id)}/labels`,
						{
							method: "DELETE",
							body: JSON.stringify({ labels }),
						},
					);

					// Invalida cache da conversa
					chatwootCache.delete(`conversation:${clientId}:${conversation_id}`);

					this.logger.info("Labels removidos com sucesso", {
						clientId,
						conversation_id,
						labels,
					});

					return {
						content: [
							formatSuccessMessage("Labels removidos com sucesso!", response),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao remover labels", error as Error, {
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
	 * Ferramenta: chatwoot_set_conversation_priority
	 * Define a prioridade de uma conversa
	 */
	private registerSetConversationPriorityTool() {
		this.server.tool(
			"chatwoot_set_conversation_priority",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
				priority: z
					.enum(CONVERSATION_PRIORITIES as [ConversationPriority, ...ConversationPriority[]])
					.describe("Prioridade: urgent, high, medium, low, none"),
			},
			async ({ conversation_id, priority }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Definindo prioridade da conversa", {
						clientId,
						conversation_id,
						priority,
					});

					const config = this.getConfig(clientId);

					const response = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONVERSATION(config.accountId, conversation_id),
						{
							method: "PATCH",
							body: JSON.stringify({ priority }),
						},
					);

					// Invalida cache da conversa
					chatwootCache.delete(`conversation:${clientId}:${conversation_id}`);

					this.logger.info("Prioridade definida com sucesso", {
						clientId,
						conversation_id,
						priority,
					});

					return {
						content: [
							formatSuccessMessage(
								`Prioridade alterada para ${priority}`,
								response,
							),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao definir prioridade", error as Error, {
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
	 * Ferramenta: chatwoot_send_private_note
	 * Envia uma nota privada (visível apenas para agentes) em uma conversa
	 */
	private registerSendPrivateNoteTool() {
		this.server.tool(
			"chatwoot_send_private_note",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
				message: z
					.string()
					.min(1, "Mensagem não pode ser vazia")
					.describe("Conteúdo da nota privada"),
			},
			async ({ conversation_id, message }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Enviando nota privada", {
						clientId,
						conversation_id,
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
								message_type: "outgoing",
								private: true,
							}),
						},
					);

					// Invalida cache de mensagens da conversa
					chatwootCache.delete(`messages:${clientId}:${conversation_id}`);

					this.logger.info("Nota privada enviada com sucesso", {
						clientId,
						conversation_id,
					});

					return {
						content: [
							formatSuccessMessage("Nota privada enviada com sucesso!", response),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao enviar nota privada", error as Error, {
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
	 * Ferramenta: chatwoot_toggle_conversation_status
	 * Alterna o status de uma conversa entre open e resolved
	 */
	private registerToggleConversationStatusTool() {
		this.server.tool(
			"chatwoot_toggle_conversation_status",
			{
				conversation_id: z
					.number()
					.int()
					.positive("conversation_id deve ser um número positivo")
					.describe("ID da conversa"),
			},
			async ({ conversation_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Alternando status da conversa", {
						clientId,
						conversation_id,
					});

					const config = this.getConfig(clientId);

					// Primeiro obtém a conversa para saber o status atual
					const conversation = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONVERSATION(config.accountId, conversation_id),
					);

					// Determina o novo status
					const currentStatus = (conversation as any).status;
					const newStatus = currentStatus === "open" ? "resolved" : "open";

					// Atualiza o status
					const response = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CONVERSATION(config.accountId, conversation_id),
						{
							method: "PATCH",
							body: JSON.stringify({ status: newStatus }),
						},
					);

					// Invalida cache da conversa
					chatwootCache.delete(`conversation:${clientId}:${conversation_id}`);

					this.logger.info("Status alternado com sucesso", {
						clientId,
						conversation_id,
						oldStatus: currentStatus,
						newStatus,
					});

					return {
						content: [
							formatSuccessMessage(
								`Status alterado de ${currentStatus} para ${newStatus}`,
								response,
							),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao alternar status", error as Error, {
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
	 * Ferramenta: chatwoot_get_conversation_metrics
	 * Obtém métricas de conversas (total, tempo resposta, resolução)
	 */
	private registerGetConversationMetricsTool() {
		this.server.tool(
			"chatwoot_get_conversation_metrics",
			{
				since: z.string().optional().describe("Data inicial (ISO 8601, ex: 2024-01-01)"),
				until: z.string().optional().describe("Data final (ISO 8601, ex: 2024-12-31)"),
				type: z.enum(["account", "agent", "inbox", "label", "team"]).default("account").describe("Tipo de métrica"),
				id: z.number().int().positive().optional().describe("ID do agente/inbox/label/team (se type não for account)"),
			},
			async ({ since, until, type, id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo métricas de conversas", {
						clientId,
						since,
						until,
						type,
						id,
					});

					const config = this.getConfig(clientId);

					// Constrói URL com parâmetros
					const params = new URLSearchParams();
					if (since) params.append("since", since);
					if (until) params.append("until", until);
					params.append("type", type);
					if (id !== undefined) params.append("id", id.toString());

					const path = `${API_ENDPOINTS.REPORTS_CONVERSATIONS(config.accountId)}?${params.toString()}`;

					// Tenta obter do cache primeiro
					const cacheKey = `metrics_conversations:${clientId}:${type}:${id || "all"}:${since || ""}:${until || ""}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Métricas obtidas do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const metrics = await this.makeRequest(clientId, path);

					// Armazena no cache por 5 minutos
					chatwootCache.set(cacheKey, metrics, 5 * 60 * 1000);

					this.logger.info("Métricas de conversas obtidas com sucesso", { clientId });

					return {
						content: [formatTextResponse(metrics)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter métricas de conversas", error as Error, {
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
	 * Ferramenta: chatwoot_get_agent_metrics
	 * Obtém métricas de performance dos agentes
	 */
	private registerGetAgentMetricsTool() {
		this.server.tool(
			"chatwoot_get_agent_metrics",
			{
				since: z.string().optional().describe("Data inicial (ISO 8601, ex: 2024-01-01)"),
				until: z.string().optional().describe("Data final (ISO 8601, ex: 2024-12-31)"),
			},
			async ({ since, until }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo métricas de agentes", {
						clientId,
						since,
						until,
					});

					const config = this.getConfig(clientId);

					// Constrói URL com parâmetros
					const params = new URLSearchParams();
					if (since) params.append("since", since);
					if (until) params.append("until", until);

					const path = `${API_ENDPOINTS.REPORTS_AGENTS(config.accountId)}?${params.toString()}`;

					// Tenta obter do cache primeiro
					const cacheKey = `metrics_agents:${clientId}:${since || ""}:${until || ""}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Métricas de agentes obtidas do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const metrics = await this.makeRequest(clientId, path);

					// Armazena no cache por 5 minutos
					chatwootCache.set(cacheKey, metrics, 5 * 60 * 1000);

					this.logger.info("Métricas de agentes obtidas com sucesso", { clientId });

					return {
						content: [formatTextResponse(metrics)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter métricas de agentes", error as Error, {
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
	 * Ferramenta: chatwoot_get_team_metrics
	 * Obtém métricas de performance das equipes
	 */
	private registerGetTeamMetricsTool() {
		this.server.tool(
			"chatwoot_get_team_metrics",
			{
				since: z.string().optional().describe("Data inicial (ISO 8601, ex: 2024-01-01)"),
				until: z.string().optional().describe("Data final (ISO 8601, ex: 2024-12-31)"),
				team_id: z.number().int().positive().optional().describe("ID da equipe específica (opcional)"),
			},
			async ({ since, until, team_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo métricas de equipes", {
						clientId,
						since,
						until,
						team_id,
					});

					const config = this.getConfig(clientId);

					// Constrói URL com parâmetros
					const params = new URLSearchParams();
					if (since) params.append("since", since);
					if (until) params.append("until", until);
					params.append("type", "team");
					if (team_id !== undefined) params.append("id", team_id.toString());

					const path = `${API_ENDPOINTS.REPORTS_CONVERSATIONS(config.accountId)}?${params.toString()}`;

					// Tenta obter do cache primeiro
					const cacheKey = `metrics_teams:${clientId}:${team_id || "all"}:${since || ""}:${until || ""}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Métricas de equipes obtidas do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const metrics = await this.makeRequest(clientId, path);

					// Armazena no cache por 5 minutos
					chatwootCache.set(cacheKey, metrics, 5 * 60 * 1000);

					this.logger.info("Métricas de equipes obtidas com sucesso", { clientId });

					return {
						content: [formatTextResponse(metrics)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter métricas de equipes", error as Error, {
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
	 * Ferramenta: chatwoot_get_inbox_metrics
	 * Obtém métricas por inbox
	 */
	private registerGetInboxMetricsTool() {
		this.server.tool(
			"chatwoot_get_inbox_metrics",
			{
				since: z.string().optional().describe("Data inicial (ISO 8601, ex: 2024-01-01)"),
				until: z.string().optional().describe("Data final (ISO 8601, ex: 2024-12-31)"),
				inbox_id: z.number().int().positive().optional().describe("ID do inbox específico (opcional)"),
			},
			async ({ since, until, inbox_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo métricas de inboxes", {
						clientId,
						since,
						until,
						inbox_id,
					});

					const config = this.getConfig(clientId);

					// Constrói URL com parâmetros
					const params = new URLSearchParams();
					if (since) params.append("since", since);
					if (until) params.append("until", until);
					params.append("type", "inbox");
					if (inbox_id !== undefined) params.append("id", inbox_id.toString());

					const path = `${API_ENDPOINTS.REPORTS_CONVERSATIONS(config.accountId)}?${params.toString()}`;

					// Tenta obter do cache primeiro
					const cacheKey = `metrics_inboxes:${clientId}:${inbox_id || "all"}:${since || ""}:${until || ""}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Métricas de inboxes obtidas do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const metrics = await this.makeRequest(clientId, path);

					// Armazena no cache por 5 minutos
					chatwootCache.set(cacheKey, metrics, 5 * 60 * 1000);

					this.logger.info("Métricas de inboxes obtidas com sucesso", { clientId });

					return {
						content: [formatTextResponse(metrics)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter métricas de inboxes", error as Error, {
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
	 * Ferramenta: chatwoot_get_label_metrics
	 * Obtém métricas por label
	 */
	private registerGetLabelMetricsTool() {
		this.server.tool(
			"chatwoot_get_label_metrics",
			{
				since: z.string().optional().describe("Data inicial (ISO 8601, ex: 2024-01-01)"),
				until: z.string().optional().describe("Data final (ISO 8601, ex: 2024-12-31)"),
				label_id: z.number().int().positive().optional().describe("ID da label específica (opcional)"),
			},
			async ({ since, until, label_id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo métricas de labels", {
						clientId,
						since,
						until,
						label_id,
					});

					const config = this.getConfig(clientId);

					// Constrói URL com parâmetros
					const params = new URLSearchParams();
					if (since) params.append("since", since);
					if (until) params.append("until", until);
					params.append("type", "label");
					if (label_id !== undefined) params.append("id", label_id.toString());

					const path = `${API_ENDPOINTS.REPORTS_CONVERSATIONS(config.accountId)}?${params.toString()}`;

					// Tenta obter do cache primeiro
					const cacheKey = `metrics_labels:${clientId}:${label_id || "all"}:${since || ""}:${until || ""}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Métricas de labels obtidas do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const metrics = await this.makeRequest(clientId, path);

					// Armazena no cache por 5 minutos
					chatwootCache.set(cacheKey, metrics, 5 * 60 * 1000);

					this.logger.info("Métricas de labels obtidas com sucesso", { clientId });

					return {
						content: [formatTextResponse(metrics)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter métricas de labels", error as Error, {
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
	 * Ferramenta: chatwoot_get_account_summary
	 * Obtém resumo geral da conta com todas as métricas principais
	 */
	private registerGetAccountSummaryTool() {
		this.server.tool(
			"chatwoot_get_account_summary",
			{
				since: z.string().optional().describe("Data inicial (ISO 8601, ex: 2024-01-01)"),
				until: z.string().optional().describe("Data final (ISO 8601, ex: 2024-12-31)"),
			},
			async ({ since, until }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo resumo da conta", {
						clientId,
						since,
						until,
					});

					const config = this.getConfig(clientId);

					// Constrói URL com parâmetros
					const params = new URLSearchParams();
					if (since) params.append("since", since);
					if (until) params.append("until", until);

					const path = `${API_ENDPOINTS.REPORTS_SUMMARY(config.accountId)}?${params.toString()}`;

					// Tenta obter do cache primeiro
					const cacheKey = `metrics_summary:${clientId}:${since || ""}:${until || ""}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Resumo da conta obtido do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const summary = await this.makeRequest(clientId, path);

					// Armazena no cache por 5 minutos
					chatwootCache.set(cacheKey, summary, 5 * 60 * 1000);

					this.logger.info("Resumo da conta obtido com sucesso", { clientId });

					return {
						content: [formatTextResponse(summary)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter resumo da conta", error as Error, {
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
	 * Ferramenta: chatwoot_list_custom_attributes
	 * Lista todos os campos personalizados da conta
	 */
	private registerListCustomAttributesTool() {
		this.server.tool(
			"chatwoot_list_custom_attributes",
			{
				attribute_model: z.enum(["conversation_attribute", "contact_attribute"]).optional().describe("Modelo do atributo (opcional)"),
			},
			async ({ attribute_model }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Listando custom attributes", { clientId, attribute_model });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `custom_attributes:${clientId}:${attribute_model || "all"}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Custom attributes obtidos do cache", { clientId });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					let path = API_ENDPOINTS.CUSTOM_ATTRIBUTES(config.accountId);
					if (attribute_model) {
						path += `?attribute_model=${attribute_model}`;
					}

					const attributes = await this.makeRequest(clientId, path);

					// Armazena no cache por 15 minutos
					chatwootCache.set(cacheKey, attributes, 15 * 60 * 1000);

					this.logger.info("Custom attributes listados com sucesso", {
						clientId,
						count: Array.isArray(attributes) ? attributes.length : "unknown",
					});

					return {
						content: [formatTextResponse(attributes)],
					};
				} catch (error) {
					this.logger.error("Erro ao listar custom attributes", error as Error, {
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
	 * Ferramenta: chatwoot_get_custom_attribute
	 * Obtém detalhes de um campo personalizado específico
	 */
	private registerGetCustomAttributeTool() {
		this.server.tool(
			"chatwoot_get_custom_attribute",
			{
				id: z.number().int().positive("id deve ser um número positivo").describe("ID do custom attribute"),
			},
			async ({ id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Obtendo custom attribute", { clientId, id });

					const config = this.getConfig(clientId);

					// Tenta obter do cache primeiro
					const cacheKey = `custom_attribute:${clientId}:${id}`;
					const cached = chatwootCache.get(cacheKey);

					if (cached) {
						this.logger.debug("Custom attribute obtido do cache", { clientId, id });
						return {
							content: [formatTextResponse(cached)],
						};
					}

					// Busca da API
					const attribute = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CUSTOM_ATTRIBUTE(config.accountId, id),
					);

					// Armazena no cache por 15 minutos
					chatwootCache.set(cacheKey, attribute, 15 * 60 * 1000);

					this.logger.info("Custom attribute obtido com sucesso", { clientId, id });

					return {
						content: [formatTextResponse(attribute)],
					};
				} catch (error) {
					this.logger.error("Erro ao obter custom attribute", error as Error, {
						clientId,
						id,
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
	 * Ferramenta: chatwoot_create_custom_attribute
	 * Cria um novo campo personalizado
	 */
	private registerCreateCustomAttributeTool() {
		this.server.tool(
			"chatwoot_create_custom_attribute",
			{
				attribute_display_name: z.string().min(1, "Nome não pode ser vazio").describe("Nome de exibição do campo"),
				attribute_key: z.string().min(1, "Key não pode ser vazia").describe("Chave única do campo (snake_case)"),
				attribute_display_type: z.enum(["text", "number", "link", "date", "list", "checkbox"]).describe("Tipo de dados do campo"),
				attribute_model: z.enum(["conversation_attribute", "contact_attribute"]).describe("Modelo: conversation ou contact"),
				attribute_description: z.string().optional().describe("Descrição do campo"),
				attribute_values: z.array(z.string()).optional().describe("Valores para tipo 'list'"),
				default_value: z.union([z.string(), z.number(), z.boolean()]).optional().describe("Valor padrão"),
				regex_pattern: z.string().optional().describe("Pattern de validação (regex)"),
				regex_cue: z.string().optional().describe("Mensagem de ajuda para o regex"),
			},
			async (params, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Criando custom attribute", {
						clientId,
						key: params.attribute_key,
						type: params.attribute_display_type,
					});

					const config = this.getConfig(clientId);

					const attribute = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CUSTOM_ATTRIBUTES(config.accountId),
						{
							method: "POST",
							body: JSON.stringify(params),
						},
					);

					// Invalida cache de custom attributes
					chatwootCache.delete(`custom_attributes:${clientId}:all`);
					chatwootCache.delete(`custom_attributes:${clientId}:${params.attribute_model}`);

					this.logger.info("Custom attribute criado com sucesso", {
						clientId,
						key: params.attribute_key,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.CREATED("Campo personalizado"), attribute),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao criar custom attribute", error as Error, {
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
	 * Ferramenta: chatwoot_update_custom_attribute
	 * Atualiza um campo personalizado existente
	 */
	private registerUpdateCustomAttributeTool() {
		this.server.tool(
			"chatwoot_update_custom_attribute",
			{
				id: z.number().int().positive("id deve ser um número positivo").describe("ID do custom attribute"),
				attribute_display_name: z.string().optional().describe("Novo nome de exibição"),
				attribute_description: z.string().optional().describe("Nova descrição"),
				attribute_values: z.array(z.string()).optional().describe("Novos valores para tipo 'list'"),
				default_value: z.union([z.string(), z.number(), z.boolean()]).optional().describe("Novo valor padrão"),
				regex_pattern: z.string().optional().describe("Novo pattern de validação"),
				regex_cue: z.string().optional().describe("Nova mensagem de ajuda"),
			},
			async ({ id, ...params }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Atualizando custom attribute", {
						clientId,
						id,
						fields: Object.keys(params),
					});

					const config = this.getConfig(clientId);

					const attribute = await this.makeRequest(
						clientId,
						API_ENDPOINTS.CUSTOM_ATTRIBUTE(config.accountId, id),
						{
							method: "PUT",
							body: JSON.stringify(params),
						},
					);

					// Invalida caches
					chatwootCache.delete(`custom_attribute:${clientId}:${id}`);
					chatwootCache.delete(`custom_attributes:${clientId}:all`);
					chatwootCache.delete(`custom_attributes:${clientId}:conversation_attribute`);
					chatwootCache.delete(`custom_attributes:${clientId}:contact_attribute`);

					this.logger.info("Custom attribute atualizado com sucesso", {
						clientId,
						id,
					});

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.UPDATED("Campo personalizado"), attribute),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao atualizar custom attribute", error as Error, {
						clientId,
						id,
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
	 * Ferramenta: chatwoot_delete_custom_attribute
	 * Deleta um campo personalizado
	 */
	private registerDeleteCustomAttributeTool() {
		this.server.tool(
			"chatwoot_delete_custom_attribute",
			{
				id: z.number().int().positive("id deve ser um número positivo").describe("ID do custom attribute"),
			},
			async ({ id }, context) => {
				const clientId = (context as any).clientId as string;

				try {
					this.logger.info("Deletando custom attribute", { clientId, id });

					const config = this.getConfig(clientId);

					await this.makeRequest(
						clientId,
						API_ENDPOINTS.CUSTOM_ATTRIBUTE(config.accountId, id),
						{
							method: "DELETE",
						},
					);

					// Invalida caches
					chatwootCache.delete(`custom_attribute:${clientId}:${id}`);
					chatwootCache.delete(`custom_attributes:${clientId}:all`);
					chatwootCache.delete(`custom_attributes:${clientId}:conversation_attribute`);
					chatwootCache.delete(`custom_attributes:${clientId}:contact_attribute`);

					this.logger.info("Custom attribute deletado com sucesso", { clientId, id });

					return {
						content: [
							formatSuccessMessage(SUCCESS_MESSAGES.DELETED("Campo personalizado")),
						],
					};
				} catch (error) {
					this.logger.error("Erro ao deletar custom attribute", error as Error, {
						clientId,
						id,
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
