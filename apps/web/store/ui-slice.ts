import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'ui',
  initialState: { mobileNavOpen: false, walletModalOpen: false, portfolioScope: 'wallet' as 'wallet' | 'all' },
  reducers: {
    setMobileNav: (s, a: PayloadAction<boolean>) => { s.mobileNavOpen = a.payload; },
    setWalletModal: (s, a: PayloadAction<boolean>) => { s.walletModalOpen = a.payload; },
    setPortfolioScope: (s, a: PayloadAction<'wallet' | 'all'>) => { s.portfolioScope = a.payload; },
  },
});
export const { setMobileNav, setWalletModal, setPortfolioScope } = slice.actions;
export const uiReducer = slice.reducer;
