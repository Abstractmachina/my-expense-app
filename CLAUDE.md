# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

`my-expense-app` (shown on the phone as "Tao's Log") is a mobile-first Expo (React Native) app for tracking personal expenses and productive hours. It targets iOS and Android from one codebase. The backend is a Payload CMS instance.

Current state:

- **Overview** (home tab): summary figures for the current month's expenses.
- **Expenses**: monthly list by date or category, plus add, edit and delete, all stored in Payload. The batch "Change Category" action is not finished: `updateExpenses()` always throws until its endpoint exists.
- **Hours**: log productive hours by painting a day grid, with week and month summaries. Stored in Payload, and usable offline. Its categories are managed in the Payload admin panel.
- **Climbing**: plan training cycles, log sessions and outdoor climbs, and follow the season. Stored in Payload, and usable offline.

## Behavior Guidelines

- Always present your plan and wait for confirmation before making any changes.
- Before starting any task that touches more than one file, summarize your plan in bullet points and wait for confirmation.
- Use TypeScript's strict mode conventions throughout. No `any` types without a comment explaining why.
- When adding new functions, include a JSDoc comment with param types and return type.
- Add unit tests for every new function and integration tests for every new component. Put all tests under the root `__tests__/` folder, mirroring the `src/` path and named `[filename].test.ts` or `[filename].test.tsx` (e.g. `src/auth/payload.ts` → `__tests__/auth/payload.test.ts`, `src/app/setup.tsx` → `__tests__/app/setup.test.tsx`). Don't colocate tests under `src/app/`, since Expo Router treats every file there as a route.
- if you work on existing code and you notice that tests are missing, notify the user and propose to add tests.
- Keep responses short. No preamble. Get to the output.
- If a task is ambiguous, ask one clarifying question — not five.

## Hard Rules

- Never modify anything in /src/auth/ without explicit confirmation. Auth changes require a separate review step.
- Don't install new npm packages without asking first. List what you'd install and why, then wait.
<!-- - Never write inline styles. All styling goes through the design system tokens in /src/styles/tokens.ts. -->
- Don't delete files. Mark them as deprecated with a comment instead, and flag them for manual removal.
- All modifications need to follow the set coding style guide. If no project-specific file is found, use the default as set in VS Code.

## Commands

Package manager is pnpm (`pnpm-lock.yaml`). Scripts are thin wrappers around `expo`.

- `pnpm start` — Expo dev server; press `a`, `i`, or `w` in the terminal to open a target.
- `pnpm android` / `pnpm ios` — `expo run:*`: builds and installs a **debug** app. It has no JS bundle inside, so without a running Metro server it stays on the splash screen.
- `pnpm android:release` — builds a standalone app that runs without Metro and installs it on the connected phone. The APK is also in `android/app/build/outputs/apk/release/`. It is signed with the debug key, so not for the Play Store.
- The `android/` folder is generated from `app.json` and gitignored, but builds don't regenerate it while it exists. Native settings changed in `app.json`, such as the app name, must also be changed there (name: `app_name` in `android/app/src/main/res/values/strings.xml`). Don't change `package`: it would install as a separate app without the stored data.
- Type check: `pnpm exec tsc --noEmit`. Two known errors: `src/components/animated/Loader.tsx`, and `src/hooks/use-theme.ts` (deprecated). Anything else is new.
- `pnpm lint` does not work yet: there is no ESLint config and no ESLint dependency, so `expo lint` will prompt for setup.
- `pnpm test` runs Jest (`jest-expo` preset). Single file: `pnpm test path/to/file.test.ts`. Pattern: `pnpm test -t "name"`. Packages that ship ES modules must be added to `transformIgnorePatterns` in `package.json`, or mocked in the test.
- `pnpm reset-project` moves the starter code out of `src/app`. Don't run it unless the user asks.

## Architecture

**Routing.** expo-router with file-based routes under `src/app`. `package.json` sets `main` to `expo-router/entry`. `app.json` enables `typedRoutes` and `reactCompiler`. The tabs are in `src/app/(tabs)/`: `index`, `expenses`, `hours` and `climbing` (a stack of its own: overview, `plan`, `day/[date]`, `goal`, `exercises`, `season`). `src/app/edit-expense.tsx` is a modal over them (`?id=<id>` edits, no id adds). Route files stay thin; screens live in `src/components/screens/`.

**Auth gate (the core flow).** `src/app/_layout.tsx` reads the SecureStore key `backend_api_key` once, on mount:

- No key: renders `<Slot />` and redirects to `/setup` (`src/app/setup.tsx`), which saves the key to SecureStore.
- Key present: renders a `Stack` with the tabs (`src/components/app-tabs.tsx`, a `NativeTabs`) and the `edit-expense` modal, and redirects away from `/setup`.
- Setup verifies the key with `verifyApiKey()` (`src/auth/payload.ts`) before saving it. On success it calls `useApiKeySaved()` (`src/auth/api-key-context.tsx`), which the layout provides to set `hasKey` immediately, so no restart is needed.
- Setup also stores `user_name` and `user_email` from the verify response (`/api/verify-user`) in SecureStore.

**Data layer.** Server state goes through React Query. The `QueryClient` is set up in `src/lib/queryClient.ts` and provided in `src/app/_layout.tsx`. `src/lib/` is split by role:

- `fetchers/` reads and `serverActions/` writes. Expense and hours data is only read or written here, never from a screen; auth is separate.
- `queries/` and `mutations/` wrap them in hooks for the screens.
- New requests go through `payloadRequest()` (`src/lib/payloadRequest.ts`); expenses still call `fetch` themselves.
- Payload requests send `Authorization: users API-Key <key>`, with the key read from SecureStore. Document types are in `src/payload-types.ts`.

**Backend URL.** The app reads `EXPO_PUBLIC_BACKEND_URL` from `.env.local` (gitignored). Expo only exposes `EXPO_PUBLIC_*` variables to client code.

**Hours.** The screen is in `src/components/screens/hours/`, its pure logic in `src/util/hours/`.

- A day is 96 quarter-hour slots (`DaySlots` in `src/lib/types/hours.ts`), each a category id or null. Payload stores a day as blocks of minutes; `blocksToSlots()` and `slotsToBlocks()` convert. A day with a block off the quarter hour is shown as unreadable, so it is never overwritten.
- Hours are loaded per month (query key `["hours", "yyyy-mm"]`), shared by all three views.
- Categories come from the `hourCategories` collection, with their own hex colors, so set those with `style`, not a class. Archived ones can't be painted, but still count.
- **Offline:** saves are queued as React Query mutations and kept in AsyncStorage with the loaded months, so they survive a restart. Only hours and their categories do this; other queries use `networkMode: "always"`. Changing `SaveHoursVariables` or `HoursMonth` breaks what is already stored on the phone, so set a new `buster` in `persistOptions` (this drops unsent hours) or handle the old form.
- Dragging the cells paints; dragging the hour numbers scrolls, as do the Earlier and Later buttons. Keep these two gestures separate.

**Climbing.** Screens in `src/components/screens/climbing/`, pure logic in `src/util/climbing/`, shared look in `src/components/neon/`.

- All cycles, sessions and climbs are one query. Change them only with `save()` from `useClimbing()`: it gets the latest data and returns the entries to store (null deletes). Screens update at once; a message shows Undo.
- **Sample data:** `CLIMBING_SOURCE` (`src/lib/climbingSource.ts`) is `"mock"` unless `EXPO_PUBLIC_CLIMBING_SOURCE=live`. It is part of the query and mutation keys, so made-up entries never reach the real database. `.env.local` sets it to `live`; without that line the app silently shows sample data.
- Saves are queued and kept like those of Hours, but are never given up, even if the backend refuses. Changing `ClimbingChange` or `ClimbingData` needs a new `buster` too.
- On the overview, holding a day drags it and a quick swipe scrolls the page.

**Theming.**

- Colors are CSS variables in `src/global.css`, exposed as Tailwind classes in `tailwind.config.js` and used through NativeWind. `src/lib/theme.ts` mirrors the main palette, and a test checks that they match. `src/constants/theme.ts` only holds layout constants.
- Use `ThemedText` / `ThemedView` and the Tailwind classes rather than hardcoded colors. `useTheme()` is deprecated.
- The light palette (`bg-*`, `fg-*`, `primary-300` and so on) is still placeholder magenta.
- Expense category colors are hex values (`CATEGORY_COLORS`), so set them with `style`, not a class.
- Climbing, Hours and Expenses use the shared components in `src/components/neon/`, with the `neon-*` colors and fonts (`NeonText`). They are always dark. The `NEON` constant in `src/lib/theme.ts` mirrors them for SVG and native props, and a test checks that they match. Its session type colors are in `SESSION_TYPES`.
- There is no web target. Don't add `.web.ts` / `.web.tsx` siblings.

**Path aliases.** `@/*` maps to `src/*` and `@/assets/*` maps to `assets/*` (see `tsconfig.json`).
