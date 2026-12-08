export interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

export function api<T = unknown>(path: string, options?: ApiOptions): Promise<T>;
