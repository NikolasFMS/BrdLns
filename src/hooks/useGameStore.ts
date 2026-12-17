import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CompletedRound,
  DeckMemory,
  GameSettings,
  GameState,
  Language,
  ScreenId,
  SheetLayer,
} from '../types/game';
import { prunePhotoImageCache } from '../utils/canvasRenderer';
import {
  createEmptyDeckMemory,
  drawNextCard,
  getAvailableWordsForCard,
  markCardSeenInPass,
  markWordPlayed,
} from '../utils/deckMemory';
import { hapticsEngine } from '../utils/haptics';
import {
  loadSheetPhotos,
  pruneUnusedSheetPhotos,
  saveSheetPhoto,
} from '../utils/photoStorage';
import { safeReinstallBroadLinesApp } from '../utils/pwaSafeReinstall';
import { soundEngine } from '../utils/sound';
import { useWakeLock } from './useWakeLock';

const GAME_STORAGE_KEY = 'broad_lines_game_state_v2';
const SETTINGS_STORAGE_KEY = 'broad_lines_settings_v2';
const DECK_MEMORY_STORAGE_KEY = 'broad_lines_deck_memory_v1';
const REINSTALL_RESTORE_KEY = 'broad_lines_restore_screen_v1';
const TOTAL_SHEETS = 25;

const DEFAULT_SETTINGS: GameSettings = {
  language: 'ru',
  theme: 'dark',
  easelMode: 'thumbnail',
  keepScreenAwake: true,
  soundEnabled: true,
  hapticsEnabled: true,
  surrenderPenalty: true,
  defaultTotalSheets: TOTAL_SHEETS,
  randomFirstCritic: false,
};

function stripPhotosForLocalStorage(state: GameState): GameState {
  const stripLayer = (layer: SheetLayer): SheetLayer => {
    if (layer.mode === 'photo' && (layer.photoDataUrl || layer.photoStoredInDb)) {
      const { photoDataUrl: _omit, ...rest } = layer;
      return { ...rest, photoStoredInDb: true };
    }
    return layer;
  };

  return {
    ...state,
    currentLayers: state.currentLayers.map(stripLayer),
    history: state.history.map((r) => ({
      ...r,
      layers: r.layers.map(stripLayer),
    })),
  };
}

function collectPhotoLayerIds(state: GameState): string[] {
  const ids: string[] = [];
  for (const layer of state.currentLayers) {
    if (layer.mode === 'photo' && layer.photoStoredInDb && !layer.photoDataUrl) {
      ids.push(layer.id);
    }
  }
  for (const round of state.history) {
    for (const layer of round.layers) {
      if (layer.mode === 'photo' && layer.photoStoredInDb && !layer.photoDataUrl) {
        ids.push(layer.id);
      }
    }
  }
  return ids;
}

function loadDeckMemory(): DeckMemory {
  try {
    const raw = localStorage.getItem(DECK_MEMORY_STORAGE_KEY);
    if (!raw) return createEmptyDeckMemory();
    const parsed = JSON.parse(raw) as Partial<DeckMemory>;
    return {
      usedCardsInPass: Array.isArray(parsed.usedCardsInPass) ? parsed.usedCardsInPass : [],
      usedWordsByCard:
        parsed.usedWordsByCard && typeof parsed.usedWordsByCard === 'object'
          ? parsed.usedWordsByCard
          : {},
    };
  } catch {
    return createEmptyDeckMemory();
  }
}

function createInitialGameState(initialCardId: number): GameState {
  return {
    screen: 'HOME',
    players: ['Игрок 1', 'Игрок 2', 'Игрок 3', 'Игрок 4'],
    currentCardId: initialCardId,
    currentWordIndex: null,
    criticIndex: 0,
    currentArtistIndex: 1,
    roundNumber: 1,
    totalSheets: TOTAL_SHEETS,
    sheetsRemaining: TOTAL_SHEETS,
    currentLayers: [],
    attemptsLeft: 2,
    score: 0,
    history: [],
    lastRoundOutcome: null,
    hasActiveGame: false,
  };
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadGameState(deckMemory: DeckMemory): GameState {
  const drawn = drawNextCard(deckMemory);
  try {
    const raw = localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return createInitialGameState(drawn.cardId);
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const fallback = createInitialGameState(drawn.cardId);

    // If reloading via the safe Reinstall button, restore the exact active screen seamlessly
    let shouldRestoreExactScreen = false;
    try {
      if (sessionStorage.getItem(REINSTALL_RESTORE_KEY) === '1') {
        sessionStorage.removeItem(REINSTALL_RESTORE_KEY);
        shouldRestoreExactScreen = true;
      }
    } catch {
      // ignore sessionStorage errors
    }

    const isFinishedSavedGame =
      parsed.screen === 'GAME_OVER' ||
      (typeof parsed.sheetsRemaining === 'number' && parsed.sheetsRemaining <= 0);

    const restoredHasActiveGame = isFinishedSavedGame ? false : Boolean(parsed.hasActiveGame);

    const restoredScreen: ScreenId =
      shouldRestoreExactScreen && parsed.screen
        ? parsed.screen
        : restoredHasActiveGame
        ? 'HOME'
        : fallback.screen;

    return {
      ...fallback,
      ...parsed,
      hasActiveGame: restoredHasActiveGame,
      screen: restoredScreen,
    };
  } catch {
    return createInitialGameState(drawn.cardId);
  }
}

function getSavedActiveScreen(): ScreenId {
  try {
    const raw = localStorage.getItem(GAME_STORAGE_KEY);
    if (!raw) return 'CRITIC_PICK';
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (
      parsed.hasActiveGame &&
      parsed.screen &&
      parsed.screen !== 'HOME' &&
      parsed.screen !== 'SETUP' &&
      parsed.screen !== 'MATCH_CONFIG' &&
      parsed.screen !== 'GAME_OVER'
    ) {
      return parsed.screen;
    }
    return 'CRITIC_PICK';
  } catch {
    return 'CRITIC_PICK';
  }
}

function getNextArtistIndex(currentArtistIndex: number, criticIndex: number, playerCount: number): number {
  let next = (currentArtistIndex + 1) % playerCount;
  if (next === criticIndex) {
    next = (next + 1) % playerCount;
  }
  return next;
}

export function useGameStore() {
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [deckMemory, setDeckMemory] = useState<DeckMemory>(loadDeckMemory);
  const [game, setGame] = useState<GameState>(() => loadGameState(loadDeckMemory()));
  const [resumeScreen, setResumeScreen] = useState<ScreenId>(getSavedActiveScreen);
  const bypassReloadGuardRef = useRef(false);

  // Keep screen awake whenever enabled (ON by default)
  useWakeLock(settings.keepScreenAwake);

  // Hydrate any IndexedDB-backed photo layers once on initial mount
  useEffect(() => {
    const missingIds = collectPhotoLayerIds(game);
    if (missingIds.length === 0) return;

    let cancelled = false;
    loadSheetPhotos(missingIds).then((photoMap) => {
      if (cancelled || Object.keys(photoMap).length === 0) return;
      setGame((prev) => ({
        ...prev,
        currentLayers: prev.currentLayers.map((layer) =>
          photoMap[layer.id] ? { ...layer, photoDataUrl: photoMap[layer.id] } : layer
        ),
        history: prev.history.map((round) => ({
          ...round,
          layers: round.layers.map((layer) =>
            photoMap[layer.id] ? { ...layer, photoDataUrl: photoMap[layer.id] } : layer
          ),
        })),
      }));
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Accidental reload / close protection during an active match
  useEffect(() => {
    const inActiveMatch =
      game.hasActiveGame &&
      game.screen !== 'HOME' &&
      game.screen !== 'SETUP' &&
      game.screen !== 'MATCH_CONFIG' &&
      game.screen !== 'GAME_OVER';

    if (!inActiveMatch) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (bypassReloadGuardRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [game.hasActiveGame, game.screen]);

  // Sync audio, haptics, theme, and document lang
  useEffect(() => {
    soundEngine.enabled = settings.soundEnabled;
    hapticsEngine.enabled = settings.hapticsEnabled;

    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.lang = settings.language;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', settings.theme === 'dark' ? '#131A1E' : '#EFEBE2');
    }

    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore quota errors
    }
  }, [settings]);

  // Persist Deck Memory independently across matches
  useEffect(() => {
    try {
      localStorage.setItem(DECK_MEMORY_STORAGE_KEY, JSON.stringify(deckMemory));
    } catch {
      // ignore quota errors
    }
  }, [deckMemory]);

  // Persist lightweight game state to localStorage (photo blobs live safely in IndexedDB)
  useEffect(() => {
    const isActivePlayScreen =
      game.hasActiveGame &&
      game.screen !== 'HOME' &&
      game.screen !== 'SETUP' &&
      game.screen !== 'MATCH_CONFIG' &&
      game.screen !== 'GAME_OVER';

    if (isActivePlayScreen) {
      setResumeScreen(game.screen);
    }

    try {
      const stripped = stripPhotosForLocalStorage({
        ...game,
        screen:
          (game.screen === 'HOME' || game.screen === 'SETUP' || game.screen === 'MATCH_CONFIG') &&
          game.hasActiveGame
            ? resumeScreen
            : game.screen,
      });
      localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(stripped));
    } catch {
      // ignore quota errors
    }
  }, [game, resumeScreen]);

  const reinstallApp = useCallback(async () => {
    try {
      // Flush all current state explicitly before reloading
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      localStorage.setItem(DECK_MEMORY_STORAGE_KEY, JSON.stringify(deckMemory));
      const stripped = stripPhotosForLocalStorage({
        ...game,
        screen: game.screen === 'HOME' && game.hasActiveGame ? resumeScreen : game.screen,
      });
      localStorage.setItem(GAME_STORAGE_KEY, JSON.stringify(stripped));
      sessionStorage.setItem(REINSTALL_RESTORE_KEY, '1');
    } catch {
      // ignore storage quota errors
    }
    bypassReloadGuardRef.current = true;
    await safeReinstallBroadLinesApp();
  }, [settings, deckMemory, game, resumeScreen]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleLanguage = useCallback(() => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setSettings((prev) => {
      const nextLang: Language = prev.language === 'ru' ? 'en' : 'ru';
      return { ...prev, language: nextLang };
    });
  }, []);

  const resetDeckMemory = useCallback(() => {
    soundEngine.playTap();
    hapticsEngine.commit();
    setDeckMemory(createEmptyDeckMemory());
  }, []);

  const goToSetup = useCallback(() => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setGame((prev) => ({
      ...prev,
      hasActiveGame:
        prev.screen === 'GAME_OVER' || prev.sheetsRemaining <= 0 ? false : prev.hasActiveGame,
      screen: 'SETUP',
    }));
  }, []);

  const goToMatchConfig = useCallback(
    (rawPlayers: string[]) => {
      soundEngine.playTap();
      hapticsEngine.tap();
      const cleanedPlayers = rawPlayers.map(
        (name, idx) =>
          name.trim() || `${settings.language === 'ru' ? 'Игрок' : 'Player'} ${idx + 1}`
      );
      setGame((prev) => ({
        ...prev,
        players: cleanedPlayers,
        screen: 'MATCH_CONFIG',
      }));
    },
    [settings.language]
  );

  const goHome = useCallback(() => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setGame((prev) => {
      const isMatchFinished =
        prev.screen === 'GAME_OVER' ||
        (prev.screen === 'ROUND_RESULT' && prev.sheetsRemaining <= 0) ||
        !prev.hasActiveGame;

      if (isMatchFinished) {
        // Exiting from the victory/results screen never saves a resumable game
        prunePhotoImageCache();
        pruneUnusedSheetPhotos(new Set()).catch(() => {});
        return {
          ...prev,
          screen: 'HOME',
          hasActiveGame: false,
          currentLayers: [],
          history: [],
          lastRoundOutcome: null,
        };
      }

      return { ...prev, screen: 'HOME' };
    });
  }, []);

  const continueActiveGame = useCallback(() => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setGame((prev) => ({
      ...prev,
      screen: prev.hasActiveGame && prev.sheetsRemaining > 0 ? resumeScreen : 'SETUP',
    }));
  }, [resumeScreen]);

  const discardActiveGame = useCallback(() => {
    soundEngine.playErase();
    hapticsEngine.commit();
    prunePhotoImageCache();
    pruneUnusedSheetPhotos(new Set()).catch(() => {});
    setResumeScreen('CRITIC_PICK');
    setGame((prev) => ({
      ...prev,
      screen: 'HOME',
      hasActiveGame: false,
      currentLayers: [],
      history: [],
      lastRoundOutcome: null,
      score: 0,
      roundNumber: 1,
      sheetsRemaining: prev.totalSheets,
      attemptsLeft: 2,
      currentWordIndex: null,
    }));
  }, []);

  const startNewGame = useCallback(
    (
      rawPlayers?: string[],
      options?: { totalSheets?: number; randomFirstCritic?: boolean }
    ) => {
      soundEngine.playSuccess();
      hapticsEngine.commit();

      // Clear decoded photo cache & orphaned IndexedDB blobs from previous matches
      prunePhotoImageCache();
      pruneUnusedSheetPhotos(new Set()).catch(() => {});

      const sourcePlayers = rawPlayers && rawPlayers.length >= 3 ? rawPlayers : game.players;
      const cleanedPlayers = sourcePlayers.map(
        (name, idx) =>
          name.trim() || `${settings.language === 'ru' ? 'Игрок' : 'Player'} ${idx + 1}`
      );

      const sheetsCount = options?.totalSheets ?? settings.defaultTotalSheets ?? TOTAL_SHEETS;
      const useRandomCritic = options?.randomFirstCritic ?? settings.randomFirstCritic;
      const initialCritic = useRandomCritic
        ? Math.floor(Math.random() * cleanedPlayers.length)
        : 0;

      // Draw from persistent deck memory so previously seen cards/words do NOT repeat across matches!
      const { cardId, nextMemory } = drawNextCard(deckMemory);
      setDeckMemory(nextMemory);

      setGame({
        screen: 'CRITIC_PICK',
        players: cleanedPlayers,
        currentCardId: cardId,
        currentWordIndex: null,
        criticIndex: initialCritic,
        currentArtistIndex: (initialCritic + 1) % cleanedPlayers.length,
        roundNumber: 1,
        totalSheets: sheetsCount,
        sheetsRemaining: sheetsCount,
        currentLayers: [],
        attemptsLeft: 2,
        score: 0,
        history: [],
        lastRoundOutcome: null,
        hasActiveGame: true,
      });
    },
    [
      settings.language,
      settings.defaultTotalSheets,
      settings.randomFirstCritic,
      deckMemory,
      game.players,
    ]
  );

  const pickWordNumber = useCallback((wordIndex: number) => {
    soundEngine.playTap();
    hapticsEngine.commit();
    setGame((prev) => ({
      ...prev,
      currentWordIndex: wordIndex,
      currentArtistIndex: (prev.criticIndex + 1) % prev.players.length,
      screen: 'PASS_TO_ARTIST',
    }));
  }, []);

  /**
   * Replaces the active secret word on the current card (only allowed before any sheets are placed).
   */
  const replaceCurrentWord = useCallback((newWordIndex: number) => {
    soundEngine.playTap();
    hapticsEngine.commit();
    setGame((prev) => {
      if (prev.currentLayers.length > 0) return prev;
      return {
        ...prev,
        currentWordIndex: newWordIndex,
      };
    });
  }, []);

  /**
   * Replaces the current card with a fresh unused card from the deck.
   * Marks the skipped card as seen in the current pass so it will not immediately repeat.
   */
  const replaceCurrentCard = useCallback(() => {
    if (game.screen === 'ARTIST_DRAW' && game.currentLayers.length > 0) return;

    soundEngine.playTap();
    hapticsEngine.commit();

    const memoryWithSkipped = markCardSeenInPass(deckMemory, game.currentCardId);
    const { cardId: nextCardId, nextMemory } = drawNextCard(memoryWithSkipped, game.currentCardId);
    setDeckMemory(nextMemory);

    setGame((prev) => {
      if (prev.screen === 'CRITIC_PICK') {
        return {
          ...prev,
          currentCardId: nextCardId,
          currentWordIndex: null,
        };
      }
      if (prev.currentLayers.length > 0) return prev;

      const available = getAvailableWordsForCard(nextMemory, nextCardId);
      const preferred =
        prev.currentWordIndex !== null && available.includes(prev.currentWordIndex)
          ? prev.currentWordIndex
          : available[0] ?? 0;

      return {
        ...prev,
        currentCardId: nextCardId,
        currentWordIndex: preferred,
      };
    });
  }, [deckMemory, game.currentCardId, game.screen, game.currentLayers.length]);

  const artistReady = useCallback(() => {
    soundEngine.playTap();
    hapticsEngine.commit();
    setGame((prev) => ({
      ...prev,
      screen: 'ARTIST_DRAW',
    }));
  }, []);

  const commitSheetToEasel = useCallback(
    (layerData: Omit<SheetLayer, 'id' | 'sheetNumber' | 'artistIndex' | 'artistName'>) => {
      // Note: sheet snap audio & haptics fire right inside EaselCanvas in sync with the drop animation!
      setGame((prev) => {
        const sheetNumber = prev.totalSheets - prev.sheetsRemaining + 1;
        const layerId = `r${prev.roundNumber}_s${sheetNumber}_${Date.now()}`;

        if (layerData.mode === 'photo' && layerData.photoDataUrl) {
          saveSheetPhoto(layerId, layerData.photoDataUrl).catch(() => {});
        }

        const newLayer: SheetLayer = {
          ...layerData,
          id: layerId,
          sheetNumber,
          artistIndex: prev.currentArtistIndex,
          artistName: prev.players[prev.currentArtistIndex],
          photoStoredInDb: layerData.mode === 'photo' ? true : undefined,
        };

        return {
          ...prev,
          currentLayers: [...prev.currentLayers, newLayer],
          sheetsRemaining: Math.max(0, prev.sheetsRemaining - 1),
          attemptsLeft: 2,
          screen: 'EASEL_GUESS',
        };
      });
    },
    []
  );

  const toggleAttempt = useCallback((nextAttemptsLeft: number) => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setGame((prev) => ({
      ...prev,
      attemptsLeft: nextAttemptsLeft,
    }));
  }, []);

  const passToNextArtist = useCallback(() => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setGame((prev) => {
      if (prev.sheetsRemaining <= 0) return prev;
      const nextArtist = getNextArtistIndex(
        prev.currentArtistIndex,
        prev.criticIndex,
        prev.players.length
      );
      return {
        ...prev,
        currentArtistIndex: nextArtist,
        screen: 'PASS_TO_ARTIST',
      };
    });
  }, []);

  const markGuessed = useCallback(() => {
    soundEngine.playSuccess();
    hapticsEngine.success();

    const playedCardId = game.currentCardId;
    const playedWordIndex = game.currentWordIndex ?? 0;
    setDeckMemory((prev) => markWordPlayed(prev, playedCardId, playedWordIndex));

    setGame((prev) => {
      const completed: CompletedRound = {
        roundNumber: prev.roundNumber,
        cardId: prev.currentCardId,
        wordIndex: prev.currentWordIndex ?? 0,
        criticName: prev.players[prev.criticIndex],
        guessed: true,
        sheetsUsed: prev.currentLayers.length,
        penaltySheet: false,
        layers: prev.currentLayers,
      };

      const gameEnded = prev.sheetsRemaining <= 0;
      return {
        ...prev,
        score: prev.score + 1,
        history: [...prev.history, completed],
        lastRoundOutcome: 'guessed',
        hasActiveGame: !gameEnded,
        screen: 'ROUND_RESULT',
      };
    });
  }, [game.currentCardId, game.currentWordIndex]);

  const surrenderRound = useCallback(() => {
    soundEngine.playSurrender();
    hapticsEngine.surrender();

    const playedCardId = game.currentCardId;
    const playedWordIndex = game.currentWordIndex ?? 0;
    setDeckMemory((prev) => markWordPlayed(prev, playedCardId, playedWordIndex));

    setGame((prev) => {
      const applyPenalty = settings.surrenderPenalty && prev.sheetsRemaining > 0;
      const nextRemaining = applyPenalty
        ? Math.max(0, prev.sheetsRemaining - 1)
        : prev.sheetsRemaining;

      const completed: CompletedRound = {
        roundNumber: prev.roundNumber,
        cardId: prev.currentCardId,
        wordIndex: prev.currentWordIndex ?? 0,
        criticName: prev.players[prev.criticIndex],
        guessed: false,
        sheetsUsed: prev.currentLayers.length,
        penaltySheet: applyPenalty,
        layers: prev.currentLayers,
      };

      const gameEnded = nextRemaining <= 0;
      return {
        ...prev,
        sheetsRemaining: nextRemaining,
        history: [...prev.history, completed],
        lastRoundOutcome: prev.sheetsRemaining <= 0 ? 'out_of_sheets' : 'surrendered',
        hasActiveGame: !gameEnded,
        screen: 'ROUND_RESULT',
      };
    });
  }, [settings.surrenderPenalty, game.currentCardId, game.currentWordIndex]);

  const proceedAfterRound = useCallback(() => {
    if (game.sheetsRemaining <= 0) {
      soundEngine.playGameOver();
      hapticsEngine.success();
      setGame((prev) => ({
        ...prev,
        hasActiveGame: false,
        screen: 'GAME_OVER',
      }));
      return;
    }

    soundEngine.playTap();
    hapticsEngine.tap();

    const { cardId: nextCardId, nextMemory } = drawNextCard(deckMemory, game.currentCardId);
    setDeckMemory(nextMemory);

    setGame((prev) => {
      const nextCritic = (prev.criticIndex + 1) % prev.players.length;
      return {
        ...prev,
        currentCardId: nextCardId,
        currentWordIndex: null,
        criticIndex: nextCritic,
        currentArtistIndex: (nextCritic + 1) % prev.players.length,
        roundNumber: prev.roundNumber + 1,
        currentLayers: [],
        attemptsLeft: 2,
        lastRoundOutcome: null,
        screen: 'CRITIC_PICK',
      };
    });
  }, [deckMemory, game.currentCardId, game.sheetsRemaining]);

  const resetToSetup = useCallback(() => {
    soundEngine.playTap();
    hapticsEngine.tap();
    setGame((prev) => ({
      ...prev,
      hasActiveGame: false,
      screen: 'SETUP',
    }));
  }, []);

  return {
    settings,
    deckMemory,
    game,
    updateSettings,
    toggleLanguage,
    resetDeckMemory,
    reinstallApp,
    goToSetup,
    goToMatchConfig,
    goHome,
    continueActiveGame,
    discardActiveGame,
    startNewGame,
    pickWordNumber,
    replaceCurrentWord,
    replaceCurrentCard,
    artistReady,
    commitSheetToEasel,
    toggleAttempt,
    passToNextArtist,
    markGuessed,
    surrenderRound,
    proceedAfterRound,
    resetToSetup,
  };
}
