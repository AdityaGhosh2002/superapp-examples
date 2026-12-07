import { MiniAppView, useSuperApp } from '@superapp/framework/host';

import './App.css';

/** Every embeddable mini-app as a widget, and a button for every page. */
export function App() {
  const { status, error, widgets, pages, host, route, toast } = useSuperApp();

  return (
    <view className="Shell">
      <scroll-view className="Home" scroll-orientation="vertical">
        <view className="Home__header">
          <text className="Home__title">Examples</text>
        </view>

        {status === 'error' && <text className="Home__note">{error}</text>}

        {/* Route mini-apps: opened as pages. */}
        <view className="Launcher">
          {pages.map((app) => (
            <view
              key={app.id}
              className="Launcher__button"
              style={{ backgroundColor: app.color }}
              bindtap={() => host.open(app.id)}
            >
              <text className="Launcher__text">Open {app.name}</text>
            </view>
          ))}
        </view>

        {/* Embedded mini-apps: rendered inline. */}
        {widgets.map((app) => (
          <view key={app.id} className="Widget">
            <MiniAppView app={app} mode="embedded" />
          </view>
        ))}
      </scroll-view>

      {route && (
        <view className="Page">
          <view className="Page__bar">
            <view className="Page__back" bindtap={host.back}>
              <text className="Page__backText">Back</text>
            </view>
            <text className="Page__title">{route.app?.name ?? route.id}</text>
          </view>
          <view className="Page__body">
            {route.app && (
              <MiniAppView
                key={route.key}
                app={route.app}
                mode="route"
                params={route.params}
              />
            )}
          </view>
        </view>
      )}

      {toast && (
        <view className="Toast">
          <text className="Toast__text">{toast.message}</text>
        </view>
      )}
    </view>
  );
}
