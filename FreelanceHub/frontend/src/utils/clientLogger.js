const CLIENT_ERROR_KEY = 'fh_client_error_logs';

export function logClientError(context, error) {
  const entry = {
    timestamp: new Date().toISOString(),
    context,
    message: error?.response?.data?.message || error?.message || String(error),
    status: error?.response?.status || null,
  };
  try {
    const existing = JSON.parse(localStorage.getItem(CLIENT_ERROR_KEY) || '[]');
    existing.unshift(entry);
    localStorage.setItem(CLIENT_ERROR_KEY, JSON.stringify(existing.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
  if (import.meta.env.DEV) {
    console.error(`[ClientError:${context}]`, entry);
  }
}

export function getClientErrorLogs() {
  try {
    return JSON.parse(localStorage.getItem(CLIENT_ERROR_KEY) || '[]');
  } catch {
    return [];
  }
}
