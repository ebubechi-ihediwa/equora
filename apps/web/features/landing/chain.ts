/** Public Testnet references. Source of truth: contracts/deployments.testnet.json and the README (hash checked on Horizon). */
export const EXCHANGE_CONTRACT_ID = 'CC4M7WNBYBP75IAISX6EB52PRIAP7AR7V7WPIUGC2JCVG7OIOZ6H5OSK';
export const DUSD_CONTRACT_ID = 'CCGSQJLEXW2W6FUY5UVDUZQWHHEBUA2SC57QNECZ3372JGSM6RYH7WZD';
export const SAMPLE_SETTLEMENT_HASH = '129dc0e4a63d4999303f3f3bb149ea747b2dec313ad6d0b688c1440c03501ba5';
export const expertContract = (id: string) => `https://stellar.expert/explorer/testnet/contract/${id}`;
export const expertTx = (hash: string) => `https://stellar.expert/explorer/testnet/tx/${hash}`;
export const short = (s: string) => `${s.slice(0, 6)}…${s.slice(-6)}`;

/** Deployed Testnet contracts (source: contracts/deployments.testnet.json). */
export const CONTRACT_TABS = [
  { key: 'Exchange', label: 'Exchange contract', id: EXCHANGE_CONTRACT_ID },
  { key: 'DUSD', label: 'DUSD demo dollar', id: DUSD_CONTRACT_ID },
  { key: 'ASTRA', label: 'ASTRA equity token', id: 'CDG24Q64I7O66URCZ46LLW3XCWWQGWPLCF2FDNV2SEZYIWKABKMEZIUW' },
  { key: 'NOVA', label: 'NOVA equity token', id: 'CB6A2YYERNBBLB5QDUOXWXLSEARUIGX7WYYHA6LK7QIYUPPQ3MWM4BOZ' },
] as const;
