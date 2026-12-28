/**
 * Passkey smart wallet adapter (experimental). A passkey wallet is a Soroban contract account (C…) whose signer is the
 * user's device passkey (WebAuthn). Equora never sees the passkey. Browser-only: the SDK is imported lazily.
 * The platform sponsors fees: it sources the transaction, the passkey only signs its own authorisation.
 */
import { config } from '@/lib/config';

export interface PasskeyConfig { enabled: boolean; accountWasmHash?: string; webauthnVerifierAddress?: string }
type SmartKit = import('smart-account-kit').SmartAccountKit;

let cfgPromise: Promise<PasskeyConfig> | null = null;
export function passkeyConfig(): Promise<PasskeyConfig> {
  cfgPromise ??= fetch(`${config.apiUrl}/passkey/config`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : { data: { enabled: false } }))
    .then((j: { data?: PasskeyConfig } | PasskeyConfig) => ('data' in j && j.data ? j.data : (j as PasskeyConfig)))
    .catch(() => ({ enabled: false }));
  return cfgPromise;
}

type Storage = import('smart-account-kit').IndexedDBStorage;
let storage: Storage | null = null;
let kitPromise: Promise<SmartKit> | null = null;
async function getKit(): Promise<SmartKit> {
  if (typeof window === 'undefined') throw new Error('Passkeys are browser-only');
  kitPromise ??= (async () => {
    const [c, { SmartAccountKit, IndexedDBStorage }] = await Promise.all([passkeyConfig(), import('smart-account-kit')]);
    if (!c.enabled || !c.accountWasmHash || !c.webauthnVerifierAddress) throw new Error('Passkey wallets are not enabled.');
    storage = new IndexedDBStorage();
    return new SmartAccountKit({
      rpcUrl: process.env.NEXT_PUBLIC_STELLAR_RPC_URL ?? 'https://soroban-testnet.stellar.org',
      networkPassphrase: config.networkPassphrase,
      accountWasmHash: c.accountWasmHash,
      webauthnVerifierAddress: c.webauthnVerifierAddress,
      timeoutInSeconds: 180,
      storage,
    });
  })();
  return kitPromise;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Silent restore of a previous session. Never prompts. */
export async function restorePasskey(): Promise<{ address: string } | null> {
  try {
    const kit = await getKit();
    const r = await kit.connectWallet();
    return r ? { address: r.contractId } : null;
  } catch { return null; }
}

/** Sign in with an existing passkey. Returns null if the device has none for Equora. */
export async function connectExistingPasskey(): Promise<{ address: string } | null> {
  const kit = await getKit();
  const r = await kit.connectWallet({ prompt: true });
  return r ? { address: r.contractId } : null;
}

/** Create a new passkey wallet. `relay` submits the sponsored deployment through the Equora API. */
export async function createPasskeyWallet(relay: (func: string, auth: string[]) => Promise<{ hash: string; ledger: number }>): Promise<{ address: string }> {
  const kit = await getKit();
  const created = await kit.createWallet('Equora', 'Equora investor', { autoSubmit: false });
  if (!created.relayerPayload) throw new Error('The passkey wallet could not be prepared.');
  const { hash, ledger } = await relay(created.relayerPayload.func, created.relayerPayload.auth);
  // Record the confirmed deployment exactly as the SDK does when it submits itself, so connecting can verify the wallet's birth.
  await storage?.update(created.credentialId, { deploymentStatus: 'deployed', deploymentError: undefined, deploymentTransactionHash: hash, creationTransactionHash: hash, creationLedger: ledger });
  // The deployment confirms within a few ledgers. Connecting verifies it on-chain, so retry until it appears.
  let lastErr: unknown;
  for (let i = 0; i < 20; i++) {
    try {
      const r = await kit.connectWallet({ credentialId: created.credentialId, contractId: created.contractId });
      if (r) return { address: r.contractId };
    } catch (e) { lastErr = e; }
    await sleep(2500);
  }
  throw lastErr instanceof Error ? lastErr : new Error('The wallet was not confirmed on Testnet in time. Try again.');
}

export async function disconnectPasskey(): Promise<void> {
  try { await (await getKit()).disconnect(); } catch { /* nothing to disconnect */ }
}

/**
 * Signs one authorisation entry with the passkey and returns the whole signed entry (base64 XDR).
 * The entry commits to the exact contract call, so it cannot be reused for anything else.
 */
export async function signPasskeyEntry(entryXdr: string, validUntil: number): Promise<string> {
  const kit = await getKit();
  const { xdr } = await import('@stellar/stellar-sdk');
  // One context rule id (the default rule, 0) per authorisation context in the call tree (a nested transfer is its own context).
  const count = (inv: { subInvocations?: unknown[] }): number => 1 + (inv.subInvocations ?? []).reduce<number>((n, s) => n + count(s as { subInvocations?: unknown[] }), 0);
  const entry = xdr.SorobanAuthorizationEntry.fromXDR(entryXdr, 'base64');
  const signed = await kit.signAuthEntry(entry, { expiration: validUntil, contextRuleIds: Array(count(entry.rootInvocation as unknown as { subInvocations?: unknown[] })).fill(0) });
  return signed.toXDR('base64');
}
