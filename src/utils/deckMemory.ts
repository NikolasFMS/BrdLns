import { WORD_CARDS } from '../data/cards';
import type { DeckMemory } from '../types/game';

const WORDS_PER_CARD = 6;

export function createEmptyDeckMemory(): DeckMemory {
  return {
    usedCardsInPass: [],
    usedWordsByCard: {},
  };
}

export function getAvailableWordsForCard(memory: DeckMemory, cardId: number): number[] {
  const used = memory.usedWordsByCard[cardId] ?? [];
  const available: number[] = [];
  for (let i = 0; i < WORDS_PER_CARD; i++) {
    if (!used.includes(i)) available.push(i);
  }
  return available;
}

export function getDeckStats(memory: DeckMemory) {
  const totalCards = WORD_CARDS.length;
  const totalWords = totalCards * WORDS_PER_CARD;
  let usedWordsCount = 0;

  for (let id = 0; id < totalCards; id++) {
    const used = memory.usedWordsByCard[id];
    if (used) usedWordsCount += used.length;
  }

  let freshCardsInPass = 0;
  const usedPassSet = new Set(memory.usedCardsInPass);
  for (let id = 0; id < totalCards; id++) {
    if (!usedPassSet.has(id) && getAvailableWordsForCard(memory, id).length > 0) {
      freshCardsInPass++;
    }
  }

  return {
    totalCards,
    freshCardsInPass,
    totalWords,
    usedWordsCount,
    remainingWordsCount: Math.max(0, totalWords - usedWordsCount),
  };
}

/**
 * Draws the next card obeying strict non-repetition:
 * 1. Never repeats a card already drawn in the current pass through the 91-card deck.
 * 2. Once all cards in the current pass are exhausted, starts a new pass using only
 *    cards that still have unplayed words (so remaining words are used first).
 * 3. Only when all 546 words across all 91 cards are exhausted does the full deck reset.
 */
export function drawNextCard(
  memory: DeckMemory,
  excludeCardId?: number
): { cardId: number; nextMemory: DeckMemory; deckWasReset: boolean } {
  const totalCards = WORD_CARDS.length;
  const usedPassSet = new Set(memory.usedCardsInPass);

  // Step 1: Unused cards in the current pass that still have unplayed words
  let candidates: number[] = [];
  for (let id = 0; id < totalCards; id++) {
    if (id === excludeCardId) continue;
    if (!usedPassSet.has(id) && getAvailableWordsForCard(memory, id).length > 0) {
      candidates.push(id);
    }
  }

  if (candidates.length > 0) {
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    return { cardId: picked, nextMemory: memory, deckWasReset: false };
  }

  // Step 2: Current pass exhausted — start a new pass using any cards with remaining unused words
  const remainingWordCards: number[] = [];
  for (let id = 0; id < totalCards; id++) {
    if (getAvailableWordsForCard(memory, id).length > 0) {
      remainingWordCards.push(id);
    }
  }

  if (remainingWordCards.length > 0) {
    const filtered = remainingWordCards.filter((id) => id !== excludeCardId);
    const pool = filtered.length > 0 ? filtered : remainingWordCards;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    return {
      cardId: picked,
      nextMemory: {
        usedCardsInPass: [],
        usedWordsByCard: memory.usedWordsByCard,
      },
      deckWasReset: false,
    };
  }

  // Step 3: All 546 words have been played — full fresh reset!
  const freshMemory = createEmptyDeckMemory();
  const allIds = Array.from({ length: totalCards }, (_, i) => i).filter((id) => id !== excludeCardId);
  const picked = allIds[Math.floor(Math.random() * allIds.length)] ?? 0;
  return {
    cardId: picked,
    nextMemory: freshMemory,
    deckWasReset: true,
  };
}

/**
 * Marks a card as seen in the current pass without marking any of its words as played,
 * preventing skipped cards from immediately reappearing when tapping "New Card".
 */
export function markCardSeenInPass(memory: DeckMemory, cardId: number): DeckMemory {
  if (memory.usedCardsInPass.includes(cardId)) return memory;
  return {
    ...memory,
    usedCardsInPass: [...memory.usedCardsInPass, cardId],
  };
}

/**
 * Marks a card and word as played so neither the card (until pass ends)
 * nor the word (until all 546 words end) repeats.
 */
export function markWordPlayed(
  memory: DeckMemory,
  cardId: number,
  wordIndex: number
): DeckMemory {
  const nextUsedCards = memory.usedCardsInPass.includes(cardId)
    ? memory.usedCardsInPass
    : [...memory.usedCardsInPass, cardId];

  const prevWords = memory.usedWordsByCard[cardId] ?? [];
  const nextWords = prevWords.includes(wordIndex) ? prevWords : [...prevWords, wordIndex];

  return {
    usedCardsInPass: nextUsedCards,
    usedWordsByCard: {
      ...memory.usedWordsByCard,
      [cardId]: nextWords,
    },
  };
}
