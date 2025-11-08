/**
 * Utilitários para retry de requisições
 * @module utils/retry
 */

import { ChatwootRateLimitError, ChatwootServerError, ChatwootNetworkError } from "../errors";

/**
 * Opções para configurar retry
 */
export interface RetryOptions {
	/**
	 * Número máximo de tentativas (padrão: 3)
	 */
	maxAttempts?: number;

	/**
	 * Delay inicial em ms (padrão: 1000)
	 */
	initialDelay?: number;

	/**
	 * Fator de multiplicação do delay (padrão: 2 para exponential backoff)
	 */
	backoffFactor?: number;

	/**
	 * Delay máximo em ms (padrão: 30000)
	 */
	maxDelay?: number;

	/**
	 * Função para determinar se deve tentar novamente
	 */
	shouldRetry?: (error: Error, attempt: number) => boolean;

	/**
	 * Callback executado antes de cada retry
	 */
	onRetry?: (error: Error, attempt: number, delay: number) => void;
}

/**
 * Implementação padrão de shouldRetry
 * Retry em erros de rede, rate limit e erros de servidor (5xx)
 */
const defaultShouldRetry = (error: Error, attempt: number): boolean => {
	// Não retry em erros de validação, autenticação, not found
	if (
		error instanceof ChatwootRateLimitError ||
		error instanceof ChatwootServerError ||
		error instanceof ChatwootNetworkError
	) {
		return true;
	}

	// Para erros HTTP genéricos, verificar status code
	if ("statusCode" in error && typeof error.statusCode === "number") {
		const code = error.statusCode;
		// Retry em erros 5xx e 429
		return code >= 500 || code === 429;
	}

	// Para erros de rede (fetch failures)
	if (error.name === "TypeError" || error.message.includes("fetch")) {
		return true;
	}

	return false;
};

/**
 * Calcula o delay com exponential backoff
 */
const calculateDelay = (
	attempt: number,
	initialDelay: number,
	backoffFactor: number,
	maxDelay: number,
): number => {
	const delay = initialDelay * Math.pow(backoffFactor, attempt - 1);
	return Math.min(delay, maxDelay);
};

/**
 * Aguarda por um tempo específico
 */
const sleep = (ms: number): Promise<void> => {
	return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Executa uma função com retry automático em caso de falha
 *
 * @example
 * ```typescript
 * const data = await withRetry(
 *   () => fetch('https://api.chatwoot.com/...'),
 *   { maxAttempts: 3, initialDelay: 1000 }
 * );
 * ```
 */
export async function withRetry<T>(
	fn: () => Promise<T>,
	options: RetryOptions = {},
): Promise<T> {
	const {
		maxAttempts = 3,
		initialDelay = 1000,
		backoffFactor = 2,
		maxDelay = 30000,
		shouldRetry = defaultShouldRetry,
		onRetry,
	} = options;

	let lastError: Error;

	for (let attempt = 1; attempt <= maxAttempts; attempt++) {
		try {
			return await fn();
		} catch (error) {
			lastError = error instanceof Error ? error : new Error(String(error));

			// Se é a última tentativa ou não deve fazer retry, lança o erro
			if (attempt === maxAttempts || !shouldRetry(lastError, attempt)) {
				throw lastError;
			}

			// Calcula delay para próxima tentativa
			const delay = calculateDelay(attempt, initialDelay, backoffFactor, maxDelay);

			// Chama callback se fornecido
			if (onRetry) {
				onRetry(lastError, attempt, delay);
			}

			// Aguarda antes de tentar novamente
			await sleep(delay);
		}
	}

	// TypeScript guard - nunca deveria chegar aqui
	throw lastError!;
}

/**
 * Decorator para adicionar retry a métodos de classe
 *
 * @example
 * ```typescript
 * class MyService {
 *   @Retry({ maxAttempts: 3 })
 *   async fetchData() {
 *     return await fetch('...');
 *   }
 * }
 * ```
 */
export function Retry(options: RetryOptions = {}) {
	return function (
		target: unknown,
		propertyKey: string,
		descriptor: PropertyDescriptor,
	) {
		const originalMethod = descriptor.value;

		descriptor.value = async function (...args: unknown[]) {
			return withRetry(() => originalMethod.apply(this, args), options);
		};

		return descriptor;
	};
}
