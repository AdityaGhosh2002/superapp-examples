import { useEffect, useSyncExternalStore } from '@lynx-js/react';
import type { HostApi } from '@superapp/framework';
import { bridgeStore } from '@superapp/framework/miniapp';
import { createStore } from 'zustand/vanilla';

export interface Transaction {
  id: number;
  label: string;
  amount: number;
}

interface WalletState {
  balance: number;
  transactions: Transaction[];
  credit(amount: number, label: string): void;
}

// The wallet's own store, built with Zustand. The framework does not know or
// care which library this is. The embedded widget and the full page are two
// instances of the same bundle, so they both read this one store.
export const walletStore = createStore<WalletState>()((set) => ({
  balance: 120,
  transactions: [{ id: 1, label: 'Opening balance (demo)', amount: 120 }],
  credit: (amount, label) =>
    set((state) => ({
      balance: state.balance + amount,
      transactions: [
        { id: state.transactions.length + 1, label, amount },
        ...state.transactions,
      ],
    })),
}));

let connected = false;

/**
 * Connects the store to the shell once, however many wallet instances mount.
 * It is deliberately never disconnected: rewards should arrive even while no
 * wallet screen is showing.
 */
function connect(host: Pick<HostApi, 'state' | 'events' | 'storage'>): void {
  if (connected) {
    return;
  }
  connected = true;

  // The bridge: only the balance leaves the store, and task completions come in.
  bridgeStore(host, walletStore, {
    publish: {
      'wallet:balance': (state) => state.balance,
    },
    on: {
      'tasks:completed': (payload) => {
        const title = (payload as { title?: string } | undefined)?.title;
        walletStore
          .getState()
          .credit(1, `Reward: ${title ?? 'task completed'}`);
      },
    },
  });

  // Storage is private to this mini-app. The example shell keeps it in memory.
  void host.storage.get('wallet').then((saved) => {
    if (saved) {
      walletStore.setState(JSON.parse(saved) as Partial<WalletState>);
    }
  });
  walletStore.subscribe(({ balance, transactions }) => {
    void host.storage.set('wallet', JSON.stringify({ balance, transactions }));
  });
}

export function useWallet(
  host: Pick<HostApi, 'state' | 'events' | 'storage'>,
): WalletState {
  useEffect(() => connect(host), [host]);
  return useSyncExternalStore(walletStore.subscribe, walletStore.getState);
}
