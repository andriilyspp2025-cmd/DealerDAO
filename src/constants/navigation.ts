export interface NavLinkItem {
  href: string;
  label: string;
  isSpecial?: boolean;
}

export const MAIN_NAV_LINKS: NavLinkItem[] = [
  { href: "/live-rooms", label: "Live rooms" },
  { href: "/tournaments", label: "Tournaments" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#security", label: "Security" },
  { href: "/dealer", label: "For dealers", isSpecial: true }
];

export const MOBILE_DRAWER_LINKS: NavLinkItem[] = [
  ...MAIN_NAV_LINKS,
  { href: "/legal", label: "Legal information" }
];

export const FOOTER_SECTIONS = {
  brandDescription: "Fair live gaming with a transparent bankroll, protected MPC vaults and no crypto barriers.",
  platform: {
    title: "Platform",
    links: [
      { href: "/", label: "Home" },
      { href: "/dealer", label: "For dealers" },
      { href: "/dealer-application", label: "Dealer application" },
      { href: "/live-rooms", label: "Live rooms" }
    ]
  },
  company: {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/#security", label: "Security" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/faq", label: "FAQ" },
      { href: "/contact", label: "Contact" }
    ]
  },
  resources: {
    title: "Resources",
    links: [
      { href: "/#security", label: "Provably Fair" },
      { href: "/#calculator", label: "Deposit calculator" },
      { href: "/aml", label: "AML check" },
      { href: "/#security", label: "Computer Vision" }
    ]
  },
  legal: {
    title: "Legal & Trust",
    links: [
      { href: "/terms", label: "Terms of Service" },
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/aml", label: "AML / KYC Policy" },
      { href: "/responsible-gambling", label: "Responsible Gaming" },
      { href: "/dealer-agreement", label: "Dealer Agreement" },
      { href: "/cookies", label: "Cookie Policy" },
      { href: "/us-states", label: "US state availability" }
    ]
  },
  bottomLinks: [
    { href: "/privacy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms of Service" },
    { href: "/aml", label: "AML / KYC" },
    { href: "/responsible-gambling", label: "Responsible Gaming" },
    { href: "/cookies", label: "Cookie" }
  ]
} as const;
