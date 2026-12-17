/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AppHeader } from './components/AppHeader';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RulesModal } from './components/RulesModal';
import { SettingsModal } from './components/SettingsModal';
import { WORD_CARDS } from './data/cards';
import { useGameStore } from './hooks/useGameStore';
import { TRANSLATIONS } from './i18n/translations';
import { ArtistDrawScreen } from './screens/ArtistDrawScreen';
import { CriticPickScreen } from './screens/CriticPickScreen';
import { EaselGuessScreen } from './screens/EaselGuessScreen';
import { GameOverScreen } from './screens/GameOverScreen';
import { HomeScreen } from './screens/HomeScreen';
import { MatchConfigScreen } from './screens/MatchConfigScreen';
import { PassToArtistScreen } from './screens/PassToArtistScreen';
import { RoundResultScreen } from './screens/RoundResultScreen';
import { SetupScreen } from './screens/SetupScreen';
import { soundEngine } from './utils/sound';

export default function App() {
  const {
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
  } = useGameStore();

  const [showRules, setShowRules] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [confirmExitHome, setConfirmExitHome] = useState(false);

  const t = TRANSLATIONS[settings.language];
  const currentCard = WORD_CARDS[game.currentCardId] ?? WORD_CARDS[0];
  const activeWord =
    game.currentWordIndex !== null
      ? currentCard[settings.language][game.currentWordIndex]
      : '';
  const usedWordsOnCurrentCard = deckMemory.usedWordsByCard[game.currentCardId] ?? [];

  const currentCriticName = game.players[game.criticIndex] ?? '';
  const currentArtistName = game.players[game.currentArtistIndex] ?? '';
  const nextCriticName =
    game.players[(game.criticIndex + 1) % game.players.length] ?? '';
  const nextSheetNumber = Math.min(
    game.totalSheets,
    game.totalSheets - game.sheetsRemaining + 1
  );

  const lastRound = game.history[game.history.length - 1] ?? null;
  const lastRoundWord = lastRound
    ? WORD_CARDS[lastRound.cardId]?.[settings.language]?.[lastRound.wordIndex] ?? ''
    : '';
  const usedWordsOnLastRoundCard = lastRound
    ? deckMemory.usedWordsByCard[lastRound.cardId] ?? []
    : [];

  useEffect(() => {
    if (!confirmExitHome) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundEngine.playTap();
        setConfirmExitHome(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmExitHome]);

  const handleHeaderHome = () => {
    if (game.screen === 'HOME') return;
    const isFinishedMatch =
      game.screen === 'GAME_OVER' ||
      (game.screen === 'ROUND_RESULT' && game.sheetsRemaining <= 0);

    if (game.screen === 'SETUP' || game.screen === 'MATCH_CONFIG' || isFinishedMatch) {
      goHome();
      return;
    }
    soundEngine.playTap();
    setConfirmExitHome(true);
  };

  const screenKey =
    game.screen === 'ARTIST_DRAW'
      ? `${game.screen}-${game.roundNumber}-${game.currentLayers.length}`
      : `${game.screen}-${game.roundNumber}`;

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-[100dvh] w-full overflow-hidden flex flex-col cardboard-bg text-[#0F3544] dark:text-[#F1ECE1]">
        <AppHeader
          screen={game.screen}
          language={settings.language}
          onHomeClick={handleHeaderHome}
          onToggleLanguage={toggleLanguage}
          onOpenSettings={() => {
            soundEngine.playTap();
            setShowSettings(true);
          }}
        />

        <OfflineIndicator language={settings.language} />

        <main className="flex-1 min-h-0 w-full flex flex-col overflow-hidden relative safe-bottom safe-x">
          <AnimatePresence mode="wait">
            <motion.div
              key={screenKey}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="flex-1 min-h-0 w-full flex flex-col"
            >
              {game.screen === 'HOME' && (
                <HomeScreen
                  language={settings.language}
                  hasActiveGame={game.hasActiveGame}
                  onStartNew={goToSetup}
                  onContinue={continueActiveGame}
                  onDiscardGame={discardActiveGame}
                />
              )}

              {game.screen === 'SETUP' && (
                <SetupScreen
                  language={settings.language}
                  initialPlayers={game.players}
                  onBack={goHome}
                  onNext={goToMatchConfig}
                />
              )}

              {game.screen === 'MATCH_CONFIG' && (
                <MatchConfigScreen
                  settings={settings}
                  players={game.players}
                  onUpdateSettings={updateSettings}
                  onBack={goToSetup}
                  onStart={() => startNewGame()}
                />
              )}

              {game.screen === 'CRITIC_PICK' && (
                <CriticPickScreen
                  language={settings.language}
                  roundNumber={game.roundNumber}
                  cardId={game.currentCardId}
                  criticName={currentCriticName}
                  score={game.score}
                  sheetsRemaining={game.sheetsRemaining}
                  totalSheets={game.totalSheets}
                  usedWordsOnCard={usedWordsOnCurrentCard}
                  onPickWordNumber={pickWordNumber}
                  onReplaceCard={replaceCurrentCard}
                />
              )}

              {game.screen === 'PASS_TO_ARTIST' && (
                <PassToArtistScreen
                  language={settings.language}
                  artistName={currentArtistName}
                  sheetNumber={nextSheetNumber}
                  totalSheets={game.totalSheets}
                  sheetsRemaining={game.sheetsRemaining}
                  score={game.score}
                  layersOnEasel={game.currentLayers.length}
                  onReady={artistReady}
                />
              )}

              {game.screen === 'ARTIST_DRAW' && (
                <ArtistDrawScreen
                  language={settings.language}
                  easelMode={settings.easelMode}
                  artistName={currentArtistName}
                  cardId={game.currentCardId}
                  secretWord={activeWord}
                  wordNumber={(game.currentWordIndex ?? 0) + 1}
                  usedWordsOnCard={usedWordsOnCurrentCard}
                  sheetNumber={nextSheetNumber}
                  totalSheets={game.totalSheets}
                  easelLayers={game.currentLayers}
                  onReplaceWord={replaceCurrentWord}
                  onReplaceCard={replaceCurrentCard}
                  onOpenRules={() => setShowRules(true)}
                  onPlaceSheet={commitSheetToEasel}
                />
              )}

              {game.screen === 'EASEL_GUESS' && (
                <EaselGuessScreen
                  language={settings.language}
                  criticName={currentCriticName}
                  layers={game.currentLayers}
                  score={game.score}
                  sheetsRemaining={game.sheetsRemaining}
                  totalSheets={game.totalSheets}
                  attemptsLeft={game.attemptsLeft}
                  surrenderPenalty={settings.surrenderPenalty}
                  onToggleAttempt={toggleAttempt}
                  onGuessed={markGuessed}
                  onNextArtist={passToNextArtist}
                  onGiveUp={surrenderRound}
                />
              )}

              {game.screen === 'ROUND_RESULT' && lastRound && (
                <RoundResultScreen
                  language={settings.language}
                  round={lastRound}
                  word={lastRoundWord}
                  usedWordsOnCard={usedWordsOnLastRoundCard}
                  outcome={game.lastRoundOutcome ?? 'guessed'}
                  score={game.score}
                  sheetsRemaining={game.sheetsRemaining}
                  totalSheets={game.totalSheets}
                  nextCriticName={nextCriticName}
                  onProceed={proceedAfterRound}
                />
              )}

              {game.screen === 'GAME_OVER' && (
                <GameOverScreen
                  language={settings.language}
                  score={game.score}
                  history={game.history}
                  onPlayAgain={resetToSetup}
                  onHome={goHome}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Modals */}
        <AnimatePresence>
          {showRules && (
            <RulesModal
              language={settings.language}
              onClose={() => setShowRules(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSettings && (
            <SettingsModal
              settings={settings}
              deckMemory={deckMemory}
              onUpdateSettings={updateSettings}
              onResetDeckMemory={resetDeckMemory}
              onReinstallApp={reinstallApp}
              onOpenRules={() => setShowRules(true)}
              onClose={() => setShowSettings(false)}
            />
          )}
        </AnimatePresence>

        {/* Confirm Exit Mid-Match */}
        <AnimatePresence>
          {confirmExitHome && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => {
                soundEngine.playTap();
                setConfirmExitHome(false);
              }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
              role="dialog"
              aria-modal="true"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-2xl cardboard-panel p-5 space-y-3"
              >
                <h2 className="font-display text-xl font-bold">{t.exitGameConfirmTitle}</h2>
                <p className="text-sm opacity-80 leading-snug">{t.exitGameConfirmBody}</p>
                <div className="space-y-2 pt-2">
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playTap();
                        setConfirmExitHome(false);
                      }}
                      className="min-h-[44px] rounded-xl border border-[#0F3544]/18 dark:border-white/15 font-semibold text-sm"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmExitHome(false);
                        goHome();
                      }}
                      className="min-h-[44px] rounded-xl bg-[#0F3544] dark:bg-[#F4B93B] text-white dark:text-[#131A1E] font-bold text-sm"
                    >
                      {t.exitYes}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmExitHome(false);
                      discardActiveGame();
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-[#DC2626]/35 bg-[#DC2626]/10 hover:bg-[#DC2626]/18 text-[#B91C1C] dark:text-[#FB7185] font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition whitespace-nowrap"
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>{t.discardAndExit}</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
