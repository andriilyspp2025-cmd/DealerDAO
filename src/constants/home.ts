import type { LiveRoom } from './liveRooms';
import { LIVE_ROOMS } from './liveRooms';

export type { LiveRoom };

export const HOME_PAGE_TEXT = {
  hero: {
    badge: 'Provably Fair · Computer Vision',
    titlePrefix: 'Provably fair live gaming with your own bankroll and ',
    titleHighlight: 'gaming without crypto barriers',
    subtitle: 'DealerDAO combines direct video streams of live deals with neural-network card control (Computer Vision) and isolated MPC vaults. Launch your own streaming rooms or place bets with instant top-ups by card or Apple Pay.',
    ctaPrimary: 'Calculate deposit',
    ctaSecondary: 'Choose a live room'
  },
  liveRooms: {
    title: 'Verified rooms streaming live',
    subtitle: 'Every room is funded by the dealer’s own USDT bankroll and verified by Computer Vision.',
    badgeCount: '4 rooms live now',
    viewAll: 'View all rooms →',
    rooms: LIVE_ROOMS.slice(0, 4) as LiveRoom[]
  },
  security: {
    badge: 'Security',
    title: 'Trust built into every deal and spin',
    subtitle: 'Every deal is transparent, every deposit is isolated.',
    pillars: [
      {
        number: '01',
        iconUrl: '/assets/Icons/icon-mpc-vault.svg',
        title: 'Isolated MPC vaults',
        description: 'Each room has its own vault smart contract. Dealer funds are never mixed with the platform’s capital.'
      },
      {
        number: '02',
        iconUrl: '/assets/Icons/icon-security.svg',
        title: 'Computer Vision & Provably Fair',
        description: 'A neural network reads the cards right on the table felt with a confidence score above 98%, and every deal result is recorded on-chain.'
      },
      {
        number: '03',
        iconUrl: '/assets/Icons/icon-fiat-onramp.svg',
        title: 'AML screening & fiat gateway',
        description: 'Continuous on-chain monitoring protects the vaults from dirty funds, while the fiat gateway lets you play without crypto barriers.'
      }
    ]
  },
  howItWorks: {
    badge: 'How it works',
    title: 'From calculator to live room',
    subtitle: 'Two paths: a dealer launches their own room, a player bets inside verified streams.',
    dealersTitle: 'For dealers',
    dealersSteps: [
      {
        title: 'Calculate your bankroll',
        description: 'The calculator estimates the recommended deposit, risk buffer and break-even point for your room.'
      },
      {
        title: 'Deposit into the vault',
        description: 'Funds are locked in an isolated MPC vault by smart contract — only the room can access them.'
      },
      {
        title: 'Get verified',
        description: 'Connect your stream and table: Computer Vision calibrates to your felt and starts recording every deal.'
      },
      {
        title: 'Launch the room',
        description: 'Your room appears in the catalogue and you earn from every verified hand.'
      }
    ],
    playersTitle: 'For players',
    playersSteps: [
      {
        title: 'Pick a room',
        description: 'Filter by game, bet limits and the dealer’s bankroll health.'
      },
      {
        title: 'Top up your balance',
        description: 'By card, Apple Pay or USDT — deposits land instantly, with no crypto barriers.'
      },
      {
        title: 'Play & verify',
        description: 'Bet during the stream and verify any hand with its hash and CV log.'
      }
    ]
  },
  testimonials: {
    badge: 'Testimonials',
    title: 'Trusted by dealers and players',
    subtitle: 'Dealers and players already on the platform.'
  },
  ctaDual: {
    dealing: {
      badge: 'For dealers',
      title: 'Become a DealerDAO dealer',
      text: 'Calculate your deposit, fund the vault and launch your own signature room today.',
      button: 'Calculate deposit',
      href: '/#calculator'
    },
    playing: {
      badge: 'For players',
      title: 'Play in verified rooms',
      text: 'Pick a live room, top up by card and verify every deal independently.',
      button: 'Browse rooms',
      href: '/live-rooms'
    }
  }
} as const;

export const TESTIMONIALS = [
  {
    quote: 'For the first time I can prove to players that the deals are fair — the Computer Vision log removes all doubts. The room turned a profit within three weeks.',
    author: 'Marcus T.',
    role: 'Dealer, Blackjack High Stakes'
  },
  {
    quote: 'I top up by card, play in USDT and can verify every hand with its hash. This is the only live casino I trust with my balance.',
    author: 'Oleh K.',
    role: 'Player, VIP tier'
  },
  {
    quote: 'The MPC vaults and AML screening passed our internal audit with no findings. The stream integration took one evening.',
    author: 'Solomiya R.',
    role: 'Dealer, Speed Roulette'
  }
] as const;
