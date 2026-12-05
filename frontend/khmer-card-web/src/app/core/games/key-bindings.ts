import { Action, KEY_ACTIONS } from './base-game';

export type KeyBindings = Record<Action, string>;

export const STORAGE_KEY = 'kga-keys';

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  a: 'Space',
  b: 'KeyX',
};

export const ACTION_LIST: { action: Action; label: string }[] = [
  { action: 'left', label: 'Move Left' },
  { action: 'right', label: 'Move Right' },
  { action: 'up', label: 'Move Up / Aim Up' },
  { action: 'down', label: 'Move Down / Crouch' },
  { action: 'a', label: 'Action A (Jump / Fire)' },
  { action: 'b', label: 'Action B (Run / Fire)' },
];

export function loadKeyBindings(): KeyBindings {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (!raw) {
      return { ...DEFAULT_KEY_BINDINGS };
    }
    const parsed = JSON.parse(raw) as Partial<KeyBindings>;
    return {
      left: typeof parsed.left === 'string' ? parsed.left : DEFAULT_KEY_BINDINGS.left,
      right: typeof parsed.right === 'string' ? parsed.right : DEFAULT_KEY_BINDINGS.right,
      up: typeof parsed.up === 'string' ? parsed.up : DEFAULT_KEY_BINDINGS.up,
      down: typeof parsed.down === 'string' ? parsed.down : DEFAULT_KEY_BINDINGS.down,
      a: typeof parsed.a === 'string' ? parsed.a : DEFAULT_KEY_BINDINGS.a,
      b: typeof parsed.b === 'string' ? parsed.b : DEFAULT_KEY_BINDINGS.b,
    };
  } catch {
    return { ...DEFAULT_KEY_BINDINGS };
  }
}

export function saveKeyBindings(bindings: KeyBindings): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bindings));
  }
}

/**
 * Resolves a KeyboardEvent.code to an Action.
 * Custom bindings always take priority; default secondary keys still work unless rebound.
 */
export function resolveKeyAction(code: string, bindings: KeyBindings): Action | undefined {
  for (const { action } of ACTION_LIST) {
    if (bindings[action] === code) {
      return action;
    }
  }
  const fallback = KEY_ACTIONS[code];
  if (!fallback) {
    return undefined;
  }
  // If the fallback action's default primary was changed, only allow fallback when not colliding.
  const usedCodes = new Set(Object.values(bindings));
  return usedCodes.has(code) ? undefined : fallback;
}

/** Rebinds an action to `code`, swapping with any other action that already used `code`. */
export function rebindKey(bindings: KeyBindings, action: Action, code: string): KeyBindings {
  const next: KeyBindings = { ...bindings };
  const previousCode = next[action];
  for (const { action: other } of ACTION_LIST) {
    if (other !== action && next[other] === code) {
      next[other] = previousCode;
    }
  }
  next[action] = code;
  return next;
}

const CODE_LABELS: Record<string, string> = {
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  Space: 'Space',
  ShiftLeft: 'L-Shift',
  ShiftRight: 'R-Shift',
  ControlLeft: 'L-Ctrl',
  ControlRight: 'R-Ctrl',
  AltLeft: 'L-Alt',
  AltRight: 'R-Alt',
  Enter: 'Enter',
};

export function formatKeyCode(code: string): string {
  if (CODE_LABELS[code]) {
    return CODE_LABELS[code];
  }
  if (code.startsWith('Key')) {
    return code.slice(3);
  }
  if (code.startsWith('Digit')) {
    return code.slice(5);
  }
  return code;
}
