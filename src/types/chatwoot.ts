/**
 * Tipos e interfaces para a API do Chatwoot
 * @module types/chatwoot
 */

/**
 * Configuração do cliente Chatwoot
 */
export interface ChatwootConfig {
	baseUrl: string;
	apiToken: string;
	accountId: string;
}

/**
 * Status possíveis de uma conversa
 */
export type ConversationStatus = "open" | "resolved" | "pending" | "snoozed";

/**
 * Prioridade de uma conversa
 */
export type ConversationPriority = "urgent" | "high" | "medium" | "low" | "none";

/**
 * Tipo de mensagem
 */
export type MessageType = "incoming" | "outgoing";

/**
 * Tipo de conteúdo de mensagem
 */
export type MessageContentType = "text" | "input_email" | "input_text" | "cards" | "form" | "article";

/**
 * Interface para Inbox
 */
export interface Inbox {
	id: number;
	name: string;
	channel_type: string;
	avatar_url?: string;
	website_url?: string;
	welcome_title?: string;
	welcome_tagline?: string;
	enable_auto_assignment: boolean;
	greeting_enabled: boolean;
	greeting_message?: string;
	email_address?: string;
	working_hours_enabled: boolean;
	out_of_office_message?: string;
	timezone: string;
	allow_messages_after_resolved: boolean;
	auto_assignment_config?: Record<string, unknown>;
}

/**
 * Interface para Conversa
 */
export interface Conversation {
	id: number;
	account_id: number;
	inbox_id: number;
	status: ConversationStatus;
	assignee_id?: number;
	contact_id: number;
	display_id: number;
	additional_attributes?: Record<string, unknown>;
	custom_attributes?: Record<string, unknown>;
	agent_last_seen_at?: number;
	assignee_last_seen_at?: number;
	contact_last_seen_at?: number;
	timestamp: number;
	created_at: number;
	first_reply_created_at?: number;
	priority?: ConversationPriority;
	waiting_since?: number;
	snoozed_until?: number;
	messages?: Message[];
	meta?: ConversationMeta;
	unread_count?: number;
	last_non_activity_message?: Message;
	labels?: string[];
}

/**
 * Metadados da conversa
 */
export interface ConversationMeta {
	sender?: Contact;
	assignee?: Agent;
	team?: Team;
	hmac_verified?: boolean;
	channel?: string;
}

/**
 * Interface para Mensagem
 */
export interface Message {
	id: number;
	content: string;
	content_type: MessageContentType;
	content_attributes?: Record<string, unknown>;
	message_type: MessageType;
	created_at: number;
	private: boolean;
	source_id?: string;
	sender?: Contact | Agent;
	inbox_id: number;
	conversation_id: number;
	attachments?: Attachment[];
	external_source_ids?: Record<string, unknown>;
}

/**
 * Interface para Anexo
 */
export interface Attachment {
	id: number;
	message_id: number;
	file_type: "image" | "audio" | "video" | "file";
	account_id: number;
	extension?: string;
	data_url: string;
	thumb_url?: string;
	file_size?: number;
}

/**
 * Interface para Contato
 */
export interface Contact {
	id: number;
	name: string;
	email?: string;
	phone_number?: string;
	identifier?: string;
	thumbnail?: string;
	avatar_url?: string;
	additional_attributes?: Record<string, unknown>;
	custom_attributes?: Record<string, unknown>;
	contact_inboxes?: ContactInbox[];
	last_activity_at?: number;
	created_at?: number;
}

/**
 * Interface para ContactInbox
 */
export interface ContactInbox {
	source_id: string;
	inbox_id: number;
	contact_id: number;
	hmac_verified?: boolean;
}

/**
 * Interface para Agente
 */
export interface Agent {
	id: number;
	name: string;
	available_name?: string;
	display_name?: string;
	email: string;
	account_id: number;
	role: "agent" | "administrator";
	confirmed: boolean;
	custom_attributes?: Record<string, unknown>;
	avatar_url?: string;
	availability_status?: "online" | "offline" | "busy";
	auto_offline?: boolean;
}

/**
 * Interface para Equipe
 */
export interface Team {
	id: number;
	name: string;
	description?: string;
	allow_auto_assign: boolean;
	account_id: number;
	is_member?: boolean;
}

/**
 * Interface para Label (Etiqueta)
 */
export interface Label {
	id: number;
	title: string;
	description?: string;
	color: string;
	show_on_sidebar: boolean;
}

/**
 * Interface para Resposta Pronta (Canned Response)
 */
export interface CannedResponse {
	id: number;
	account_id: number;
	short_code: string;
	content: string;
}

/**
 * Interface para Atributo Personalizado
 */
export interface CustomAttribute {
	id: number;
	attribute_display_name: string;
	attribute_display_type: "text" | "number" | "link" | "date" | "list" | "checkbox";
	attribute_description?: string;
	attribute_key: string;
	attribute_model: "conversation_attribute" | "contact_attribute";
	attribute_values?: string[];
	default_value?: unknown;
	regex_pattern?: string;
	regex_cue?: string;
}

/**
 * Parâmetros de paginação
 */
export interface PaginationParams {
	page?: number;
	per_page?: number;
}

/**
 * Metadados de paginação da resposta
 */
export interface PaginationMeta {
	current_page: number;
	next_page?: number;
	prev_page?: number;
	total_pages: number;
	total_count: number;
}

/**
 * Resposta paginada genérica
 */
export interface PaginatedResponse<T> {
	data: {
		payload: T[];
		meta: PaginationMeta;
	};
}

/**
 * Parâmetros para filtrar conversas
 */
export interface ConversationFilters {
	inbox_id?: number;
	status?: ConversationStatus;
	assignee_type?: "me" | "unassigned" | "all" | "assigned";
	page?: number;
	labels?: string[];
	team_id?: number;
	priority?: ConversationPriority;
}

/**
 * Parâmetros para criar/atualizar contato
 */
export interface ContactParams {
	name?: string;
	email?: string;
	phone_number?: string;
	identifier?: string;
	avatar_url?: string;
	custom_attributes?: Record<string, unknown>;
	social_profiles?: {
		twitter?: string;
		facebook?: string;
		linkedin?: string;
	};
}

/**
 * Parâmetros para enviar mensagem
 */
export interface SendMessageParams {
	content: string;
	message_type?: MessageType;
	private?: boolean;
	content_type?: MessageContentType;
	content_attributes?: Record<string, unknown>;
	echo_id?: string;
	timestamp?: string;
	template_params?: {
		name: string;
		category: string;
		language: string;
		processed_params?: Record<string, unknown>;
	};
}

/**
 * Parâmetros para atualizar conversa
 */
export interface UpdateConversationParams {
	status?: ConversationStatus;
	assignee_id?: number;
	team_id?: number;
	priority?: ConversationPriority;
	snoozed_until?: string;
	custom_attributes?: Record<string, unknown>;
}

/**
 * Opções de requisição HTTP
 */
export interface RequestOptions {
	method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
	body?: Record<string, unknown> | string;
	headers?: Record<string, string>;
	timeout?: number;
}

/**
 * Resposta de erro da API Chatwoot
 */
export interface ChatwootErrorResponse {
	message: string;
	error?: string;
	errors?: string[];
	attributes?: Record<string, string[]>;
}
