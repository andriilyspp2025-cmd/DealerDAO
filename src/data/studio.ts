import type { GameType } from '../constants/liveRooms';

export const studioPhotos = {
  table: { title: 'The studio table', alt: 'Oval green-felt table under a warm studio light', width: 512, height: 512 },
  dealing: { title: 'The deal', alt: 'Dealer’s hands distributing playing cards on green felt', width: 512, height: 512 },
  wheel: { title: 'The roulette wheel', alt: 'Polished wood and brass roulette wheel in the studio', width: 512, height: 512 },
  chips: { title: 'Chips on felt', alt: 'Muted red and ivory chips stacked on a green table', width: 512, height: 512 },
  cards: { title: 'The cards', alt: 'Two playing cards on green felt next to a black table rail', width: 512, height: 512 },
  poker: { title: 'The poker table', alt: 'Hands arranging poker chips on a dimly lit table', width: 512, height: 512 },
} as const;

export type StudioPhoto = keyof typeof studioPhotos;

export const roomPhotos: Record<GameType, StudioPhoto> = {
  blackjack: 'dealing',
  roulette: 'wheel',
  baccarat: 'cards',
  poker: 'poker',
};
