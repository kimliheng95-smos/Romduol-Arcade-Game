import { HttpErrorResponse } from '@angular/common/http';

/** Extracts a readable error message from backend JSON or text error responses. */
export function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Cannot reach the server. Make sure the backend is running on port 8080.';
    }
    const body = error.error;
    if (typeof body === 'string' && body.trim()) {
      try {
        const parsed = JSON.parse(body) as { message?: string };
        if (parsed?.message) {
          return parsed.message;
        }
      } catch {
        return body;
      }
    }
    if (body && typeof body === 'object' && 'message' in body) {
      const msg = (body as { message?: unknown }).message;
      if (typeof msg === 'string' && msg.trim()) {
        return msg;
      }
    }
  }
  return fallback;
}
