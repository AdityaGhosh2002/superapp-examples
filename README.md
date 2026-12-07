# Super-app framework examples

The smallest useful super app on [`@superapp/framework`](https://github.com/AdityaGhosh2002/superapp-framework#readme): one minimal shell and four small mini-apps, each showing one idea. Read these before the larger [arcade demo](https://github.com/AdityaGhosh2002/superapp-demo#readme).

<p>
  <img src="docs/screenshots/01-home.png" width="230" alt="Home: wallet, progress and clock widgets">
  <img src="docs/screenshots/02-tasks.png" width="230" alt="Tasks page with one task completed">
  <img src="docs/screenshots/03-home-after.png" width="230" alt="Home after completing a task">
</p>

Completing one task (middle) changes two other mini-apps (right): **Progress** shows 1 of 3 because it queries the same SQL table, and **Wallet** shows $121 because its store received an event through the bridge. None of the three imports another.

## What is in here

| Folder | Modes | Permissions | Shows |
|---|---|---|---|
| `shell/` | | | A shell in about 30 lines: a fixed mini-app list, a user, an in-memory SQL engine |
| `miniapps/wallet` | embedded, route | events, state, storage, user | Its own **Zustand** store connected with `bridgeStore` |
| `miniapps/tasks` | route | events, sql, toast | Writing the **shared SQL database**; emitting an event |
| `miniapps/progress` | embedded | sql | Reading another mini-app's table with a live `useSqlQuery` |
| `miniapps/clock` | embedded | none | What happens without a permission: its toast is refused |

## How the pieces connect

```mermaid
flowchart LR
  subgraph Tasks["tasks"]
    T["task list UI"]
  end
  subgraph Progress["progress"]
    P["progress bar"]
  end
  subgraph Wallet["wallet"]
    W["Zustand store<br/>balance, transactions"]
  end
  subgraph Shell["shell: host services"]
    SQL[("host.sql<br/>table tasks")]
    Bus["host.events<br/>tasks:completed"]
    State["host.state<br/>wallet:balance"]
  end

  T -- "run / batch" --> SQL
  SQL -- "useSqlQuery (live)" --> T
  SQL -- "useSqlQuery (live)" --> P
  T -- "emit" --> Bus
  Bus -- "bridgeStore on" --> W
  W -- "bridgeStore publish" --> State
```

### The shell

[shell/src/index.tsx](shell/src/index.tsx) is the whole setup:

```tsx
function createDatabase(): SqlEngine {
  'background only';            // keep SQLite off the thread that draws
  return new SqliteEngine();    // no snapshot store: in memory only
}

root.render(
  <SuperAppProvider
    registry={registry}         // StaticRegistryClient: a list written in shell/src/registry.ts
    user={{ id: 'example', name: 'Example User' }}
    sql={createDatabase}
  >
    <App />
  </SuperAppProvider>,
);
```

There is no registry server. Storage, bundle loading and everything else use the framework's defaults, so all data is lost when the app closes. [shell/src/App.tsx](shell/src/App.tsx) renders the embedded mini-apps with `MiniAppView`, the current route page, and the toast.

### Shared state through a store bridge: wallet

[miniapps/wallet/src/store.ts](miniapps/wallet/src/store.ts) keeps a private Zustand store. The framework never sees the library; `bridgeStore` needs only `getState` and `subscribe`.

```ts
bridgeStore(host, walletStore, {
  // store → shared state: only the balance leaves the store
  publish: { 'wallet:balance': (state) => state.balance },
  // event → store: Tasks announces a completion, the wallet credits $1
  on: {
    'tasks:completed': (payload) =>
      walletStore.getState().credit(1, `Reward: ${payload.title}`),
  },
});
```

- The transaction list never leaves the mini-app. Any other mini-app with the `state` permission could read `wallet:balance` with `useSharedState(host, 'wallet:balance')`.
- The widget on the home screen and the full Wallet page are two instances of one bundle and read the same store.
- The store is also saved to `host.storage`, which is private to the wallet.

The arcade demo shows the other direction (`consume`, shared state into a store) and a Redux store on the same bridge.

### The shared SQL database: tasks and progress

[miniapps/tasks/src/App.tsx](miniapps/tasks/src/App.tsx) owns the `tasks` table:

```ts
// once, in one transaction
host.sql.batch([
  { sql: 'CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, title TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, rewarded INTEGER NOT NULL DEFAULT 0)' },
  { sql: "INSERT INTO tasks (title) SELECT 'Task 1' WHERE NOT EXISTS (SELECT 1 FROM tasks)" },
]);

// the list is a live query: it re-runs after every write
const { rows: tasks } = useSqlQuery<Task>(host, 'SELECT id, title, done, rewarded FROM tasks ORDER BY id');

// writes use placeholders, never string building
host.sql.run('UPDATE tasks SET done = ?, rewarded = ? WHERE id = ?', [1, 1, task.id]);
```

[miniapps/progress/src/App.tsx](miniapps/progress/src/App.tsx) knows nothing about Tasks except the table:

```ts
const { rows, error } = useSqlQuery<Totals>(host, 'SELECT COUNT(*) AS total, SUM(done) AS done FROM tasks');
```

When Tasks writes, the framework notifies everyone subscribed to the database, and Progress queries again. Until Tasks has run once the table does not exist, so the query fails and Progress shows "No tasks yet".

### Permissions: clock

Clock declares no permissions. Tapping it calls `host.toast(...)`, which throws a `PermissionError`; it catches the error with `isPermissionError` and shows that it was refused.

## Running it

The framework is installed from the sibling folder `../framework`.

```sh
npm install
npm run services     # the four mini-app bundles on :3100-3103
npm run shell        # in a second terminal: shell dev server, prints a QR code
```

Scan the QR code with Lynx Explorer on a phone on the same Wi-Fi.

To run it in the Android app from the demo repository instead:

```sh
npm run services
npm run serve -w @superapp/example-shell      # serves the shell on :3000
adb shell am start -n com.superapp.demo/.MainActivity --es bundle http://<computer>:3000/main.lynx.bundle
```

The screenshots above were taken this way on an Android 14 emulator. It has not been run on a physical phone.

```sh
npm run build              # builds all five projects
npm run framework:update   # after changing ../framework: npm installs it as a copy
```
