import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  Eye,
  ListOrdered,
  Minus,
  Spline,
  Trash2,
  Undo2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  DrawingSheetCanvas,
  type PeekVisualPhase,
} from '../components/DrawingSheetCanvas';
import { EaselCanvas } from '../components/EaselCanvas';
import { PaperPhotoCapture } from '../components/PaperPhotoCapture';
import { WordCardModal } from '../components/WordCardModal';
import {
  getValidationErrorMessage,
  TRANSLATIONS,
} from '../i18n/translations';
import type {
  DrawMode,
  EaselDisplayMode,
  Language,
  Point,
  SheetLayer,
  StraightSegment,
} from '../types/game';
import type { ValidationErrorCode } from '../utils/geometry';
import { hapticsEngine } from '../utils/haptics';
import { soundEngine } from '../utils/sound';

const PEEK_REVEAL_DELAY_MS = 380; // Sheet dissolves completely + brief blank beat before easel appears
const PEEK_RETURN_DELAY_MS = 400; // Easel dissolves completely + brief blank beat before sheet returns
const PEEK_COOLDOWN_MS = 1800; // Pause preventing rapid flicker-peeking

interface ArtistDrawScreenProps {
  language: Language;
  easelMode: EaselDisplayMode;
  artistName: string;
  cardId: number;
  secretWord: string;
  wordNumber: number;
  usedWordsOnCard: number[];
  sheetNumber: number;
  totalSheets: number;
  easelLayers: SheetLayer[];
  onReplaceWord: (wordIndex: number) => void;
  onReplaceCard: () => void;
  onOpenRules: () => void;
  onPlaceSheet: (layer: Omit<SheetLayer, 'id' | 'sheetNumber' | 'artistIndex' | 'artistName'>) => void;
}

export const ArtistDrawScreen: React.FC<ArtistDrawScreenProps> = ({
  language,
  easelMode,
  artistName,
  cardId,
  secretWord,
  wordNumber,
  usedWordsOnCard,
  sheetNumber,
  totalSheets,
  easelLayers,
  onReplaceWord,
  onReplaceCard,
  onOpenRules,
  onPlaceSheet,
}) => {
  const t = TRANSLATIONS[language];
  const [mode, setMode] = useState<DrawMode>('straight');
  const [lines, setLines] = useState<StraightSegment[]>([]);
  const [curve, setCurve] = useState<Point[] | null>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  // Anti-flicker sequential hold-to-peek state
  const [peekPhase, setPeekPhase] = useState<PeekVisualPhase>('sheet');
  const [peekDirection, setPeekDirection] = useState<'to_easel' | 'to_sheet'>('to_easel');
  const [isHoldingPeek, setIsHoldingPeek] = useState(false);
  const [peekCooldownActive, setPeekCooldownActive] = useState(false);
  const peekPhaseTimerRef = useRef<number | null>(null);
  const peekCooldownTimerRef = useRef<number | null>(null);
  const isHoldingRef = useRef(false);

  const [showCardModal, setShowCardModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const errorTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
      if (peekPhaseTimerRef.current) window.clearTimeout(peekPhaseTimerRef.current);
      if (peekCooldownTimerRef.current) window.clearTimeout(peekCooldownTimerRef.current);
    };
  }, []);

  const isPaperMode = easelMode === 'paper_photo';
  const showSeparateThumbnail = (easelMode === 'thumbnail' || isPaperMode) && easelLayers.length > 0;
  const hasEaselContent = easelLayers.length > 0;
  const canStartPeek = easelMode === 'hold_peek' && hasEaselContent && !peekCooldownActive;
  const canReplaceWordOrCard = easelLayers.length === 0;
  const canUndoStraight = !isPaperMode && mode === 'straight' && lines.length > 0;

  const startHoldPeek = useCallback(
    (e: React.PointerEvent) => {
      if (!canStartPeek || isHoldingRef.current) return;
      e.preventDefault();
      isHoldingRef.current = true;
      setIsHoldingPeek(true);
      setPeekDirection('to_easel');
      hapticsEngine.tap();

      if (peekPhaseTimerRef.current) window.clearTimeout(peekPhaseTimerRef.current);

      // Step 1: Dissolve drawing sheet into empty pause
      setPeekPhase('blank');

      // Step 2: After blank beat (breaks visual persistence), dissolve in the easel
      peekPhaseTimerRef.current = window.setTimeout(() => {
        if (isHoldingRef.current) {
          setPeekPhase('easel');
        }
      }, PEEK_REVEAL_DELAY_MS);
    },
    [canStartPeek]
  );

  const endHoldPeek = useCallback(() => {
    if (!isHoldingRef.current) return;
    isHoldingRef.current = false;
    setIsHoldingPeek(false);
    setPeekDirection('to_sheet');

    if (peekPhaseTimerRef.current) window.clearTimeout(peekPhaseTimerRef.current);

    // Step 1: Dissolve easel into blank beat
    setPeekPhase('blank');

    // Start anti-spam cooldown immediately upon release
    setPeekCooldownActive(true);
    if (peekCooldownTimerRef.current) window.clearTimeout(peekCooldownTimerRef.current);
    peekCooldownTimerRef.current = window.setTimeout(() => {
      setPeekCooldownActive(false);
    }, PEEK_COOLDOWN_MS);

    // Step 2: After blank delay, gently fade the drawing sheet back in
    peekPhaseTimerRef.current = window.setTimeout(() => {
      if (!isHoldingRef.current) {
        setPeekPhase('sheet');
      }
    }, PEEK_RETURN_DELAY_MS);
  }, []);

  const hasValidDrawing = isPaperMode
    ? Boolean(photoDataUrl)
    : (mode === 'straight' && lines.length >= 1) ||
      (mode === 'curve' && curve !== null && curve.length >= 2);

  const handleModeSwitch = (nextMode: DrawMode) => {
    if (nextMode === mode) return;
    soundEngine.playTap();
    hapticsEngine.tap();
    setMode(nextMode);
    setLines([]);
    setCurve(null);
    setErrorMsg(null);
  };

  const handleClear = () => {
    if (!hasValidDrawing) return;
    soundEngine.playErase();
    hapticsEngine.tap();
    setLines([]);
    setCurve(null);
    setPhotoDataUrl(null);
    setErrorMsg(null);
  };

  const handleUndoStraight = () => {
    if (lines.length === 0) return;
    soundEngine.playErase();
    hapticsEngine.tap();
    setLines((prev) => prev.slice(0, -1));
  };

  const handleValidationError = useCallback(
    (code: ValidationErrorCode) => {
      setErrorMsg(getValidationErrorMessage(code, language));
      if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
      errorTimerRef.current = window.setTimeout(() => {
        setErrorMsg(null);
      }, 2400);
    },
    [language]
  );

  const handleCommit = () => {
    if (!hasValidDrawing) return;
    if (isPaperMode && photoDataUrl) {
      onPlaceSheet({ mode: 'photo', photoDataUrl });
      return;
    }
    if (mode === 'straight') {
      onPlaceSheet({ mode: 'straight', lines });
    } else if (curve) {
      onPlaceSheet({ mode: 'curve', curve });
    }
  };

  const handleSelectReplacementWord = (idx: number) => {
    if (!canReplaceWordOrCard) return;
    setLines([]);
    setCurve(null);
    setPhotoDataUrl(null);
    onReplaceWord(idx);
  };

  const handleReplaceCardAction = () => {
    if (!canReplaceWordOrCard) return;
    setLines([]);
    setCurve(null);
    setPhotoDataUrl(null);
    onReplaceCard();
  };

  return (
    <section className="flex-1 min-h-0 w-full max-w-5xl mx-auto px-3 sm:px-6 py-2 sm:py-4 flex flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 justify-between gap-2">
      {/* Info & Mode Controls Column */}
      <div className="shrink-0 lg:col-span-5 lg:order-2 flex flex-col gap-2 sm:gap-3">
        {/* Secret Word Strip + Separate Mini-Easel Thumbnail (in Thumbnail or Paper Photo modes) */}
        <div className="flex items-stretch gap-2">
          <div className="flex-1 min-w-0 cardboard-panel rounded-2xl px-3 py-2 sm:p-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0F3544]/65 dark:text-[#F1ECE1]/65 font-mono-num">
                <span className="truncate">{artistName}</span>
                <span aria-hidden="true">·</span>
                <span className="shrink-0">
                  {t.sheetNumber} {sheetNumber}/{totalSheets}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="font-mono-num text-xs font-bold text-[#1898AA] dark:text-[#6EE0F0] shrink-0">
                  #{wordNumber}
                </span>
                {/* Never truncate the secret word — wrap cleanly with fluid typography */}
                <h1 className="font-display text-[clamp(1.2rem,5vw,1.875rem)] leading-[1.12] font-bold tracking-wide text-[#0F3544] dark:text-[#F4B93B] break-words">
                  {secretWord}
                </h1>
              </div>
            </div>

            <div className="shrink-0 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  hapticsEngine.tap();
                  onOpenRules();
                }}
                aria-label={t.rules}
                title={t.rules}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#0F3544]/15 dark:border-white/15 bg-[#0F3544]/5 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] flex items-center justify-center hover:bg-[#0F3544]/10 dark:hover:bg-white/12 active:scale-95 transition"
              >
                <BookOpen className="w-4 h-4 shrink-0 text-[#1898AA] dark:text-[#6EE0F0]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playTap();
                  hapticsEngine.tap();
                  setShowCardModal(true);
                }}
                aria-label={t.viewCardWords}
                title={t.viewCardWords}
                className="min-h-[40px] min-w-[40px] sm:px-2.5 rounded-xl border border-[#0F3544]/15 dark:border-white/15 bg-[#0F3544]/5 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#0F3544]/10 dark:hover:bg-white/12 active:scale-95 transition whitespace-nowrap"
              >
                <ListOrdered className="w-4 h-4 shrink-0 text-[#1898AA] dark:text-[#6EE0F0]" />
                <span className="hidden sm:inline">{t.viewCardWords}</span>
              </button>
            </div>
          </div>

          {/* Mobile Separate Mini-Easel Thumbnail */}
          {showSeparateThumbnail && (
            <div className="lg:hidden shrink-0 w-[64px] sm:w-[76px] flex items-center justify-center">
              <EaselCanvas layers={easelLayers} compact />
            </div>
          )}
        </div>

        {/* Desktop Separate Mini-Easel Preview Card */}
        {showSeparateThumbnail && (
          <div className="hidden lg:flex items-center gap-4 cardboard-panel rounded-2xl p-3">
            <div className="w-28 shrink-0">
              <EaselCanvas layers={easelLayers} compact />
            </div>
            <div className="space-y-1">
              <p className="font-display text-base font-bold text-[#0F3544] dark:text-[#F1ECE1]">
                {t.easelTitle}
              </p>
              <p className="text-xs font-mono-num opacity-70">
                {t.layersOnEasel}: {easelLayers.length}
              </p>
            </div>
          </div>
        )}

        {/* Digital Drawing Mode Switcher with smooth sliding layoutId pill */}
        {!isPaperMode ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0F3544]/8 dark:bg-black/35 border border-[#0F3544]/10 dark:border-white/8">
              <button
                type="button"
                onClick={() => handleModeSwitch('straight')}
                className={`relative min-h-[38px] px-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  mode === 'straight'
                    ? 'text-[#131A1E]'
                    : 'text-[#0F3544]/75 dark:text-[#F1ECE1]/70'
                }`}
              >
                {mode === 'straight' && (
                  <motion.span
                    layoutId="draw-mode-active"
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                    className="absolute inset-0 rounded-lg bg-[#F4B93B] shadow-xs"
                  />
                )}
                <Minus className="relative z-10 w-4 h-4 -rotate-45 shrink-0" />
                <span className="relative z-10">{t.modeStraight}</span>
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('curve')}
                className={`relative min-h-[38px] px-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  mode === 'curve'
                    ? 'text-white'
                    : 'text-[#0F3544]/75 dark:text-[#F1ECE1]/70'
                }`}
              >
                {mode === 'curve' && (
                  <motion.span
                    layoutId="draw-mode-active"
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                    className="absolute inset-0 rounded-lg bg-[#1898AA] shadow-xs"
                  />
                )}
                <Spline className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10">{t.modeCurve}</span>
              </button>
            </div>

            <div className="shrink-0 text-right font-mono-num text-xs font-bold text-[#0F3544]/80 dark:text-[#F1ECE1]/80 px-1 whitespace-nowrap">
              {mode === 'straight' ? (
                <span>{lines.length}/2</span>
              ) : (
                <span>{curve ? '1/1' : '0/1'}</span>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#0F3544]/75 dark:text-[#F1ECE1]/75 px-1 leading-snug">
            {photoDataUrl ? t.paperPreviewHint : t.paperPhotoHint}
          </p>
        )}

        {/* Desktop Action Buttons (consistent Undo + Clear + optional Hold-to-Peek) */}
        <div className="hidden lg:flex flex-col gap-2.5 pt-1">
          {easelMode === 'hold_peek' && (
            <button
              type="button"
              disabled={!canStartPeek && !isHoldingPeek}
              onPointerDown={startHoldPeek}
              onPointerUp={endHoldPeek}
              onPointerLeave={endHoldPeek}
              onPointerCancel={endHoldPeek}
              className={`relative overflow-hidden min-h-[46px] px-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border transition select-none whitespace-nowrap ${
                !hasEaselContent
                  ? 'opacity-40 border-[#0F3544]/10 dark:border-white/10 cursor-not-allowed'
                  : peekCooldownActive
                  ? 'opacity-65 border-[#0F3544]/15 dark:border-white/15 bg-[#0F3544]/6 dark:bg-white/6 cursor-not-allowed'
                  : isHoldingPeek
                  ? 'bg-[#1898AA] text-white border-[#1898AA]'
                  : 'border-[#0F3544]/18 dark:border-white/15 bg-[#0F3544]/5 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] hover:bg-[#0F3544]/10 dark:hover:bg-white/10'
              }`}
            >
              {peekCooldownActive ? (
                <Clock className="w-4 h-4 shrink-0" />
              ) : (
                <Eye className="w-4 h-4 shrink-0" />
              )}
              <span>
                {!hasEaselContent
                  ? t.easelEmptyHint
                  : peekCooldownActive
                  ? t.peekCooldown
                  : t.holdToPeekHint}
              </span>
              {peekCooldownActive && (
                <motion.span
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: PEEK_COOLDOWN_MS / 1000, ease: 'linear' }}
                  className="absolute bottom-0 inset-x-0 h-1 bg-[#1898AA] origin-left"
                />
              )}
            </button>
          )}

          <div className={`grid gap-2 ${!isPaperMode && mode === 'straight' ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {!isPaperMode && mode === 'straight' && (
              <button
                type="button"
                onClick={handleUndoStraight}
                disabled={!canUndoStraight}
                className="min-h-[46px] px-3 rounded-xl border border-[#0F3544]/18 dark:border-white/15 bg-[#0F3544]/5 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-[0.98] transition whitespace-nowrap"
              >
                <Undo2 className="w-4 h-4 shrink-0" />
                <span>{t.undoLine}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleClear}
              disabled={!hasValidDrawing}
              className="min-h-[46px] px-3 rounded-xl border border-[#0F3544]/18 dark:border-white/15 bg-[#0F3544]/5 dark:bg-white/6 text-[#0F3544] dark:text-[#F1ECE1] text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40 hover:bg-[#0F3544]/10 dark:hover:bg-white/10 active:scale-[0.98] transition whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>{t.clearSheet}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={!hasValidDrawing}
            onClick={handleCommit}
            className="w-full min-h-[54px] px-5 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] disabled:opacity-40 disabled:hover:bg-[#F4B93B] text-[#131A1E] font-bold text-base flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition whitespace-nowrap"
          >
            <Check className="w-5 h-5 stroke-[2.5] shrink-0" />
            <span>{t.placeOnEasel}</span>
          </button>
        </div>
      </div>

      {/* Center Square Canvas OR Paper Photo Capture Slot */}
      <div className="flex-1 min-h-0 lg:col-span-7 lg:order-1 flex items-center justify-center relative">
        <div
          className={`relative w-full ${
            isPaperMode && photoDataUrl
              ? 'max-w-[min(90vw,calc(100dvh-356px))] sm:max-w-[min(82vw,calc(100dvh-368px))] lg:max-w-[min(450px,calc(100dvh-220px))]'
              : 'max-w-[min(92vw,calc(100dvh-272px))] sm:max-w-[min(86vw,calc(100dvh-282px))] lg:max-w-[min(510px,calc(100dvh-132px))]'
          }`}
        >
          {isPaperMode ? (
            <PaperPhotoCapture
              language={language}
              extractedPhotoUrl={photoDataUrl}
              onPhotoChange={setPhotoDataUrl}
            />
          ) : (
            <DrawingSheetCanvas
              mode={mode}
              lines={lines}
              curve={curve}
              easelLayers={easelLayers}
              peekPhase={easelMode === 'hold_peek' ? peekPhase : 'sheet'}
              peekingBannerText={t.peekingBanner}
              peekTransitionText={
                peekDirection === 'to_easel' ? t.peekSwitchingToEasel : t.peekSwitchingToSheet
              }
              onLinesChange={setLines}
              onCurveChange={setCurve}
              onValidationError={handleValidationError}
            />
          )}

          {/* Floating Non-Shifting Validation Error Banner */}
          <AnimatePresence>
            {errorMsg && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="absolute top-2.5 inset-x-2.5 z-20 px-3 py-2 rounded-xl bg-[#BE123C] text-white text-xs font-semibold flex items-center gap-2 shadow-lg pointer-events-none"
                role="alert"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="leading-tight">{errorMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile Bottom Thumb-Zone Action Controls (Icon buttons for Undo/Clear so primary text never clips) */}
      <div className="shrink-0 lg:hidden flex items-center gap-2 pt-0.5">
        {!isPaperMode && mode === 'straight' && (
          <button
            type="button"
            onClick={handleUndoStraight}
            disabled={!canUndoStraight}
            aria-label={t.undoLine}
            title={t.undoLine}
            className="shrink-0 min-h-[48px] min-w-[46px] px-2.5 rounded-xl border border-[#0F3544]/16 dark:border-white/14 bg-[#FBF9F4] dark:bg-[#1B252B] text-[#0F3544] dark:text-[#F1ECE1] flex items-center justify-center disabled:opacity-35 active:scale-95 transition"
          >
            <Undo2 className="w-[18px] h-[18px] shrink-0" />
          </button>
        )}

        <button
          type="button"
          onClick={handleClear}
          disabled={!hasValidDrawing}
          aria-label={t.clearSheet}
          title={t.clearSheet}
          className="shrink-0 min-h-[48px] min-w-[46px] px-2.5 rounded-xl border border-[#0F3544]/16 dark:border-white/14 bg-[#FBF9F4] dark:bg-[#1B252B] text-[#0F3544] dark:text-[#F1ECE1] flex items-center justify-center disabled:opacity-35 active:scale-95 transition"
        >
          <Trash2 className="w-[18px] h-[18px] shrink-0" />
        </button>

        {/* Hold to Peek Easel (with deliberate delay & anti-flicker cooldown bar) */}
        {easelMode === 'hold_peek' && (
          <button
            type="button"
            disabled={!canStartPeek && !isHoldingPeek}
            onPointerDown={startHoldPeek}
            onPointerUp={endHoldPeek}
            onPointerLeave={endHoldPeek}
            onPointerCancel={endHoldPeek}
            aria-label={t.holdToPeekHint}
            className={`relative overflow-hidden shrink-0 min-h-[48px] px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 select-none canvas-lock transition whitespace-nowrap ${
              !hasEaselContent
                ? 'border-[#0F3544]/10 dark:border-white/10 opacity-35 cursor-not-allowed'
                : peekCooldownActive
                ? 'border-[#0F3544]/15 dark:border-white/15 bg-[#0F3544]/6 dark:bg-white/6 opacity-60 cursor-not-allowed'
                : isHoldingPeek
                ? 'bg-[#1898AA] border-[#1898AA] text-white scale-[0.98]'
                : 'border-[#1898AA]/35 bg-[#1898AA]/12 text-[#0F3544] dark:text-[#6EE0F0]'
            }`}
          >
            {peekCooldownActive ? (
              <Clock className="w-4 h-4 shrink-0" />
            ) : (
              <Eye className="w-4 h-4 shrink-0" />
            )}
            <span>{peekCooldownActive ? t.peekCooldown : t.holdToPeek}</span>
            {peekCooldownActive && (
              <motion.span
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: PEEK_COOLDOWN_MS / 1000, ease: 'linear' }}
                className="absolute bottom-0 inset-x-0 h-1 bg-[#1898AA] origin-left"
              />
            )}
          </button>
        )}

        {/* Place on Easel CTA — always fills remaining width with clean single-line text */}
        <button
          type="button"
          disabled={!hasValidDrawing}
          onClick={handleCommit}
          className="flex-1 min-w-0 min-h-[48px] px-3 rounded-xl bg-[#F4B93B] hover:bg-[#E7AA28] disabled:opacity-35 text-[#131A1E] font-bold text-sm flex items-center justify-center gap-1.5 shadow-md active:scale-[0.98] transition whitespace-nowrap"
        >
          <Check className="w-4 h-4 stroke-[2.75] shrink-0" />
          <span>{t.placeOnEasel}</span>
        </button>
      </div>

      {/* Word Card Viewer & Replacement Modal */}
      <AnimatePresence>
        {showCardModal && (
          <WordCardModal
            language={language}
            cardId={cardId}
            activeWordIndex={wordNumber - 1}
            usedWordsOnCard={usedWordsOnCard}
            allowReplace={canReplaceWordOrCard}
            lockedReason={!canReplaceWordOrCard ? t.cardWordsLockedHint : undefined}
            onSelectWord={handleSelectReplacementWord}
            onReplaceCard={handleReplaceCardAction}
            onClose={() => setShowCardModal(false)}
          />
        )}
      </AnimatePresence>
    </section>
  );
};
