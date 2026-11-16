import { createHash } from "node:crypto";
import { entropyToMnemonic, validateMnemonic } from "@scure/bip39";
import { english } from "viem/accounts";

if (typeof window !== "undefined")
  throw new Error("Wallet configuration is server-only");

export function cleanEnvValue(value: string | undefined): string {
  return (value || "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .trim();
}

/** Preserve valid BIP-39 phrases; deterministically adapt other configured secrets. */
export function resolveWalletMnemonic(
  master?: string,
  serviceKey?: string,
): string {
  const phrase = cleanEnvValue(master).replace(/\s+/g, " ");
  if (validateMnemonic(phrase, english)) return phrase;
  const secret =
    phrase || cleanEnvValue(serviceKey) || "dealerdao-default-hd-seed";
  return entropyToMnemonic(
    createHash("sha256").update(secret, "utf8").digest().subarray(0, 16),
    english,
  );
}

/** Ordered public Polygon Mainnet sources, after the optional dedicated provider. */
export const POLYGON_PUBLIC_RPC_URLS = [
  "https://polygon-bor-rpc.publicnode.com",
  "https://1rpc.io/matic",
  "https://polygon.drpc.org",
  "https://polygon-rpc.com",
] as const;

export function polygonRpcUrls(
  env: Record<string, string | undefined> = process.env,
): string[] {
  const candidates = [
    cleanEnvValue(env.POLYGON_RPC_URL).replace(/\s/g, ""),
    ...POLYGON_PUBLIC_RPC_URLS,
  ];
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const candidate of candidates) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (url.protocol !== "https:" && url.protocol !== "http:") continue;
      url.hash = "";
      if (seen.has(url.href)) continue;
      seen.add(url.href);
      urls.push(
        url.pathname === "/" && !url.search ? url.href.slice(0, -1) : url.href,
      );
    } catch {
      /* A malformed dedicated URL must not disable the public pool. */
    }
  }
  return urls;
}

/** One normalized configuration contract for every HTTP and scheduled function. */
export function serverConfig(
  env: Record<string, string | undefined> = process.env,
) {
  const rpcUrls = polygonRpcUrls(env);
  return {
    supabaseUrl: (
      cleanEnvValue(env.SUPABASE_URL) || cleanEnvValue(env.PUBLIC_SUPABASE_URL)
    ).replace(/\s/g, ""),
    serviceKey: cleanEnvValue(env.SUPABASE_SERVICE_ROLE_KEY).replace(/\s/g, ""),
    master: cleanEnvValue(env.WALLET_MASTER_MNEMONIC).replace(/\s+/g, " "),
    polygonRpc: rpcUrls[0],
    polygonRpcUrls: rpcUrls,
  };
}
