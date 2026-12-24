import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type MarketTab = 'orders' | 'executions' | 'trades' | 'about';

const slice = createSlice({
  name: 'ui',
  initialState: { mobileNavOpen: false, walletModalOpen: false, portfolioScope: 'wallet' as 'wallet' | 'all', marketTab: 'orders' as MarketTab, orderDraft: null as null | { side: 'BUY' | 'SELL'; price: string; qty: string; nonce: number } },
  reducers: {
    setMobileNav: (s, a: PayloadAction<boolean>) => { s.mobileNavOpen = a.payload; },
    setWalletModal: (s, a: PayloadAction<boolean>) => { s.walletModalOpen = a.payload; },
    setPortfolioScope: (s, a: PayloadAction<'wallet' | 'all'>) => { s.portfolioScope = a.payload; },
    /** Order-book rows hand the form a prefilled order; the form consumes it. */
    draftOrder: (s, a: PayloadAction<{ side: 'BUY' | 'SELL'; price: string; qty: string }>) => { s.orderDraft = { ...a.payload, nonce: Date.now() }; },
    setMarketTab: (s, a: PayloadAction<MarketTab>) => { s.marketTab = a.payload; },
    clearOrderDraft: (s) => { s.orderDraft = null; },
  },
});
export const { setMobileNav, setWalletModal, setPortfolioScope, draftOrder, clearOrderDraft, setMarketTab } = slice.actions;
export const uiReducer = slice.reducer;
