# Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: A user document at `/users/{userId}` may only be read (`get`), created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId`. Collection listing (`list`) on `/users` is strictly forbidden.
2. **Master Gate Relational Integrity**: A counseling message at `/users/{userId}/messages/{messageId}` cannot be created, read, or listed unless the parent `/users/{userId}` document exists and `request.auth.uid == userId`.
3. **Immutability & Temporal Integrity**: `uid`, `userId`, and `createdAt` are immutable once created. All `createdAt` and `updatedAt` timestamps must match `request.time`.
4. **Strict Schema & Size Bounds**: Extra shadow fields are rejected (`hasOnly`), IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), `name` is `1..80` chars, `email` is `3..160` chars, `role` is `'user'` or `'assistant'`, and `content` is `1..8000` chars.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Read**: `get /users/user123` with `auth == null`.
2. **Cross-User PII Read**: `get /users/victimUid` as authenticated `attackerUid`.
3. **Collection Scrape**: `list /users` as any authenticated user.
4. **UID Spoofing on Create**: `create /users/attackerUid` with `{ uid: "victimUid", name: "X", email: "a@b.c", createdAt: request.time, updatedAt: request.time }`.
5. **Shadow Field Injection**: `create /users/attackerUid` with `{ uid: "attackerUid", name: "X", email: "a@b.c", isAdmin: true, createdAt: request.time, updatedAt: request.time }`.
6. **Unverified Email Write**: `create /users/user123` where `request.auth.token.email_verified == false`.
7. **Timestamp Forgery**: `create /users/user123` with `createdAt` set to a past client timestamp instead of `request.time`.
8. **Immutable Field Mutation**: `update /users/user123` attempting to change `uid` or `createdAt`.
9. **Oversized Value Poisoning**: `create /users/user123` with `name` of 500 characters (`> 80`).
10. **Orphaned Subcollection Write**: `create /users/user123/messages/msg1` when `/users/user123` does not exist.
11. **Invalid Role Injection**: `create /users/user123/messages/msg1` with `role: "system"`.
12. **ID Poisoning**: `create /users/user123/messages/bad$id..with.chars` failing `isValidId()`.
