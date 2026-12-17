export type Language = 'ru' | 'en';
export type ThemeMode = 'dark' | 'light';
export type DrawMode = 'straight' | 'curve';
export type EaselDisplayMode = 'thumbnail' | 'hold_peek' | 'paper_photo';

export type ScreenId =
  | 'HOME'
  | 'SETUP'
  | 'MATCH_CONFIG'
  | 'CRITIC_PICK'
  | 'PASS_TO_ARTIST'
  | 'ARTIST_DRAW'
  | 'EASEL_GUESS'
  | 'ROUND_RESULT'
  | 'GAME_OVER';

export interface Point {
  x: number;
  y: number;
}

export interface StraightSegment {
  start: Point;
  end: Point;
}

export interface SheetLayer {
  id: string;
  sheetNumber: number; // 1..25
  artistIndex: number;
  artistName: string;
  mode: DrawMode | 'photo';
  lines?: StraightSegment[]; // 1 or 2 straight lines
  curve?: Point[]; // 1 validated smooth curve
  photoDataUrl?: string; // Extracted transparent dark-line PNG from real paper
  photoStoredInDb?: boolean; // True when binary photo is persisted in IndexedDB
}

export interface CompletedRound {
  roundNumber: number;
  cardId: number;
  wordIndex: number; // 0..5
  criticName: string;
  guessed: boolean;
  sheetsUsed: number;
  penaltySheet: boolean;
  layers: SheetLayer[];
}

export interface DeckMemory {
  /** Card IDs already used in the current pass through the 91-card deck */
  usedCardsInPass: number[];
  /** For each card ID (0..90), word indices (0..5) already played across passes */
  usedWordsByCard: Record<number, number[]>;
}

export interface GameSettings {
  language: Language;
  theme: ThemeMode;
  easelMode: EaselDisplayMode;
  keepScreenAwake: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  surrenderPenalty: boolean; // Official rule: +1 extra sheet discarded on surrender
  defaultTotalSheets: number; // Default 25 (official), configurable on Match Config screen
  randomFirstCritic: boolean; // Pick first Art Critic randomly instead of Player 1
}

export interface GameState {
  screen: ScreenId;
  players: string[];
  currentCardId: number;
  currentWordIndex: number | null; // 0..5 once critic picks
  criticIndex: number;
  currentArtistIndex: number;
  roundNumber: number;
  totalSheets: number; // 25
  sheetsRemaining: number; // 25 -> 0
  currentLayers: SheetLayer[];
  attemptsLeft: number; // 2 per sheet
  score: number;
  history: CompletedRound[];
  lastRoundOutcome: 'guessed' | 'surrendered' | 'out_of_sheets' | null;
  hasActiveGame: boolean;
}
