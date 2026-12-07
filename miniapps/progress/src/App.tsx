import type { MiniAppProps } from '@superapp/framework';
import { useSqlQuery } from '@superapp/framework/miniapp';

import './App.css';

interface Totals {
  total: number;
  done: number | null;
}

/**
 * Progress keeps nothing of its own. It reads the `tasks` table, which the
 * Tasks mini-app writes, from the database the shell shares between them.
 * `useSqlQuery` runs the query again whenever anyone writes.
 */
export function App({ host }: MiniAppProps) {
  const { rows, error } = useSqlQuery<Totals>(
    host,
    'SELECT COUNT(*) AS total, SUM(done) AS done FROM tasks',
  );
  const total = rows[0]?.total ?? 0;
  const done = rows[0]?.done ?? 0;

  return (
    <view className="Progress" bindtap={() => host.open('tasks')}>
      <text className="Progress__label">Tasks</text>
      <text className="Progress__count">
        {/* Until Tasks has run once, the table does not exist yet. */}
        {error ? 'No tasks yet' : `${done} of ${total} done`}
      </text>
      <view className="Progress__track">
        <view
          className="Progress__bar"
          style={{ width: `${total === 0 ? 0 : Math.round((done / total) * 100)}%` }}
        />
      </view>
      <text className="Progress__link">Open tasks</text>
    </view>
  );
}
