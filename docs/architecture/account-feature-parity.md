# Account feature parity (Web dashboard vs Desktop launcher)

Source of truth: `packages/api-client/src/features.ts` (`ACCOUNT_FEATURES`).
Guard: `tests/account-parity.test.ts` fails when the declared status differs from
the code, when a registry method does not exist, or when a new non-admin
`KlymonClient` method is not assigned to a feature.

Adding an account feature: API endpoint -> `KlymonClient` method -> add to
`ACCOUNT_FEATURES` -> use it in web and/or desktop -> run `pnpm test`.

## Architecture

- Both clients already share `@klymon/api-client` (typed `/v1` client), `@klymon/shared-types`
  and `@klymon/progression`. Desktop calls the client from the Electron main process
  (`apps/desktop/src/main/services/platform.ts`) and exposes it to the renderer over typed IPC
  (`packages/shared-types/src/ipc.ts`, zod schemas in `ipc-schemas.ts`); web calls it directly.
- Divergence comes from the UI layer, not the contracts: each new API feature got a web page
  first and the desktop IPC channel/page was never added. No second API client exists.
- Backend stays authoritative. Known exception: progression/quests are client-reported
  (`ProgressionSnapshot`, schema.prisma) and only displayed; claims are launcher-acked.

## Matrix (status measured from code, not assumed)

| Feature | API | Web | Desktop | Category | Missing work |
|---|---|---|---|---|---|
| Sign in / register | yes | complete | complete | FULL_PARITY | - |
| Profile | yes | partial | partial | INCONSISTENT | web lacks `myProfile` (uses `me`), desktop lacks public profile view |
| Aliases | yes | complete | complete | FULL_PARITY | - |
| Minecraft links | yes | partial | partial | FULL_PARITY (minus `syncMinecraft`, unused by both) | wire sync button |
| Skins | yes | partial | complete | PARTIAL_WEB | web lacks `getSkin` (detail) |
| Wallet / transactions | yes | complete | complete | FULL_PARITY | - |
| Inventory / shop / equip | yes | complete | complete | FULL_PARITY | - |
| Import local cosmetics | yes | n/a | complete | PLATFORM_SPECIFIC | local files only exist on launcher |
| Quests / progression | yes | partial | partial | PLATFORM_SPECIFIC | by design: launcher reports/acks, web requests claims |
| Security (password, email, 2FA, recovery codes, disable/delete) | yes | complete | complete | FULL_PARITY | - |
| Email-link flows (verify, reset) | yes | complete | n/a | PLATFORM_SPECIFIC | emailed link opens the web; launcher links to it |
| Sessions & devices | yes | complete | complete | FULL_PARITY | - |
| Device link / handoff | yes | partial | partial | FULL_PARITY (split roles) | web `/devices` approves codes (was a redirect to /security, so codes could not be approved) |
| Marketplace browsing | yes | partial | complete | PARTIAL_WEB | web lacks `addonVersions` (detail already includes versions) |
| Addon publishing | yes | partial | n/a | PLATFORM_SPECIFIC | needs signing keys + file upload: web only; web lacks `updateAddon` UI |
| Cloud sync | yes | partial | partial | INCONSISTENT | web: version detail only (rename added); desktop: profile CRUD, version history |
| Friends | yes (new) | complete | complete | FULL_PARITY | - |
| Notifications | yes (new) | complete | complete | FULL_PARITY | no push: clients poll on page open |
| Achievements | yes (new) | complete | complete | FULL_PARITY | rules derive from server data only |
| Weekly/daily missions | no (quests are launcher-reported) | partial | partial | API_MISSING | server-side verification |

## Security notes found

- Progression snapshots and quest completion are client-reported: a modified launcher can
  claim anything. Fix requires server-verified events (separate design).
- Fixed: device-code approval had no web UI; `verificationUri` pointed to `/devices`, which redirected to `/security`.
