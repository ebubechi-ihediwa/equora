import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

const slice = createSlice({
  name: 'ui',
  initialState: { mobileNavOpen: false, walletModalOpen: false },
  reducers: {
    setMobileNav: (s, a: PayloadAction<boolean>) => { s.mobileNavOpen = a.payload; },
    setWalletModal: (s, a: PayloadAction<boolean>) => { s.walletModalOpen = a.payload; },
  },
});
export const { setMobileNav, setWalletModal } = slice.actions;
export const uiReducer = slice.reducer;
