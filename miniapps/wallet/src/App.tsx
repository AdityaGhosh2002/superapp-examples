import type { MiniAppProps } from '@superapp/framework';

import './App.css';
import { useWallet } from './store.js';

/** Wallet supports both modes: a balance card when embedded, a full page as a route. */
export function App({ mode, host }: MiniAppProps) {
  const { balance, transactions, credit } = useWallet(host);
  // Host service: the signed-in user, granted by the `user` permission.
  const user = host.user();

  if (mode === 'embedded') {
    return (
      <view className="Card" bindtap={() => host.open('wallet')}>
        <text className="Card__label">
          {user ? `${user.name}'s wallet` : 'Wallet balance'}
        </text>
        <text className="Card__balance">${balance.toFixed(2)}</text>
        <text className="Card__link">Open wallet</text>
      </view>
    );
  }

  return (
    <scroll-view className="Wallet" scroll-orientation="vertical">
      <text className="Wallet__label">
        {user ? `${user.name}'s balance` : 'Balance'}
      </text>
      <text className="Wallet__balance">${balance.toFixed(2)}</text>
      <view className="Wallet__button" bindtap={() => credit(10, 'Top up')}>
        <text className="Wallet__buttonText">Top up $10</text>
      </view>
      <text className="Wallet__hint">
        Complete a task in the Tasks app to earn a $1 reward.
      </text>

      <text className="Wallet__heading">Transactions</text>
      {transactions.map((txn) => (
        <view key={txn.id} className="Row">
          <text className="Row__label">{txn.label}</text>
          <text className="Row__amount">+${txn.amount.toFixed(2)}</text>
        </view>
      ))}
    </scroll-view>
  );
}
