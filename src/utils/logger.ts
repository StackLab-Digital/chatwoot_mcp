/**
 * Sistema de logging estruturado
 * @module utils/logger
 */

/**
 * Níveis de log disponíveis
 */
export enum LogLevel {
	DEBUG = 0,
	INFO = 1,
	WARN = 2,
	ERROR = 3,
}

/**
 * Metadados adicionais do log
 */
export interface LogMetadata {
	[key: string]: unknown;
}

/**
 * Entrada de log estruturada
 */
export interface LogEntry {
	level: LogLevel;
	message: string;
	timestamp: string;
	metadata?: LogMetadata;
	error?: {
		name: string;
		message: string;
		stack?: string;
	};
}

/**
 * Configuração do logger
 */
export interface LoggerConfig {
	/**
	 * Nível mínimo de log (padrão: INFO)
	 */
	minLevel?: LogLevel;

	/**
	 * Prefixo para todas as mensagens (padrão: '[Chatwoot MCP]')
	 */
	prefix?: string;

	/**
	 * Habilitar output colorido no console (padrão: true)
	 */
	colors?: boolean;

	/**
	 * Incluir timestamp nas mensagens (padrão: true)
	 */
	includeTimestamp?: boolean;

	/**
	 * Formato de timestamp (padrão: ISO)
	 */
	timestampFormat?: "ISO" | "locale";
}

/**
 * Logger estruturado para o Chatwoot MCP Server
 */
export class Logger {
	private config: Required<LoggerConfig>;

	constructor(config: LoggerConfig = {}) {
		this.config = {
			minLevel: config.minLevel ?? LogLevel.INFO,
			prefix: config.prefix ?? "[Chatwoot MCP]",
			colors: config.colors ?? true,
			includeTimestamp: config.includeTimestamp ?? true,
			timestampFormat: config.timestampFormat ?? "ISO",
		};
	}

	/**
	 * Define o nível mínimo de log
	 */
	setLevel(level: LogLevel): void {
		this.config.minLevel = level;
	}

	/**
	 * Loga mensagem de debug
	 */
	debug(message: string, metadata?: LogMetadata): void {
		this.log(LogLevel.DEBUG, message, metadata);
	}

	/**
	 * Loga mensagem informativa
	 */
	info(message: string, metadata?: LogMetadata): void {
		this.log(LogLevel.INFO, message, metadata);
	}

	/**
	 * Loga mensagem de aviso
	 */
	warn(message: string, metadata?: LogMetadata): void {
		this.log(LogLevel.WARN, message, metadata);
	}

	/**
	 * Loga mensagem de erro
	 */
	error(message: string, error?: Error, metadata?: LogMetadata): void {
		const entry: LogEntry = {
			level: LogLevel.ERROR,
			message,
			timestamp: this.getTimestamp(),
			metadata,
		};

		if (error) {
			entry.error = {
				name: error.name,
				message: error.message,
				stack: error.stack,
			};
		}

		this.writeLog(entry);
	}

	/**
	 * Loga entrada estruturada
	 */
	private log(level: LogLevel, message: string, metadata?: LogMetadata): void {
		if (level < this.config.minLevel) {
			return;
		}

		const entry: LogEntry = {
			level,
			message,
			timestamp: this.getTimestamp(),
			metadata,
		};

		this.writeLog(entry);
	}

	/**
	 * Escreve log no console
	 */
	private writeLog(entry: LogEntry): void {
		const levelName = LogLevel[entry.level];
		const color = this.getColor(entry.level);
		const reset = "\x1b[0m";

		let output = "";

		// Prefixo
		if (this.config.prefix) {
			output += `${this.config.prefix} `;
		}

		// Timestamp
		if (this.config.includeTimestamp) {
			output += `[${entry.timestamp}] `;
		}

		// Nível
		const levelText = this.config.colors ? `${color}${levelName}${reset}` : levelName;
		output += `${levelText}: `;

		// Mensagem
		output += entry.message;

		// Metadata
		if (entry.metadata && Object.keys(entry.metadata).length > 0) {
			output += `\n  Metadata: ${JSON.stringify(entry.metadata, null, 2)}`;
		}

		// Erro
		if (entry.error) {
			output += `\n  Error: ${entry.error.name}: ${entry.error.message}`;
			if (entry.error.stack) {
				output += `\n  Stack: ${entry.error.stack}`;
			}
		}

		// Escreve no console apropriado
		const consoleMethod = this.getConsoleMethod(entry.level);
		consoleMethod(output);
	}

	/**
	 * Obtém timestamp formatado
	 */
	private getTimestamp(): string {
		const now = new Date();

		if (this.config.timestampFormat === "locale") {
			return now.toLocaleString("pt-BR");
		}

		return now.toISOString();
	}

	/**
	 * Obtém cor ANSI para o nível de log
	 */
	private getColor(level: LogLevel): string {
		switch (level) {
			case LogLevel.DEBUG:
				return "\x1b[36m"; // Cyan
			case LogLevel.INFO:
				return "\x1b[32m"; // Green
			case LogLevel.WARN:
				return "\x1b[33m"; // Yellow
			case LogLevel.ERROR:
				return "\x1b[31m"; // Red
			default:
				return "\x1b[0m"; // Reset
		}
	}

	/**
	 * Obtém método do console apropriado
	 */
	private getConsoleMethod(level: LogLevel): (...args: unknown[]) => void {
		switch (level) {
			case LogLevel.DEBUG:
				return console.debug;
			case LogLevel.INFO:
				return console.info;
			case LogLevel.WARN:
				return console.warn;
			case LogLevel.ERROR:
				return console.error;
			default:
				return console.log;
		}
	}

	/**
	 * Cria um child logger com prefixo adicional
	 */
	child(prefix: string): Logger {
		return new Logger({
			...this.config,
			prefix: `${this.config.prefix}${prefix}`,
		});
	}
}

/**
 * Instância global do logger
 */
export const logger = new Logger();

/**
 * Helper para criar logger com contexto específico
 */
export function createLogger(context: string, config?: LoggerConfig): Logger {
	return new Logger({
		...config,
		prefix: `[Chatwoot MCP:${context}]`,
	});
}
