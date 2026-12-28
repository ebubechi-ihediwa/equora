import { api } from '@/store/api';

export interface MarketDto {
  offeringId: string; ticker: string; name: string; company: { name: string; slug: string; sector: string; assetClass?: string; logoUrl: string | null };
  offeringPrice: string; lastTradePrice: string | null; bestBid: string | null; bestAsk: string | null;
  bestBidQty: string | null; bestAskQty: string | null; openBuyOrders: number; openSellOrders: number; lastOrderAt: string | null;
  volume24hShares: string; volume24hValue: string; trades24h: number; indicativePriceSource: 'LAST_SETTLED_TRADE' | 'OFFERING_PRICE';
}
export interface BookLevel { price: string; quantity: string; orders: number }
export interface BookDto { bids: BookLevel[]; asks: BookLevel[] }
export interface TapeDto { settled: { id: string; quantity: string; price: string; total: string; settledAt: string; transactionHash: string | null }[]; awaitingSettlement: number }
export interface AvailabilityDto { dusdBalance: string; dusdAvailable: string; sharesBalance: string; sharesAvailable: string }
export interface OrderDto { id: string; offeringId: string; side: 'BUY' | 'SELL'; quantity: string; remainingQuantity: string; limitPrice: string; status: string; createdAt: string; offering: { ticker: string; name: string } }
export interface TradeDto {
  id: string; offeringId: string; quantity: string; executionPrice: string; totalAmount: string; status: 'MATCHED' | 'SETTLEMENT_PENDING' | 'SETTLED' | 'FAILED';
  failureReason: string | null; createdAt: string; role: 'BUYER' | 'SELLER'; signed: { buyer: boolean; seller: boolean }; offering: { ticker: string }; settlementTransaction: { transactionHash: string | null; status: string } | null;
}
export interface SettlementView {
  tradeId: string; status: string; role: 'BUYER' | 'SELLER'; transactionId: string | null; signed: { buyer: boolean; seller: boolean }; failureReason: string | null;
  signingRequest: ({ kind: 'ed25519'; address: string; preimageXdr: string; networkPassphrase: string } | { kind: 'passkey'; address: string; entryXdr: string; validUntil: number; networkPassphrase: string }) | null;
}

export const tradingApi = api.injectEndpoints({
  endpoints: (b) => ({
    markets: b.query<MarketDto[], void>({ query: () => '/markets', providesTags: ['Markets'] }),
    reference: b.query<PriceReferenceDto, string>({ query: (id) => `/markets/${id}/reference`, providesTags: ['Orders'] }),
    book: b.query<BookDto, string>({ query: (id) => `/markets/${id}/book`, providesTags: ['Orders'] }),
    tape: b.query<TapeDto, string>({ query: (id) => `/markets/${id}/trades`, providesTags: ['Orders', 'Trades'] }),
    availability: b.query<AvailabilityDto, { id: string; wallet: string }>({ query: ({ id, wallet }) => ({ url: `/markets/${id}/availability`, params: { wallet } }), providesTags: ['Orders', 'Trades'] }),
    myOrders: b.query<OrderDto[], void>({ query: () => '/orders', providesTags: ['Orders'] }),
    myTrades: b.query<TradeDto[], void>({ query: () => '/trades', providesTags: ['Trades'] }),
    createOrder: b.mutation<{ order: OrderDto; trades: { id: string }[]; duplicate: boolean }, Record<string, string>>({ query: (body) => ({ url: '/orders', method: 'POST', body }), invalidatesTags: ['Orders', 'Trades', 'Markets'] }),
    cancelOrder: b.mutation<OrderDto, string>({
      query: (id) => ({ url: `/orders/${id}/cancel`, method: 'POST' }), invalidatesTags: ['Orders', 'Markets'],
      // Optimistic: the order shows as cancelled at once. The server refuses if it has already matched, and the row then goes back.
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const undo = dispatch(tradingApi.util.updateQueryData('myOrders', undefined, (list) => { const o = list.find((x) => x.id === id); if (o) o.status = 'CANCELLED'; }));
        queryFulfilled.catch(undo.undo);
      },
    }),
    prepareSettlement: b.mutation<SettlementView, string>({ query: (id) => ({ url: `/trades/${id}/settlement`, method: 'POST' }), invalidatesTags: ['Trades'] }),
    settlementStatus: b.mutation<SettlementView, string>({ query: (id) => ({ url: `/trades/${id}/settlement`, method: 'GET' }) }),
    signSettlement: b.mutation<SettlementView, { id: string; signature: string }>({ query: ({ id, signature }) => ({ url: `/trades/${id}/signature`, method: 'POST', body: { signature } }), invalidatesTags: ['Trades', 'Orders', 'Portfolio', 'Markets'] }),
  }),
});
export interface PriceReferenceDto {
  reference: string; source: 'ORACLE' | 'LAST_TRADE' | 'OFFERING'; bandBps: number; low: string; high: string; asOf: string | null;
  oracle: { symbol: string; ageSeconds: number } | null; note: string | null; enforced: boolean;
}

export const { useReferenceQuery, useMarketsQuery, useBookQuery, useTapeQuery, useAvailabilityQuery, useMyOrdersQuery, useMyTradesQuery, useCreateOrderMutation, useCancelOrderMutation, usePrepareSettlementMutation, useSettlementStatusMutation, useSignSettlementMutation } = tradingApi;
