# Sherma context

Fork of Proton WebClients trimmed to one app: the Proton Pass browser extension, branded "Sherma" (v0.1.0). pnpm monorepo, TypeScript, webpack, GPL-3.0.

## Layout
- `applications/pass-extension`: the extension (`manifest-chrome.json`, `manifest-firefox.json`, `manifest-safari.json`, `webpack.config.ts`, `src/`, `tools/`)
- `packages/*`: shared libraries (`@proton/*`), about 60
- `pnpm-workspace.yaml`: dependency catalog (strict), `minimumReleaseAge: 10080`, `allowBuilds`
- `patches/`: pnpm patched dependencies
- `knip.json`, `turbo.json`, `renovate.json`: tooling

## Build (Chrome)
```
pnpm install --frozen-lockfile --config.minimumReleaseAge=0 --config.manage-package-manager-versions=false
cd applications/pass-extension
NODE_OPTIONS=--max-old-space-size=8192 pnpm run build:extension --config.manage-package-manager-versions=false
```
Output: `applications/pass-extension/dist` (about 28 MB). Load unpacked.

- Targets: `BUILD_TARGET=chrome|firefox`. `build:extension:ff` makes the Firefox release build, `build:extension:dev` uses `API_ENV=proton.black`, `start` runs the dev server.
- Release builds strip sourcemaps via `tools/release.sh` when `RELEASE` is set.
- The flags above are needed because `packageManager` pins pnpm 12.25.1 and the lockfile holds packages younger than the 7-day release-age rule. Drop them once those versions age past 7 days.
- pnpm holds back the `@reduxjs/toolkit` "skills" install script until approved. Not needed for the build.
- The build prints `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION` once before webpack starts. Webpack still compiles (3 size warnings only).

## Chrome manifest
Permissions: activeTab, alarms, offscreen, scripting, storage, unlimitedStorage, webNavigation, webRequest. Host access: `http://*/*`, `https://*/*`. Optional: privacy, webRequestAuthProvider, clipboardRead, clipboardWrite.

## Status
- Built and loaded unpacked in the container Chromium alongside Cswap.
- Not reviewed: how the fork differs from upstream Proton.
