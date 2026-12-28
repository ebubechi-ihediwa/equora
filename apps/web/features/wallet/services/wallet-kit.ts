/**
 * Wallet adapter: the ONLY module that touches @creit.tech/stellar-wallets-kit.
 * Browser-only — the kit is imported lazily so it never enters the server bundle.
 * Equora never sees, requests or stores private keys; we persist only the chosen provider id.
 */
import { config } from '@/lib/config';
import * as passkey from './passkey';

export interface WalletProviderInfo { id: string; name: string; icon: string; url: string; isAvailable: boolean }
export type NetworkState = 'ok' | 'mismatch' | 'unknown';
export interface WalletError { code: 'REJECTED' | 'UNAVAILABLE' | 'NETWORK' | 'UNSUPPORTED' | 'UNKNOWN'; message: string }

const STORAGE_KEY = 'equora.wallet.provider';
export const PASSKEY_ID = 'passkey';
export const isPasskeyProvider = (id: string | null | undefined) => id === PASSKEY_ID;
type Kit = typeof import('@creit.tech/stellar-wallets-kit/sdk').StellarWalletsKit;
let kitPromise: Promise<Kit> | null = null;

async function getKit(): Promise<Kit> {
  if (typeof window === 'undefined') throw new Error('Wallet kit is browser-only');
  kitPromise ??= (async () => {
    const [{ StellarWalletsKit }, { defaultModules }, { Networks }] = await Promise.all([
      import('@creit.tech/stellar-wallets-kit/sdk'),
      import('@creit.tech/stellar-wallets-kit/modules/utils'),
      import('@creit.tech/stellar-wallets-kit/types'),
    ]);
    const only = config.supportedWallets.includes('all') ? null : new Set(config.supportedWallets);
    StellarWalletsKit.init({
      modules: defaultModules(only ? { filterBy: (m) => only.has(m.productId) } : undefined),
      network: Networks.TESTNET,
      selectedWalletId: localStorage.getItem(STORAGE_KEY) ?? undefined,
    });
    return StellarWalletsKit;
  })();
  return kitPromise;
}

/** Map the kit's loosely-typed errors onto user-actionable categories. */
export function normalizeWalletError(e: unknown): WalletError {
  const msg = (typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e ?? '')).trim();
  const lower = msg.toLowerCase();
  if (/reject|denied|declin|cancel|closed|refus/.test(lower)) return { code: 'REJECTED', message: 'The request was rejected in your wallet. Nothing was changed.' };
  if (/not (installed|available|found)|extension|no wallet|unavailable/.test(lower)) return { code: 'UNAVAILABLE', message: 'This wallet is not available in your browser. Install it or choose another wallet.' };
  if (/network|fetch|timeout/.test(lower)) return { code: 'NETWORK', message: 'Could not reach the wallet or network. Check your connection and retry.' };
  if (/not support|unsupported|not implemented/.test(lower)) return { code: 'UNSUPPORTED', message: 'This wallet does not support the requested operation.' };
  return { code: 'UNKNOWN', message: msg || 'The wallet returned an unexpected error.' };
}

export async function listProviders(): Promise<WalletProviderInfo[]> {
  const [kit, pk] = await Promise.all([getKit(), passkey.passkeyConfig()]);
  const wallets = await kit.refreshSupportedWallets();
  const passkeyEntry: WalletProviderInfo[] = pk.enabled ? [{ id: PASSKEY_ID, name: 'Passkey (experimental)', icon: '', url: '', isAvailable: true }] : [];
  return [...passkeyEntry, ...wallets
    .map((w) => ({ id: w.id, name: w.name, icon: w.icon, url: w.url, isAvailable: w.isAvailable }))
    .sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable) || a.name.localeCompare(b.name))];
}

export async function readNetwork(): Promise<{ state: NetworkState; passphrase: string | null }> {
  if (isPasskeyProvider(typeof window === 'undefined' ? null : localStorage.getItem(STORAGE_KEY))) return { state: 'ok', passphrase: config.networkPassphrase }; // a passkey wallet only exists on the configured network
  const kit = await getKit();
  try {
    const { networkPassphrase } = await kit.getNetwork();
    return { state: networkPassphrase === config.networkPassphrase ? 'ok' : 'mismatch', passphrase: networkPassphrase };
  } catch {
    // Some wallets (e.g. xBull) cannot report their network. We must not claim it is correct.
    return { state: 'unknown', passphrase: null };
  }
}

/** Set by the app so a new passkey wallet can be deployed through the authenticated API. */
let passkeyRelay: ((func: string, auth: string[]) => Promise<{ hash: string; ledger: number }>) | null = null;
export function setPasskeyRelay(fn: (func: string, auth: string[]) => Promise<{ hash: string; ledger: number }>) { passkeyRelay = fn; }

export async function connectProvider(id: string): Promise<{ address: string }> {
  if (isPasskeyProvider(id)) {
    if (!passkeyRelay) throw new Error('Sign in to Equora first, then connect a passkey.');
    const existing = await passkey.connectExistingPasskey().catch(() => null);
    const { address } = existing ?? (await passkey.createPasskeyWallet(passkeyRelay));
    localStorage.setItem(STORAGE_KEY, id);
    return { address };
  }
  const kit = await getKit();
  kit.setWallet(id);
  const { address } = await kit.fetchAddress();
  if (!/^G[A-Z2-7]{55}$/.test(address)) throw new Error('The wallet returned an invalid public key.');
  localStorage.setItem(STORAGE_KEY, id);
  return { address };
}

/** Silent restore after reload. Never opens a prompt: if the wallet needs one, we stay disconnected. */
export async function restoreConnection(): Promise<{ providerId: string; address: string } | null> {
  const id = typeof window === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
  if (!id) return null;
  if (isPasskeyProvider(id)) { const r = await passkey.restorePasskey(); return r ? { providerId: id, address: r.address } : null; }
  try {
    const kit = await getKit();
    const { address } = await kit.fetchAddress();
    return /^G[A-Z2-7]{55}$/.test(address) ? { providerId: id, address } : null;
  } catch {
    return null;
  }
}

export async function disconnectWallet(): Promise<void> {
  if (isPasskeyProvider(localStorage.getItem(STORAGE_KEY))) { localStorage.removeItem(STORAGE_KEY); await passkey.disconnectPasskey(); return; }
  localStorage.removeItem(STORAGE_KEY);
  try { await (await getKit()).disconnect(); } catch { /* wallet may already be gone */ }
}

/** SEP-53 message signing, used only for ownership proof. */
export async function signOwnershipMessage(message: string, address: string): Promise<string> {
  const kit = await getKit();
  const { signedMessage } = await kit.signMessage(message, { address, networkPassphrase: config.networkPassphrase });
  return signedMessage;
}

/** Asks the wallet to sign a server-prepared transaction. The wallet shows the user what they approve; keys never leave it. */
export async function signTransactionXdr(xdr: string, address: string): Promise<string> {
  const kit = await getKit();
  const { signedTxXdr } = await kit.signTransaction(xdr, { address, networkPassphrase: config.networkPassphrase });
  return signedTxXdr;
}

/**
 * Settlement authorisation (SEP-43 signAuthEntry): the wallet signs ONLY this party's authorisation for the exact
 * trade. It cannot be reused for anything else, and the platform cannot move assets with it.
 */
export async function signAuthEntryPreimage(preimageXdr: string, address: string): Promise<string> {
  const kit = await getKit();
  const { signedAuthEntry } = await kit.signAuthEntry(preimageXdr, { address, networkPassphrase: config.networkPassphrase });
  return signedAuthEntry;
}

/** Passkey wallets sign the whole authorisation entry (platform sources and pays the transaction). */
export const signPasskeyEntry = passkey.signPasskeyEntry;
