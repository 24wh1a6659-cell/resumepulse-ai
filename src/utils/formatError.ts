function unwrapNestedMessage(value: unknown, depth = 0): string | null {
  if (depth > 3 || value === null || value === undefined) return null;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || trimmed === '[object Object]') return null;
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        const inner = unwrapNestedMessage(parsed, depth + 1);
        if (inner) return inner;
      } catch {
        // Return original string if not valid JSON
      }
    }
    return trimmed;
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.message === 'string' && record.message.trim() && record.message !== '[object Object]') {
      return record.message.trim();
    }
    if ('error' in record && record.error !== undefined) {
      const nested = unwrapNestedMessage(record.error, depth + 1);
      if (nested) return nested;
    }
  }

  return null;
}

export function formatErrorMessage(
  err: unknown,
  fallback = 'An unexpected error occurred.'
): string {
  console.error('ResumePulse error:', err);

  if (err instanceof Error) {
    const msg = unwrapNestedMessage(err.message);
    if (msg) {
      return msg;
    }
    if ('cause' in err && err.cause !== undefined) {
      return formatErrorMessage(err.cause, fallback);
    }
    return fallback;
  }

  if (typeof err === 'string') {
    return unwrapNestedMessage(err) || fallback;
  }

  if (err !== null && err !== undefined) {
    const nested = unwrapNestedMessage(err);
    if (nested) return nested;
    try {
      const serialized = JSON.stringify(err);
      if (serialized && serialized !== '{}' && serialized !== 'null') {
        return serialized;
      }
    } catch {
      // Ignore circular serialization errors
    }
  }

  return fallback;
}
