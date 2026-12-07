# Phase 0: Payload-First Security TDD Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: No document outside `/curriculum_modules/{moduleId}` and `/admins/{adminId}` can ever be read or written.
2. **Admin-Only Mutations**: Only a verified administrator (`isAdmin()`) with `request.auth.token.email_verified == true` can create, update, or delete `/curriculum_modules/{moduleId}` or `/admins/{adminId}`.
3. **Public Single-Document Read Only for Published Modules**: Public academic portal visitors can `get` a specific curriculum module document `/curriculum_modules/{moduleId}` only if `isValidId(moduleId)` and `resource.data.visibility == 'public'`.
4. **Strict Schema & Key Validation**: Every write to `/curriculum_modules/{moduleId}` must match the exact key allowlist (`moduleId`, `sourceLabel`, `visibility`, `items`, `authorId`, `createdAt`, `updatedAt`), enforce `authorId == request.auth.uid`, enforce bounded string lengths and array size (`items.size() <= 500`), and enforce server timestamps (`request.time`).
5. **Immutable Audit Fields**: `moduleId` and `createdAt` cannot be modified during `update`.

## 2. The "Dirty Dozen" Payloads

1. **P1 - Unauthenticated Write**: Attempting to create `/curriculum_modules/kalender` with `request.auth == null`.
2. **P2 - Unverified Admin Email Spoof**: Attempting to write `/curriculum_modules/kalender` with email `ya2n.cahyana@gmail.com` but `email_verified: false`.
3. **P3 - Non-Admin Authenticated Write**: Authenticated user (`uid: "student_1"`) attempting to update `/curriculum_modules/jadwal`.
4. **P4 - Shadow Field Injection**: Admin attempting to create `/curriculum_modules/kalender` with an undeclared field `"isHacked": true`.
5. **P5 - Author UID Spoofing**: Admin (`uid: "admin_1"`) attempting to set `"authorId": "other_uid"` on create or update.
6. **P6 - Path ID Mismatch / Poisoning**: Attempting to create `/curriculum_modules/kalender` where `data.moduleId == "jadwal"` or an invalid 200-char ID.
7. **P7 - Unbounded Array Exhaustion**: Admin attempting to write `items` array with 600 elements (`size() > 500`) or non-map first element.
8. **P8 - String Length Overflow**: Admin attempting to write `sourceLabel` with 1000 characters (`size() > 256`).
9. **P9 - Forged Client Timestamp**: Admin attempting to create or update with a client-supplied past/future timestamp instead of `request.time`.
10. **P10 - Immutable Field Mutation**: Admin attempting to mutate `createdAt` or `moduleId` during an `update` on `/curriculum_modules/kalender`.
11. **P11 - Self-Assigned Admin Privilege**: Regular user (`uid: "attacker_1"`) attempting to create `/admins/attacker_1` to grant themselves admin rights.
12. **P12 - Unauthorized Admin Registry Scrape**: Non-admin user attempting to `get` or `list` `/admins/{adminId}`.
