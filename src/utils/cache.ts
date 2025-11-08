/**
 * Sistema de cache simples em memória
 * @module utils/cache
 */

import { logger } from "./logger";

/**
 * Entrada do cache com timestamp
 */
interface CacheEntry<T> {
	value: T;
	expiresAt: number;
}

/**
 * Configuração do cache
 */
export interface CacheConfig {
	/**
	 * TTL padrão em milissegundos (padrão: 5 minutos)
	 */
	defaultTTL?: number;

	/**
	 * Tamanho máximo do cache (padrão: 100 entradas)
	 */
	maxSize?: number;

	/**
	 * Habilitar logs de debug (padrão: false)
	 */
	debug?: boolean;
}

/**
 * Estatísticas do cache
 */
export interface CacheStats {
	hits: number;
	misses: number;
	size: number;
	hitRate: number;
}

/**
 * Cache simples em memória com TTL
 */
export class Cache<T = unknown> {
	private store: Map<string, CacheEntry<T>>;
	private config: Required<CacheConfig>;
	private hits = 0;
	private misses = 0;

	constructor(config: CacheConfig = {}) {
		this.store = new Map();
		this.config = {
			defaultTTL: config.defaultTTL ?? 5 * 60 * 1000, // 5 minutos
			maxSize: config.maxSize ?? 100,
			debug: config.debug ?? false,
		};
	}

	/**
	 * Obtém um valor do cache
	 */
	get(key: string): T | undefined {
		const entry = this.store.get(key);

		if (!entry) {
			this.misses++;
			this.log("miss", key);
			return undefined;
		}

		// Verifica se expirou
		if (Date.now() > entry.expiresAt) {
			this.store.delete(key);
			this.misses++;
			this.log("expired", key);
			return undefined;
		}

		this.hits++;
		this.log("hit", key);
		return entry.value;
	}

	/**
	 * Define um valor no cache
	 */
	set(key: string, value: T, ttl?: number): void {
		// Limpa entradas antigas se atingiu o tamanho máximo
		if (this.store.size >= this.config.maxSize) {
			this.evictOldest();
		}

		const expiresAt = Date.now() + (ttl ?? this.config.defaultTTL);
		this.store.set(key, { value, expiresAt });
		this.log("set", key, { ttl: ttl ?? this.config.defaultTTL });
	}

	/**
	 * Verifica se uma chave existe no cache (e não expirou)
	 */
	has(key: string): boolean {
		const entry = this.store.get(key);
		if (!entry) {
			return false;
		}

		// Verifica se expirou
		if (Date.now() > entry.expiresAt) {
			this.store.delete(key);
			return false;
		}

		return true;
	}

	/**
	 * Remove uma chave do cache
	 */
	delete(key: string): boolean {
		const deleted = this.store.delete(key);
		if (deleted) {
			this.log("delete", key);
		}
		return deleted;
	}

	/**
	 * Limpa todo o cache
	 */
	clear(): void {
		const size = this.store.size;
		this.store.clear();
		this.hits = 0;
		this.misses = 0;
		this.log("clear", `Cleared ${size} entries`);
	}

	/**
	 * Obtém ou define um valor (cache-aside pattern)
	 */
	async getOrSet(
		key: string,
		factory: () => Promise<T>,
		ttl?: number,
	): Promise<T> {
		// Tenta obter do cache
		const cached = this.get(key);
		if (cached !== undefined) {
			return cached;
		}

		// Se não encontrou, executa factory e armazena
		const value = await factory();
		this.set(key, value, ttl);
		return value;
	}

	/**
	 * Remove entradas expiradas
	 */
	cleanup(): number {
		const now = Date.now();
		let removed = 0;

		for (const [key, entry] of this.store.entries()) {
			if (now > entry.expiresAt) {
				this.store.delete(key);
				removed++;
			}
		}

		if (removed > 0) {
			this.log("cleanup", `Removed ${removed} expired entries`);
		}

		return removed;
	}

	/**
	 * Remove a entrada mais antiga
	 */
	private evictOldest(): void {
		// Encontra a entrada mais antiga
		let oldestKey: string | undefined;
		let oldestTime = Infinity;

		for (const [key, entry] of this.store.entries()) {
			if (entry.expiresAt < oldestTime) {
				oldestTime = entry.expiresAt;
				oldestKey = key;
			}
		}

		if (oldestKey) {
			this.store.delete(oldestKey);
			this.log("evict", oldestKey);
		}
	}

	/**
	 * Obtém estatísticas do cache
	 */
	getStats(): CacheStats {
		const total = this.hits + this.misses;
		return {
			hits: this.hits,
			misses: this.misses,
			size: this.store.size,
			hitRate: total > 0 ? this.hits / total : 0,
		};
	}

	/**
	 * Obtém tamanho atual do cache
	 */
	get size(): number {
		return this.store.size;
	}

	/**
	 * Reseta estatísticas
	 */
	resetStats(): void {
		this.hits = 0;
		this.misses = 0;
	}

	/**
	 * Log de debug
	 */
	private log(operation: string, key: string, metadata?: Record<string, unknown>): void {
		if (this.config.debug) {
			logger.debug(`Cache ${operation}: ${key}`, metadata);
		}
	}
}

/**
 * Instância global de cache para dados do Chatwoot
 */
export const chatwootCache = new Cache({
	defaultTTL: 5 * 60 * 1000, // 5 minutos
	maxSize: 100,
	debug: false,
});

/**
 * Cache específico para configurações (TTL maior)
 */
export const configCache = new Cache({
	defaultTTL: 30 * 60 * 1000, // 30 minutos
	maxSize: 50,
	debug: false,
});

/**
 * Decorator para adicionar cache a métodos
 *
 * @example
 * ```typescript
 * class MyService {
 *   @Cached({ ttl: 60000 })
 *   async fetchData(id: string) {
 *     return await fetch(`/api/data/${id}`);
 *   }
 * }
 * ```
 */
export function Cached(options: { ttl?: number; keyPrefix?: string } = {}) {
	const cache = new Cache({ defaultTTL: options.ttl });

	return function (
		target: unknown,
		propertyKey: string,
		descriptor: PropertyDescriptor,
	) {
		const originalMethod = descriptor.value;

		descriptor.value = async function (...args: unknown[]) {
			const keyPrefix = options.keyPrefix || propertyKey;
			const cacheKey = `${keyPrefix}:${JSON.stringify(args)}`;

			return cache.getOrSet(
				cacheKey,
				() => originalMethod.apply(this, args),
				options.ttl,
			);
		};

		return descriptor;
	};
}
