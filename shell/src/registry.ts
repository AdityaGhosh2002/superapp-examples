import { StaticRegistryClient, buildRegistryUrl } from '@superapp/framework/host';
import type { MiniAppManifest } from '@superapp/framework';

// There is no registry server here: the list is written into the shell.
// The bundles are served from this computer, whose address the build preset
// already worked out for its default registry URL, so it is read from there.
const HOST = /^https?:\/\/([^:/]+)/.exec(buildRegistryUrl() ?? '')?.[1] ?? 'localhost';

const bundle = (port: number) => `http://${HOST}:${port}/main.lynx.bundle`;

/** Each port matches that mini-app's lynx.config.ts. */
const MINIAPPS: MiniAppManifest[] = [
  {
    id: 'wallet',
    name: 'Wallet',
    description: 'Its own Zustand store, bridged to shared state and events.',
    version: '0.1.0',
    color: '#2f9e6b',
    modes: ['embedded', 'route'],
    permissions: ['events', 'state', 'storage', 'user'],
    url: bundle(3101),
  },
  {
    id: 'progress',
    name: 'Progress',
    description: 'Reads the tasks table that the Tasks mini-app writes.',
    version: '0.1.0',
    color: '#3b6fd9',
    modes: ['embedded'],
    permissions: ['sql'],
    url: bundle(3100),
  },
  {
    id: 'clock',
    name: 'Clock',
    description: 'No permissions: the shell refuses its toast.',
    version: '0.1.0',
    color: '#7a5cd6',
    modes: ['embedded'],
    permissions: [],
    url: bundle(3103),
  },
  {
    id: 'tasks',
    name: 'Tasks',
    description: 'Keeps its list in the shared SQL database and emits an event per completion.',
    version: '0.1.0',
    color: '#d9892b',
    modes: ['route'],
    permissions: ['events', 'sql', 'toast'],
    url: bundle(3102),
  },
];

export const registry = new StaticRegistryClient(MINIAPPS);
