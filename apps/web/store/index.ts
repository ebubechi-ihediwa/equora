import { configureStore } from '@reduxjs/toolkit';
import { api } from './api';
import { authReducer } from './auth-slice';
import { uiReducer } from './ui-slice';
import { walletReducer } from '@/features/wallet/wallet-slice';

export const makeStore = () =>
  configureStore({
    reducer: { [api.reducerPath]: api.reducer, auth: authReducer, ui: uiReducer, wallet: walletReducer },
    middleware: (gdm) => gdm().concat(api.middleware),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
