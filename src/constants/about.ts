export const ABOUT_PAGE_TEXT = {
  meta: {
    title: "About us | DealerDAO",
    description: "The DealerDAO mission: decentralized gaming, an open bankroll and the removal of crypto barriers."
  },
  header: {
    badge: "About DealerDAO",
    title: "Why we are building",
    titleHighlight: "DealerDAO",
    description: "In traditional live gaming, players doubt the fairness of deals and face payout delays, while dealers depend on corporations. We are building a decentralized P2P ecosystem where smart contracts and computer vision act as the guarantor."
  },
  stats: [
    { value: "100%", label: "Provably Fair deals" },
    { value: "0%", label: "Capital commingling" },
    { value: "< 1s", label: "CV control speed" },
    { value: "24/7", label: "Transparent live tables" }
  ],
  pillars: [
    {
      icon: "📊",
      title: "Predictable bankroll",
      description: "The starting deposit calculator helps dealers choose a risk profile (Conservative, Balanced, Aggressive) and estimate the reserve and limits in advance."
    },
    {
      icon: "💳",
      title: "Barrier-free gaming",
      description: "Players top up their balance in their usual USD currency with a bank card or Apple Pay — no hassle with gas fees or private keys."
    },
    {
<<<<<<< HEAD
      icon: "shield",
=======
      icon: "🛡️",
>>>>>>> 0a1cb66f02ec3254afd145b4e33433ad285788e1
      title: "Every card verified",
      description: "The neural network highlights the cards over the video stream, and the \"Verify this hand\" button instantly checks the deal result against the immutable on-chain hash."
    }
  ]
} as const;
