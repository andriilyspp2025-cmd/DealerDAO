export interface FaqQuestion {
  id: string;
  category: 'all' | 'players' | 'dealers' | 'security' | 'payments';
  q: string;
  a: string;
}

export const faqData: FaqQuestion[] = [
  {
    id: 'q1',
    category: 'players',
    q: 'Do I need a crypto wallet or Web3 knowledge to play?',
    a: 'No, a crypto wallet is not required. You can top up your balance with a Visa / Mastercard bank card or via Apple Pay and Google Pay. Automatic conversion to your internal USDT balance happens in the background — no gas fees or seed phrases needed.'
  },
  {
    id: 'q2',
    category: 'security',
    q: 'How can I verify the fairness of a card deal (Provably Fair)?',
    a: 'Every room stream has a "Verify this hand" action. Clicking it gives you the cryptographic hash of the round and a link to the immutable on-chain record. The Computer Vision system captures every card pulled from the shoe and compares it with the generated deck hash.'
  },
  {
    id: 'q3',
    category: 'players',
    q: 'What is the Bankroll Health indicator and why do I need it?',
    a: 'The indicator shows the financial state and liquidity of the room vault in real time. Green (Healthy) means full solvency, yellow (Warning) warns that the limit is approaching, and red (Low) automatically blocks high bets to protect payouts.'
  },
  {
    id: 'q4',
    category: 'dealers',
    q: 'How can a dealer start running games on the DealerDAO platform?',
    a: 'Just fill in the dealer application form, pass identity verification (Level 2 KYC), deposit the insurance bankroll into a personal MPC vault and set up the camera with table lighting for the neural network to recognise the cards.'
  },
  {
    id: 'q5',
    category: 'security',
    q: 'What are isolated MPC vaults and why are they safer?',
    a: 'An MPC (Multi-Party Computation) vault is a cryptographically protected store whose keys are split between participants. The funds of each room are isolated: they are never mixed with the capital of other dealers or of the platform itself.'
  },
  {
    id: 'q6',
    category: 'payments',
    q: 'What are the withdrawal limits without KYC?',
    a: 'Under the progressive onboarding system, newcomers (Tier 0) can withdraw up to $100 / day with no documents. After activating 2FA and whitelisting, the limit rises to $2,000 / day. The full VIP limit of $50,000+ becomes available after the Sumsub ID check.'
  },
  {
    id: 'q7',
    category: 'payments',
    q: 'Why can a payment or crypto transaction be rejected by AML?',
    a: 'AML screening through Chainalysis automatically blocks deposits from sanctioned addresses, darknet marketplaces or crypto mixers (Tornado Cash). See our AML/KYC Policy for details.'
  }
];
