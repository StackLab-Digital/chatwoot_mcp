/**
 * Classes de erro customizadas para o Chatwoot MCP Server
 * @module errors/ChatwootError
 */

import type { ChatwootErrorResponse } from "../types";

/**
 * Erro base para todas as operações Chatwoot
 */
export class ChatwootError extends Error {
	public readonly statusCode?: number;
	public readonly response?: ChatwootErrorResponse;
	public readonly timestamp: Date;

	constructor(message: string, statusCode?: number, response?: ChatwootErrorResponse) {
		super(message);
		this.name = "ChatwootError";
		this.statusCode = statusCode;
		this.response = response;
		this.timestamp = new Date();

		// Mantém stack trace correto (disponível apenas em Node.js)
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		if ((Error as any).captureStackTrace) {
			(Error as any).captureStackTrace(this, this.constructor);
		}
	}

	/**
	 * Converte o erro para formato JSON
	 */
	toJSON() {
		return {
			name: this.name,
			message: this.message,
			statusCode: this.statusCode,
			response: this.response,
			timestamp: this.timestamp.toISOString(),
		};
	}

	/**
	 * Formata o erro para exibição amigável
	 */
	toUserMessage(): string {
		if (this.response?.message) {
			return this.response.message;
		}
		return this.message;
	}
}

/**
 * Erro de autenticação (401, 403)
 */
export class ChatwootAuthError extends ChatwootError {
	constructor(message: string, statusCode?: number, response?: ChatwootErrorResponse) {
		super(message, statusCode, response);
		this.name = "ChatwootAuthError";
	}

	toUserMessage(): string {
		return "Erro de autenticação. Verifique suas credenciais (baseUrl, apiToken, accountId).";
	}
}

/**
 * Erro de recurso não encontrado (404)
 */
export class ChatwootNotFoundError extends ChatwootError {
	constructor(resource: string, id?: string | number, response?: ChatwootErrorResponse) {
		const message = id ? `${resource} com ID ${id} não encontrado` : `${resource} não encontrado`;
		super(message, 404, response);
		this.name = "ChatwootNotFoundError";
	}
}

/**
 * Erro de validação (400, 422)
 */
export class ChatwootValidationError extends ChatwootError {
	public readonly validationErrors?: Record<string, string[]>;

	constructor(
		message: string,
		statusCode?: number,
		response?: ChatwootErrorResponse,
		validationErrors?: Record<string, string[]>,
	) {
		super(message, statusCode, response);
		this.name = "ChatwootValidationError";
		this.validationErrors = validationErrors || response?.attributes;
	}

	toUserMessage(): string {
		if (this.validationErrors) {
			const errors = Object.entries(this.validationErrors)
				.map(([field, messages]) => `${field}: ${messages.join(", ")}`)
				.join("; ");
			return `Erro de validação: ${errors}`;
		}
		return super.toUserMessage();
	}
}

/**
 * Erro de limite de taxa (429)
 */
export class ChatwootRateLimitError extends ChatwootError {
	public readonly retryAfter?: number;

	constructor(message: string, retryAfter?: number, response?: ChatwootErrorResponse) {
		super(message, 429, response);
		this.name = "ChatwootRateLimitError";
		this.retryAfter = retryAfter;
	}

	toUserMessage(): string {
		const wait = this.retryAfter ? ` Tente novamente em ${this.retryAfter} segundos.` : "";
		return `Limite de requisições excedido.${wait}`;
	}
}

/**
 * Erro de servidor (500+)
 */
export class ChatwootServerError extends ChatwootError {
	constructor(message: string, statusCode?: number, response?: ChatwootErrorResponse) {
		super(message, statusCode, response);
		this.name = "ChatwootServerError";
	}

	toUserMessage(): string {
		return "Erro no servidor do Chatwoot. Tente novamente mais tarde.";
	}
}

/**
 * Erro de timeout
 */
export class ChatwootTimeoutError extends ChatwootError {
	constructor(timeout: number) {
		super(`Requisição excedeu o tempo limite de ${timeout}ms`, 408);
		this.name = "ChatwootTimeoutError";
	}

	toUserMessage(): string {
		return "A requisição demorou muito para responder. Tente novamente.";
	}
}

/**
 * Erro de configuração ausente
 */
export class ChatwootConfigError extends ChatwootError {
	constructor(message = "Cliente não configurado. Use a ferramenta chatwoot_setup primeiro.") {
		super(message);
		this.name = "ChatwootConfigError";
	}
}

/**
 * Erro de rede
 */
export class ChatwootNetworkError extends ChatwootError {
	constructor(originalError: Error) {
		super(`Erro de rede: ${originalError.message}`);
		this.name = "ChatwootNetworkError";
		this.stack = originalError.stack;
	}

	toUserMessage(): string {
		return "Erro de conexão com o Chatwoot. Verifique sua conexão de rede.";
	}
}

/**
 * Factory para criar erros baseado no status HTTP
 */
export class ChatwootErrorFactory {
	/**
	 * Cria o erro apropriado baseado no status code
	 */
	static fromResponse(
		statusCode: number,
		statusText: string,
		response?: ChatwootErrorResponse,
	): ChatwootError {
		const message = response?.message || statusText || `Erro HTTP ${statusCode}`;

		switch (statusCode) {
			case 401:
			case 403:
				return new ChatwootAuthError(message, statusCode, response);

			case 404:
				return new ChatwootNotFoundError("Recurso", undefined, response);

			case 400:
			case 422:
				return new ChatwootValidationError(message, statusCode, response);

			case 429:
				return new ChatwootRateLimitError(message, undefined, response);

			case 500:
			case 502:
			case 503:
			case 504:
				return new ChatwootServerError(message, statusCode, response);

			default:
				return new ChatwootError(message, statusCode, response);
		}
	}

	/**
	 * Cria erro a partir de uma exceção de fetch
	 */
	static fromFetchError(error: Error): ChatwootError {
		if (error.name === "AbortError" || error.message.includes("timeout")) {
			return new ChatwootTimeoutError(30000);
		}
		return new ChatwootNetworkError(error);
	}
}
