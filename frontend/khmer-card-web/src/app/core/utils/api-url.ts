/** Builds backend REST/WebSocket URLs from the current host so LAN friends work too. */
export function apiBaseUrl(): string {
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'localhost';
  return `http://${host}:8080/api`;
}

export function wsBrokerUrl(): string {
  const host =
    typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'localhost';
  return `ws://${host}:8080/ws`;
}
