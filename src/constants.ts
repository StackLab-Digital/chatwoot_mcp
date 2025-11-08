/**
 * Constantes do projeto
 * @module constants
 */

import type { ConversationStatus, ConversationPriority, MessageType } from "./types";

/**
 * Versão do MCP Server
 */
export const VERSION = "1.0.0";

/**
 * Nome do servidor MCP
 */
export const SERVER_NAME = "Chatwoot MCP";

/**
 * Versão da API do Chatwoot suportada
 */
export const CHATWOOT_API_VERSION = "v1";

/**
 * Timeout padrão para requisições HTTP (em ms)
 */
export const DEFAULT_TIMEOUT = 30000; // 30 segundos

/**
 * Número máximo de tentativas para retry
 */
export const MAX_RETRIES = 3;

/**
 * Delay inicial para retry (em ms)
 */
export const INITIAL_RETRY_DELAY = 1000; // 1 segundo

/**
 * TTL padrão do cache (em ms)
 */
export const DEFAULT_CACHE_TTL = 5 * 60 * 1000; // 5 minutos

/**
 * Tamanho máximo do cache
 */
export const MAX_CACHE_SIZE = 100;

/**
 * Status válidos de conversa
 */
export const CONVERSATION_STATUSES: readonly ConversationStatus[] = [
	"open",
	"resolved",
	"pending",
	"snoozed",
] as const;

/**
 * Prioridades válidas de conversa
 */
export const CONVERSATION_PRIORITIES: readonly ConversationPriority[] = [
	"urgent",
	"high",
	"medium",
	"low",
	"none",
] as const;

/**
 * Tipos válidos de mensagem
 */
export const MESSAGE_TYPES: readonly MessageType[] = ["incoming", "outgoing"] as const;

/**
 * Tipos de arquivo aceitos para upload
 */
export const ALLOWED_FILE_TYPES = {
	IMAGE: ["image/jpeg", "image/png", "image/gif", "image/webp"],
	DOCUMENT: [
		"application/pdf",
		"application/msword",
		"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
		"application/vnd.ms-excel",
		"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
	],
	AUDIO: ["audio/mpeg", "audio/wav", "audio/ogg"],
	VIDEO: ["video/mp4", "video/webm", "video/ogg"],
} as const;

/**
 * Tamanho máximo de arquivo para upload (em bytes)
 */
export const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

/**
 * Limite de paginação padrão
 */
export const DEFAULT_PAGE_SIZE = 25;

/**
 * Limite máximo de paginação
 */
export const MAX_PAGE_SIZE = 100;

/**
 * Headers HTTP padrão
 */
export const DEFAULT_HEADERS = {
	"Content-Type": "application/json",
	Accept: "application/json",
} as const;

/**
 * Prefixo para chaves de cache
 */
export const CACHE_KEY_PREFIX = {
	INBOX: "inbox",
	CONVERSATION: "conversation",
	MESSAGE: "message",
	CONTACT: "contact",
	AGENT: "agent",
	TEAM: "team",
	LABEL: "label",
	CANNED_RESPONSE: "canned",
} as const;

/**
 * Mensagens de erro comuns
 */
export const ERROR_MESSAGES = {
	NOT_CONFIGURED: "Cliente não configurado. Use a ferramenta chatwoot_setup primeiro.",
	INVALID_CONFIG: "Configuração inválida. Verifique baseUrl, apiToken e accountId.",
	INVALID_ID: "ID inválido. Deve ser um número positivo.",
	INVALID_EMAIL: "Email inválido.",
	INVALID_URL: "URL inválida.",
	INVALID_PHONE: "Número de telefone inválido.",
	REQUIRED_FIELD: (field: string) => `Campo obrigatório: ${field}`,
	NOT_FOUND: (resource: string, id?: string | number) =>
		id ? `${resource} com ID ${id} não encontrado` : `${resource} não encontrado`,
	NETWORK_ERROR: "Erro de conexão com o Chatwoot. Verifique sua conexão de rede.",
	TIMEOUT: "A requisição demorou muito para responder. Tente novamente.",
	RATE_LIMIT: "Limite de requisições excedido. Tente novamente mais tarde.",
	SERVER_ERROR: "Erro no servidor do Chatwoot. Tente novamente mais tarde.",
	UNAUTHORIZED: "Não autorizado. Verifique suas credenciais.",
} as const;

/**
 * Mensagens de sucesso comuns
 */
export const SUCCESS_MESSAGES = {
	SETUP_COMPLETE: "Configuração salva com sucesso!",
	CREATED: (resource: string) => `${resource} criado com sucesso!`,
	UPDATED: (resource: string) => `${resource} atualizado com sucesso!`,
	DELETED: (resource: string) => `${resource} deletado com sucesso!`,
	MESSAGE_SENT: "Mensagem enviada com sucesso!",
	CONVERSATION_UPDATED: "Conversa atualizada com sucesso!",
} as const;

/**
 * Mapeamento de status HTTP para mensagens
 */
export const HTTP_STATUS_MESSAGES: Record<number, string> = {
	200: "OK",
	201: "Criado",
	204: "Sem conteúdo",
	400: "Requisição inválida",
	401: "Não autorizado",
	403: "Proibido",
	404: "Não encontrado",
	422: "Entidade não processável",
	429: "Muitas requisições",
	500: "Erro interno do servidor",
	502: "Bad Gateway",
	503: "Serviço indisponível",
	504: "Gateway Timeout",
} as const;

/**
 * Regex patterns úteis
 */
export const REGEX_PATTERNS = {
	EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
	PHONE: /^\+?[1-9]\d{7,14}$/,
	HEX_COLOR: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/,
	URL: /^https?:\/\/.+/,
	ISO_DATE: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/,
} as const;

/**
 * Endpoints da API Chatwoot
 */
export const API_ENDPOINTS = {
	// Account
	ACCOUNT: (accountId: string) => `/api/v1/accounts/${accountId}`,

	// Inboxes
	INBOXES: (accountId: string) => `/api/v1/accounts/${accountId}/inboxes`,
	INBOX: (accountId: string, inboxId: number) => `/api/v1/accounts/${accountId}/inboxes/${inboxId}`,

	// Conversations
	CONVERSATIONS: (accountId: string) => `/api/v1/accounts/${accountId}/conversations`,
	CONVERSATION: (accountId: string, conversationId: number) =>
		`/api/v1/accounts/${accountId}/conversations/${conversationId}`,

	// Messages
	MESSAGES: (accountId: string, conversationId: number) =>
		`/api/v1/accounts/${accountId}/conversations/${conversationId}/messages`,
	MESSAGE: (accountId: string, conversationId: number, messageId: number) =>
		`/api/v1/accounts/${accountId}/conversations/${conversationId}/messages/${messageId}`,

	// Contacts
	CONTACTS: (accountId: string) => `/api/v1/accounts/${accountId}/contacts`,
	CONTACT: (accountId: string, contactId: number) => `/api/v1/accounts/${accountId}/contacts/${contactId}`,
	CONTACT_SEARCH: (accountId: string) => `/api/v1/accounts/${accountId}/contacts/search`,
	CONTACT_CONVERSATIONS: (accountId: string, contactId: number) =>
		`/api/v1/accounts/${accountId}/contacts/${contactId}/conversations`,

	// Agents
	AGENTS: (accountId: string) => `/api/v1/accounts/${accountId}/agents`,
	AGENT: (accountId: string, agentId: number) => `/api/v1/accounts/${accountId}/agents/${agentId}`,

	// Teams
	TEAMS: (accountId: string) => `/api/v1/accounts/${accountId}/teams`,
	TEAM: (accountId: string, teamId: number) => `/api/v1/accounts/${accountId}/teams/${teamId}`,
	TEAM_MEMBERS: (accountId: string, teamId: number) =>
		`/api/v1/accounts/${accountId}/teams/${teamId}/team_members`,

	// Labels
	LABELS: (accountId: string) => `/api/v1/accounts/${accountId}/labels`,
	LABEL: (accountId: string, labelId: number) => `/api/v1/accounts/${accountId}/labels/${labelId}`,

	// Canned Responses
	CANNED_RESPONSES: (accountId: string) => `/api/v1/accounts/${accountId}/canned_responses`,
	CANNED_RESPONSE: (accountId: string, id: number) => `/api/v1/accounts/${accountId}/canned_responses/${id}`,

	// Custom Attributes
	CUSTOM_ATTRIBUTES: (accountId: string) => `/api/v1/accounts/${accountId}/custom_attribute_definitions`,
	CUSTOM_ATTRIBUTE: (accountId: string, id: number) =>
		`/api/v1/accounts/${accountId}/custom_attribute_definitions/${id}`,

	// Reports
	REPORTS_CONVERSATIONS: (accountId: string) => `/api/v1/accounts/${accountId}/reports/conversations`,
	REPORTS_SUMMARY: (accountId: string) => `/api/v1/accounts/${accountId}/reports/summary`,
	REPORTS_AGENTS: (accountId: string) => `/api/v1/accounts/${accountId}/reports/agents`,

	// Webhooks
	WEBHOOKS: (accountId: string) => `/api/v1/accounts/${accountId}/webhooks`,
	WEBHOOK: (accountId: string, webhookId: number) => `/api/v1/accounts/${accountId}/webhooks/${webhookId}`,

	// Automation Rules
	AUTOMATION_RULES: (accountId: string) => `/api/v1/accounts/${accountId}/automation_rules`,
	AUTOMATION_RULE: (accountId: string, ruleId: number) =>
		`/api/v1/accounts/${accountId}/automation_rules/${ruleId}`,

	// Integrations
	INTEGRATIONS: (accountId: string) => `/api/v1/accounts/${accountId}/integrations/apps`,

	// Profile
	PROFILE: "/api/v1/profile",
	PROFILE_AVAILABILITY: "/api/v1/profile/availability",
} as const;
