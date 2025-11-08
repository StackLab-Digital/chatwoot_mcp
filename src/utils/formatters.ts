/**
 * Utilitários para formatação de dados
 * @module utils/formatters
 */

import type { TextContent } from "../types/mcp";

/**
 * Formata um objeto JavaScript para JSON bonito
 */
export function formatJSON(data: unknown, indent = 2): string {
	return JSON.stringify(data, null, indent);
}

/**
 * Formata dados para resposta MCP (text content)
 */
export function formatTextResponse(data: unknown): TextContent {
	return {
		type: "text",
		text: typeof data === "string" ? data : formatJSON(data),
	};
}

/**
 * Formata uma mensagem de sucesso
 */
export function formatSuccessMessage(message: string, data?: unknown): TextContent {
	const response = data
		? `✅ ${message}\n\n${formatJSON(data)}`
		: `✅ ${message}`;

	return formatTextResponse(response);
}

/**
 * Formata uma mensagem de erro
 */
export function formatErrorMessage(error: Error | string): TextContent {
	const message = error instanceof Error ? error.message : error;
	return formatTextResponse(`❌ Erro: ${message}`);
}

/**
 * Formata um timestamp Unix para data legível
 */
export function formatTimestamp(timestamp: number): string {
	const date = new Date(timestamp * 1000);
	return date.toLocaleString("pt-BR", {
		dateStyle: "short",
		timeStyle: "short",
	});
}

/**
 * Formata duração em segundos para formato legível
 */
export function formatDuration(seconds: number): string {
	if (seconds < 60) {
		return `${seconds}s`;
	}

	const minutes = Math.floor(seconds / 60);
	const remainingSeconds = seconds % 60;

	if (minutes < 60) {
		return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
	}

	const hours = Math.floor(minutes / 60);
	const remainingMinutes = minutes % 60;

	return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

/**
 * Formata um número de telefone para exibição
 */
export function formatPhoneNumber(phone: string): string {
	// Remove todos os caracteres não numéricos exceto +
	const cleaned = phone.replace(/[^\d+]/g, "");

	// Se começa com +55 (Brasil), formata como (DD) XXXXX-XXXX
	if (cleaned.startsWith("+55")) {
		const number = cleaned.substring(3);
		if (number.length === 11) {
			return `+55 (${number.substring(0, 2)}) ${number.substring(2, 7)}-${number.substring(7)}`;
		}
	}

	return cleaned;
}

/**
 * Formata bytes para tamanho legível (KB, MB, GB)
 */
export function formatFileSize(bytes: number): string {
	if (bytes < 1024) {
		return `${bytes} B`;
	}

	const kb = bytes / 1024;
	if (kb < 1024) {
		return `${kb.toFixed(1)} KB`;
	}

	const mb = kb / 1024;
	if (mb < 1024) {
		return `${mb.toFixed(1)} MB`;
	}

	const gb = mb / 1024;
	return `${gb.toFixed(1)} GB`;
}

/**
 * Formata uma lista de itens como texto com bullets
 */
export function formatList(items: string[], bullet = "•"): string {
	return items.map((item) => `${bullet} ${item}`).join("\n");
}

/**
 * Formata um objeto como tabela markdown
 */
export function formatTable(data: Record<string, unknown>[]): string {
	if (data.length === 0) {
		return "Nenhum dado para exibir";
	}

	const keys = Object.keys(data[0]);
	const header = `| ${keys.join(" | ")} |`;
	const separator = `| ${keys.map(() => "---").join(" | ")} |`;
	const rows = data.map((row) => `| ${keys.map((key) => row[key]).join(" | ")} |`);

	return [header, separator, ...rows].join("\n");
}

/**
 * Trunca texto longo com elipse
 */
export function truncate(text: string, maxLength: number): string {
	if (text.length <= maxLength) {
		return text;
	}
	return text.substring(0, maxLength - 3) + "...";
}

/**
 * Capitaliza a primeira letra de uma string
 */
export function capitalize(str: string): string {
	return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Converte snake_case para Title Case
 */
export function snakeToTitle(str: string): string {
	return str
		.split("_")
		.map((word) => capitalize(word))
		.join(" ");
}

/**
 * Formata status de conversa em português
 */
export function formatConversationStatus(status: string): string {
	const statusMap: Record<string, string> = {
		open: "🟢 Aberta",
		resolved: "✅ Resolvida",
		pending: "🟡 Pendente",
		snoozed: "😴 Adiada",
	};
	return statusMap[status] || status;
}

/**
 * Formata prioridade de conversa
 */
export function formatPriority(priority?: string): string {
	if (!priority || priority === "none") {
		return "—";
	}

	const priorityMap: Record<string, string> = {
		urgent: "🔴 Urgente",
		high: "🟠 Alta",
		medium: "🟡 Média",
		low: "🟢 Baixa",
	};

	return priorityMap[priority] || priority;
}

/**
 * Formata URL de base removendo trailing slash
 */
export function normalizeBaseUrl(url: string): string {
	return url.replace(/\/+$/, "");
}

/**
 * Mascara token de API para exibição segura
 */
export function maskToken(token: string): string {
	if (token.length <= 8) {
		return "***";
	}
	return token.substring(0, 4) + "..." + token.substring(token.length - 4);
}
