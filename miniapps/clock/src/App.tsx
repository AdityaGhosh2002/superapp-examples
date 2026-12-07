import { useEffect, useState } from '@lynx-js/react';
import type { MiniAppProps } from '@superapp/framework';
import { isPermissionError } from '@superapp/framework/miniapp';

import './App.css';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Clock is embedded-only: a small widget for the shell's home screen. */
export function App({ host }: MiniAppProps) {
  const [now, setNow] = useState(() => new Date());
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // The clock declares no permissions, so the shell refuses this toast.
  const tryToast = () => {
    try {
      host.toast('Hello from the clock');
    } catch (error) {
      if (!isPermissionError(error)) {
        throw error;
      }
      setBlocked(true);
    }
  };

  return (
    <view className="Clock" bindtap={tryToast}>
      <text className="Clock__label">Local time</text>
      <text className="Clock__time">
        {pad(now.getHours())}:{pad(now.getMinutes())}:{pad(now.getSeconds())}
      </text>
      <text className={blocked ? 'Clock__note Clock__note--blocked' : 'Clock__note'}>
        {blocked
          ? 'Blocked by the shell: this mini-app has no "toast" permission.'
          : 'Tap to try showing a toast without permission.'}
      </text>
    </view>
  );
}
