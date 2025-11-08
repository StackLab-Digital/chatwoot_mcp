/**
 * Utilitários para validação e sanitização de dados
 * @module utils/validation
 */

/**
 * Valida se uma string é um email válido
 */
export function isValidEmail(email: string): boolean {
	const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	return emailRegex.test(email);
}

/**
 * Valida se uma string é uma URL válida
 */
export function isValidUrl(url: string): boolean {
	try {
		new URL(url);
		return true;
	} catch {
		return false;
	}
}

/**
 * Valida se uma string é um número de telefone válido (formato internacional)
 */
export function isValidPhoneNumber(phone: string): boolean {
	// Remove espaços, hífens e parênteses
	const cleaned = phone.replace(/[\s\-()]/g, "");
	// Aceita números com ou sem +, de 8 a 15 dígitos
	const phoneRegex = /^\+?[1-9]\d{7,14}$/;
	return phoneRegex.test(cleaned);
}

/**
 * Valida se uma string é um código hexadecimal de cor válido
 */
export function isValidHexColor(color: string): boolean {
	const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
	return hexRegex.test(color);
}

/**
 * Sanitiza uma string removendo caracteres potencialmente perigosos
 */
export function sanitizeString(input: string): string {
	return input
		.trim()
		.replace(/[<>]/g, "") // Remove < e >
		.replace(/[\x00-\x1F\x7F]/g, ""); // Remove caracteres de controle
}

/**
 * Sanitiza um email removendo espaços e convertendo para minúsculas
 */
export function sanitizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

/**
 * Sanitiza um número de telefone removendo caracteres não numéricos (exceto +)
 */
export function sanitizePhoneNumber(phone: string): string {
	return phone.replace(/[^\d+]/g, "");
}

/**
 * Sanitiza uma URL garantindo que tenha protocolo
 */
export function sanitizeUrl(url: string): string {
	const trimmed = url.trim();
	if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
		return `https://${trimmed}`;
	}
	return trimmed;
}

/**
 * Valida e sanitiza um objeto de custom attributes
 * Remove valores null/undefined e converte para tipos apropriados
 */
export function sanitizeCustomAttributes(
	attributes: Record<string, unknown>,
): Record<string, unknown> {
	const sanitized: Record<string, unknown> = {};

	for (const [key, value] of Object.entries(attributes)) {
		// Ignora valores null/undefined
		if (value === null || value === undefined) {
			continue;
		}

		// Sanitiza strings
		if (typeof value === "string") {
			sanitized[key] = sanitizeString(value);
		} else {
			sanitized[key] = value;
		}
	}

	return sanitized;
}

/**
 * Valida se um ID é válido (número positivo)
 */
export function isValidId(id: unknown): id is number {
	return typeof id === "number" && id > 0 && Number.isInteger(id);
}

/**
 * Valida se uma data string está no formato ISO 8601
 */
export function isValidISODate(date: string): boolean {
	const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z?$/;
	if (!isoRegex.test(date)) {
		return false;
	}

	const parsed = new Date(date);
	return !isNaN(parsed.getTime());
}

/**
 * Valida objeto verificando campos obrigatórios
 */
export function validateRequiredFields<T extends Record<string, unknown>>(
	obj: T,
	requiredFields: (keyof T)[],
): { valid: boolean; missing: string[] } {
	const missing: string[] = [];

	for (const field of requiredFields) {
		if (obj[field] === undefined || obj[field] === null || obj[field] === "") {
			missing.push(String(field));
		}
	}

	return {
		valid: missing.length === 0,
		missing,
	};
}

/**
 * Trunca uma string se exceder o tamanho máximo
 */
export function truncateString(str: string, maxLength: number, suffix = "..."): string {
	if (str.length <= maxLength) {
		return str;
	}
	return str.substring(0, maxLength - suffix.length) + suffix;
}

/**
 * Normaliza espaços em branco (remove múltiplos espaços, tabs, quebras de linha)
 */
export function normalizeWhitespace(str: string): string {
	return str.replace(/\s+/g, " ").trim();
}
