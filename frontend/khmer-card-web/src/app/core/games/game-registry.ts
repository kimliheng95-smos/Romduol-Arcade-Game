import type { Action, BaseGame, GameHost } from './base-game';

export type GameId =
  | 'mario'
  | 'contra'
  | 'tank'
  | 'pacman'
  | 'snake'
  | 'tetris'
  | 'bomberman'
  | 'galaga'
  | 'arkanoid'
  | 'flappy';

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
    color: '#7A1C24',
    accent: '#FFD3D9',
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
    color: '#162447',
    accent: '#BAE6FD',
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
    color: '#2E2A1B',
    accent: '#FDE68A',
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
    color: '#1B1464',
    accent: '#FEF08A',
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
    color: '#0D3B26',
    accent: '#A7F3D0',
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
  {
    id: 'tetris',
    title: 'Tetris',
    titleKm: 'តេទ្រីស',
    icon: '🧱',
    color: '#1E1B4B',
    accent: '#C7D2FE',
    genre: 'Puzzle',
    tagline: 'Rotate falling blocks and clear lines before the stack tops out.',
    taglineKm: 'បង្វិលដុំឥដ្ឋធ្លាក់ចុះ ដើម្បីបំពេញជួរឲ្យបាត់',
    howTo:
      'Move blocks left/right, rotate with Up/B, hold Down to soft-drop, or press A/Space to hard-drop instantly.',
    controls: [
      { keys: '← →', action: 'Move' },
      { keys: '↑ / X', action: 'Rotate' },
      { keys: 'Space', action: 'Hard Drop' },
    ],
    touchA: 'DROP',
    touchB: 'ROTATE',
    actionLabels: {
      left: 'រំកិលឆ្វេង · Move Left',
      right: 'រំកិលស្តាំ · Move Right',
      up: 'បង្វិល · Rotate',
      down: 'ទម្លាក់លឿន · Soft Drop',
      a: 'ទម្លាក់ភ្លាម · Hard Drop',
      b: 'បង្វិល · Rotate',
    },
    create: async (canvas, host) => new (await import('./tetris-game')).TetrisGame(canvas, host),
  },
  {
    id: 'bomberman',
    title: 'Bomberman',
    titleKm: 'បំផ្ទុះគ្រាប់បែក',
    icon: '💣',
    color: '#4A1D18',
    accent: '#FECACA',
    genre: 'Maze Action',
    tagline: 'Plant bombs, blast brick walls and clear every monster.',
    taglineKm: 'ដាក់គ្រាប់បែក បំផ្ទុះជញ្ជាំង និងកម្ចាត់សត្វចម្លែក',
    howTo:
      'Drop bombs to break brown bricks and defeat all 5 monsters, then step onto the hidden exit door.',
    controls: [
      { keys: '← ↑ ↓ →', action: 'Move' },
      { keys: 'Space / X', action: 'Drop Bomb' },
    ],
    touchA: 'BOMB',
    touchB: null,
    actionLabels: {
      left: 'ដើរឆ្វេង · Walk Left',
      right: 'ដើរស្តាំ · Walk Right',
      up: 'ដើរឡើង · Walk Up',
      down: 'ដើរចុះ · Walk Down',
      a: 'ដាក់គ្រាប់បែក · Bomb',
    },
    create: async (canvas, host) => new (await import('./bomberman-game')).BombermanGame(canvas, host),
  },
  {
    id: 'galaga',
    title: 'Galaga',
    titleKm: 'បាញ់យន្តហោះអវកាស',
    icon: '🚀',
    color: '#0B1033',
    accent: '#BFDBFE',
    genre: 'Space Shooter',
    tagline: 'Blast diving alien waves across 3 retro space stages.',
    taglineKm: 'បាញ់កម្ចាត់ហ្វូងយន្តហោះអវកាសសត្រូវទាំង ៣ ជុំ',
    howTo:
      'Move left and right to dodge diving alien bugs and enemy lasers while clearing all 3 waves.',
    controls: [
      { keys: '← →', action: 'Move Ship' },
      { keys: 'Space / X', action: 'Fire Laser' },
    ],
    touchA: 'FIRE',
    touchB: null,
    actionLabels: {
      left: 'ហោះឆ្វេង · Move Left',
      right: 'ហោះស្តាំ · Move Right',
      a: 'បាញ់ឡាស៊ែរ · Fire',
    },
    create: async (canvas, host) => new (await import('./galaga-game')).GalagaGame(canvas, host),
  },
  {
    id: 'arkanoid',
    title: 'Brick Breaker',
    titleKm: 'វាយបំបែកឥដ្ឋ',
    icon: '🏓',
    color: '#3B193D',
    accent: '#FBCFE8',
    genre: 'Arcade',
    tagline: 'Bounce the energy ball and shatter every colored brick.',
    taglineKm: 'ទប់បាល់លោត ដើម្បីវាយបំបែកដុំឥដ្ឋពណ៌ទាំងអស់',
    howTo:
      'Press Jump/Fire to launch the ball, then slide the paddle to keep it bouncing until every brick is gone.',
    controls: [
      { keys: '← →', action: 'Move Paddle' },
      { keys: 'Space / X', action: 'Launch Ball' },
    ],
    touchA: 'LAUNCH',
    touchB: null,
    actionLabels: {
      left: 'រំកិលឆ្វេង · Paddle Left',
      right: 'រំកិលស្តាំ · Paddle Right',
      a: 'បញ្ចេញបាល់ · Launch',
    },
    create: async (canvas, host) => new (await import('./arkanoid-game')).ArkanoidGame(canvas, host),
  },
  {
    id: 'flappy',
    title: 'Flappy Bird',
    titleKm: 'បក្សីហោះ',
    icon: '🐤',
    color: '#0F3D3E',
    accent: '#99F6E4',
    genre: 'Endless',
    tagline: 'Tap to flap through green pipes and chase a new high score.',
    taglineKm: 'ចុចលោតហោះកាត់បំពង់បៃតង កុំឲ្យប៉ះដី ឬបំពង់',
    howTo: 'Press Jump or Up to flap your wings and fly cleanly through the gaps between pipes.',
    controls: [{ keys: 'Space / ↑', action: 'Flap Wings' }],
    touchA: 'FLAP',
    touchB: null,
    actionLabels: {
      up: 'ហោះឡើង · Flap',
      a: 'ហោះឡើង · Flap',
    },
    create: async (canvas, host) => new (await import('./flappy-game')).FlappyGame(canvas, host),
  },
];

export function getGame(id: string | null | undefined): GameInfo | undefined {
  return GAMES.find((g) => g.id === id);
}
