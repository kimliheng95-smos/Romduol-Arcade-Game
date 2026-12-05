import type { Action, BaseGame, GameHost } from './base-game';

export type GameId = 'mario' | 'contra' | 'tank' | 'pacman' | 'snake';

export interface GameInfo {
  id: GameId;
  title: string;
  titleKm: string;
  icon: string;
  color: string;
  accent: string;
  genre: string;
  tagline: string;
  taglineKm: string;
  howTo: string;
  controls: { keys: string; action: string }[];
  /** Labels of the on-screen touch buttons (mobile). Null hides the button. */
  touchA: string | null;
  touchB: string | null;
  /** Per-game labels shown in the key customizer (Khmer + English). */
  actionLabels: Partial<Record<Action, string>>;
  create: (canvas: HTMLCanvasElement, host: GameHost) => Promise<BaseGame>;
}

export const GAMES: GameInfo[] = [
  {
    id: 'mario',
    title: 'Super Mario',
    titleKm: 'ស៊ូពើម៉ារីយ៉ូ',
    icon: '🍄',
    color: '#C8577A',
    accent: '#FFD3DF',
    genre: 'Platformer',
    tagline: 'Run, jump and stomp your way to the flag.',
    taglineKm: 'រត់ លោត ជាន់សត្រូវ ទៅដល់ទង់ជ័យ',
    howTo:
      'Stomp goombas from above, bump ? blocks for coins and mushrooms, break bricks when you are Super, and reach the flag at the end. Falling into a pit costs a life.',
    controls: [
      { keys: '← →', action: 'Move' },
      { keys: 'Space / ↑ / Z', action: 'Jump (hold = higher)' },
      { keys: 'X / Shift', action: 'Run' },
    ],
    touchA: 'JUMP',
    touchB: 'RUN',
    actionLabels: {
      left: 'ដើរឆ្វេង · Walk Left',
      right: 'ដើរស្តាំ · Walk Right',
      up: 'លោត (បន្ថែម) · Jump',
      down: 'ចុះ · Down',
      a: 'លោត · Jump',
      b: 'រត់លឿន · Run',
    },
    create: async (canvas, host) => new (await import('./mario-game')).MarioGame(canvas, host),
  },
  {
    id: 'contra',
    title: 'Contra',
    titleKm: 'កុងត្រា',
    icon: '🔫',
    color: '#5B7FA6',
    accent: '#E3F0FF',
    genre: 'Run & Gun',
    tagline: 'Shoot your way through the jungle to the alien core.',
    taglineKm: 'ប្រយុទ្ធកាត់ព្រៃ ទៅបំផ្លាញស្នូលសត្រូវ',
    howTo:
      'Gun down soldiers and turrets, grab the red S capsules for the spread gun, avoid pits and bullets, and destroy the glowing core of the boss wall.',
    controls: [
      { keys: '← →', action: 'Run' },
      { keys: 'Z / Space', action: 'Jump (↓ + jump drops through platforms)' },
      { keys: 'X', action: 'Fire (hold ↑ / ↓ to aim, ↓ on ground to lie prone)' },
    ],
    touchA: 'JUMP',
    touchB: 'FIRE',
    actionLabels: {
      left: 'រត់ឆ្វេង · Run Left',
      right: 'រត់ស្តាំ · Run Right',
      up: 'តម្រង់ឡើង · Aim Up',
      down: 'ក្រាប / ចុះ · Prone / Drop',
      a: 'លោត · Jump',
      b: 'បាញ់ · Fire',
    },
    create: async (canvas, host) => new (await import('./contra-game')).ContraGame(canvas, host),
  },
  {
    id: 'tank',
    title: 'Tank 1990',
    titleKm: 'រថក្រោះ ១៩៩០',
    icon: '🛡️',
    color: '#E8A07A',
    accent: '#FFF4EA',
    genre: 'Battle City',
    tagline: 'Defend the eagle and destroy every enemy tank.',
    taglineKm: 'ការពារមូលដ្ឋាន ហើយបំផ្លាញរថក្រោះសត្រូវទាំងអស់',
    howTo:
      'Destroy all 14 enemy tanks while protecting your eagle base. Bricks can be shot away, steel is solid, water blocks tanks but not bullets.',
    controls: [
      { keys: '← ↑ ↓ →', action: 'Drive' },
      { keys: 'Space / Z / X', action: 'Fire' },
    ],
    touchA: 'FIRE',
    touchB: null,
    actionLabels: {
      left: 'បើកឆ្វេង · Drive Left',
      right: 'បើកស្តាំ · Drive Right',
      up: 'បើកឡើង · Drive Up',
      down: 'បើកចុះ · Drive Down',
      a: 'បាញ់ · Fire',
    },
    create: async (canvas, host) => new (await import('./tank-game')).TankGame(canvas, host),
  },
  {
    id: 'pacman',
    title: 'Pac-Man',
    titleKm: 'ផាក់ម៉ាន',
    icon: '🟡',
    color: '#9C84C8',
    accent: '#F3ECFF',
    genre: 'Maze',
    tagline: 'Eat every dot and outsmart the four ghosts.',
    taglineKm: 'ស៊ីគ្រាប់ទាំងអស់ ហើយគេចពីខ្មោចទាំងបួន',
    howTo:
      'Clear the maze of dots. Big power pellets let you eat the blue ghosts for bonus points. Use the side tunnel to wrap around the maze.',
    controls: [{ keys: '← ↑ ↓ → / WASD', action: 'Steer' }],
    touchA: null,
    touchB: null,
    actionLabels: {
      left: 'ទៅឆ្វេង · Move Left',
      right: 'ទៅស្តាំ · Move Right',
      up: 'ទៅលើ · Move Up',
      down: 'ទៅក្រោម · Move Down',
    },
    create: async (canvas, host) => new (await import('./pacman-game')).PacmanGame(canvas, host),
  },
  {
    id: 'snake',
    title: 'Snake',
    titleKm: 'ពស់ស៊ីផ្លែឈើ',
    icon: '🐍',
    color: '#5F9E8F',
    accent: '#E6FFF7',
    genre: 'Arcade',
    tagline: 'The Nokia classic: grow longer, never bite yourself.',
    taglineKm: 'ល្បែងបុរាណ Nokia ធំឡើង ហើយកុំខាំខ្លួនឯង',
    howTo:
      'Eat apples to grow and speed up. Hitting a wall or your own tail ends the game.',
    controls: [{ keys: '← ↑ ↓ → / WASD', action: 'Turn' }],
    touchA: null,
    touchB: null,
    actionLabels: {
      left: 'បត់ឆ្វេង · Turn Left',
      right: 'បត់ស្តាំ · Turn Right',
      up: 'បត់ឡើង · Turn Up',
      down: 'បត់ចុះ · Turn Down',
    },
    create: async (canvas, host) => new (await import('./snake-game')).SnakeGame(canvas, host),
  },
];

export function getGame(id: string | null | undefined): GameInfo | undefined {
  return GAMES.find((g) => g.id === id);
}
