import { root } from '@lynx-js/react';
import { SuperAppProvider } from '@superapp/framework/host';
import type { SqlEngine } from '@superapp/framework/host';
import { SqliteEngine } from '@superapp/framework/sqlite';

import { App } from './App.js';
import { renderError, renderLoading } from './miniAppUi.js';
import { registry } from './registry.js';

/** The engine behind `host.sql`: SQLite inside the app, in memory only. */
function createDatabase(): SqlEngine {
  // Keeps SQLite out of the thread that draws.
  'background only';
  return new SqliteEngine();
}

// The smallest useful shell: a fixed list of mini-apps, a signed-in user and
// a SQL engine. Storage, bundle loading and the rest use the framework's defaults.
root.render(
  <SuperAppProvider
    registry={registry}
    user={{ id: 'example', name: 'Example User' }}
    sql={createDatabase}
    renderLoading={renderLoading}
    renderError={renderError}
  >
    <App />
  </SuperAppProvider>,
);

if (import.meta.webpackHot) {
  import.meta.webpackHot.accept();
}
