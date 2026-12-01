# 23: Align cards, collection, decks and desktop solo play

**Status:** in-progress

**What to build:** Apply the December 1, 2026 adopted split: website cards/collection/deckbuilding, desktop those features plus local solo simulation. Learn to Play is removed from both products. Collection tracking supersedes the original desktop deferral.

- [x] Local collection quantities are editable, persisted in SQLite and independent of hosted accounts.
- [x] Public card browsing offers owned/not-owned filters; the editor compares its current draft with owned quantities using the hosted alternate-printing name aggregation.
- [x] Invalid input and stale writes preserve committed counts; failed saves retain the visible draft, and reload explicitly confirms replacing unsaved edits.
- [x] Quantities survive profile backups/restores. The schema-nine migration from seven/eight validates predecessor structure and creates a recovery copy before profile activation; saved decks/games remain intact.
- [x] Desktop navigation contains Cards, Collection, My decks and Fight a bot, with no Learn to Play feature or promise.
- [x] Current verification and broader platform/release gaps are recorded without claiming publication.

## Plan and evidence

- Storage and IPC: src/collections.ts, src/contract.ts, application.ts, main.ts, preload.ts. Card UUID keys and quantities 0..99999 use the website's collection limits; the service enforces them and a 20,000-entry bound.
- UI: renderer/collection-provider.tsx serializes saves and preserves retries; catalog-screen.tsx exposes quantity editing and recovery; Catalog supports ownership filtering; renderer/collection-match.tsx reuses lib/collection.ts for deck missing-card summaries.
- Compatibility: profile-database.ts, profile-location.ts, startup.ts and profile-archive.ts adopt schema nine. Archive validation checks exact trusted schema and singleton collection contents. Existing predecessor tests now create true schema-seven fixtures by dropping the new table before downgrading.
- Tests: new collection.test.ts covers persistence/reopen, stale/invalid writes, archive roundtrip with counts, malformed quantities and schema-eight recovery migration. Existing 46 profile/backup/archive/restore/upgrade/service-startup tests pass. Typecheck, build and local Windows package:dir pass.
- Native UI: test:collection-ui passes editing, owned/missing filters, restart persistence, live deck comparison, deliberately induced conflict/cancel/reload, and read-failure/reload recovery on disposable profiles. test:desktop passes expanded preload capability allowlist, sandbox/isolation, save/conflict and deck persistence. The native collection check also saves a real profile backup through the packaged Backups UI and verifies schema nine plus retained collection counts in the ZIP database. Screenshots: .local/collection-ui.png.
- Final broader desktop/core run: 192 checks, 191 passed, 0 failed, 1 Linux-only skip (66.4 seconds), selecting tests/*.test.ts except deckscape-simulator-* and bot-roster-game. Log: .local/collection-active-verify.log. The earlier full npm verify passed typecheck and all four deterministic roster games reached real outcomes, but was stopped while unchanged copied simulator-bot tests continued; full-suite completion is not claimed. Log: .local/collection-verify.log. Tests use temporary profiles; no player profile, commit, push, deployment or release was changed.
- Published v0.2.2 predates collection implementation. This working source/local test package is distinct from the downloadable preview and must be separately qualified/published under explicit authorization. macOS/Linux collection UI and installed upgrade behavior are not yet certified.

## Comments

December 1: Independent review found that collection reload had to reread service state after initial read errors and revision conflicts, and the native preload capability assertion needed new collection methods. Both were corrected and exercised with real Electron UI. The adopted official-source fallback to Deckscape catalog/artwork remains unchanged.

## Resume here

- Current slice: implemented locally and ready for review, including native Windows collection editing/recovery/restart/backup proof. No known in-scope defect remains after self-review and independent review.
- Remaining evidence: full copied simulator suite completion; native solo entry smoke needs its missing .local/catalog-live.json referenced profile.sqlite fixture repaired or regenerated (tools/prepare-solo-ui.ts:14 failed before launch). macOS/Linux collection UI and installed predecessor upgrade need platform qualification before a player release.
- Next step: review the local diff and integrated HQ report, then arrange separately authorized commit/release qualification. Published v0.2.2 still lacks these collection changes.

## Authorized0.2.3 preview release

On December1 the user authorized committing the website and desktop alignment work and posting the downloadable app tag release. The package and lockfile are version0.2.3. Fresh typecheck and13 collection/upgrade/release checks pass. Publish through the existing tag-only workflow with all four installer checks; keep unsigned-preview status. The exact commit, run and final release are recorded in the integrated HQ review. Website publication is separate.
