# Security Specification — Personal Planner Cloud Sync

## 1. Data Invariants
- Every planner state document lives strictly at `/users/{userId}/planner/state`.
- Only the authenticated, email-verified user whose `request.auth.uid == userId` can read, create, update, or delete their own planner document.
- No collection-level listing (`allow list`) is granted anywhere in the ruleset.
- `ownerUid` and `createdAt` are immutable after creation; `updatedAt` must always equal `request.time`.
- All strings and arrays have explicit size bounds matching `firebase-blueprint.json`.
- `plans` is a native map keyed by 4-digit year; no base64 image blobs are stored in Firestore (local vision board uploads stay in browser storage).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated read of `/users/alice/planner/state`
2. Authenticated user `bob` reading `/users/alice/planner/state`
3. Unverified email user (`email_verified: false`) creating `/users/alice/planner/state`
4. Identity spoofing: `alice` creating doc with `ownerUid: "bob"`
5. Shadow field injection on create (`extraField: "evil"`, `isAdmin: true`)
6. Shadow field injection on update (`isAdmin: true`)
7. Mutating immutable `ownerUid` on update
8. Mutating immutable `createdAt` on update
9. Client-forged `updatedAt` timestamp (not equal to `request.time`)
10. Oversized `note` field (`> 10000` chars)
11. Oversized `leetcode` array (`> 500` items) or `orgs` array (`> 30` items)
12. Invalid path ID containing illegal characters (`bad$id`) or listing `/users/alice/planner`
