/**
 * OAuth providers: enable them in the Supabase Dashboard
 * (Authentication → Providers). While disabled, buttons show "coming soon".
 */
export const OAUTH_PROVIDERS = {
  google: false,
  apple: false
} as const;

export type OAuthProvider = keyof typeof OAUTH_PROVIDERS;

export function isOAuthEnabled(provider: OAuthProvider): boolean {
  return OAUTH_PROVIDERS[provider] === true;
}
