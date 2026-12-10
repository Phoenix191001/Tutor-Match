import type { ErrorCode } from '@/lib/types';

export class ApiError extends Error {
  code: ErrorCode;
  status: number;
  constructor(message: string, code: ErrorCode, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** Client-side helper: unwraps { data } and throws ApiError on { error }. */
export async function api<T>(
  url: string,
  init: Omit<RequestInit, 'body'> & { json?: unknown } = {},
): Promise<T> {
  const { json, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      method: rest.method ?? (json !== undefined ? 'POST' : 'GET'),
      headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new ApiError('Network problem. Check your connection and try again.', 'server', 0);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body || body.error) {
    const err = body?.error;
    throw new ApiError(err?.message ?? 'Something went wrong.', err?.code ?? 'server', res.status);
  }
  return body.data as T;
}
