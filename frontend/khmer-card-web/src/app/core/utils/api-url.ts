/**
 * Production backend origin (update this after deploying the backend to Render/Koyeb).
 */
export const PROD_API_ORIGIN = 'https://khmer-game-arena.onrender.com';

function isLocalHost(host: string): boolean {
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.')
  );
}

/** Builds backend REST URL: localhost/LAN uses :8080, hosted builds use PROD_API_ORIGIN. */
export function apiBaseUrl(): string {
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'localhost';
  if (isLocalHost(host)) {
    return `http://${host}:8080/api`;
  }
  return `${PROD_API_ORIGIN}/api`;
}
