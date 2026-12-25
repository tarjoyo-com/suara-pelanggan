# Security Specification — Turja Computer Survei & Analitik

## 1. Data Invariants
1. **Strict Result Confidentiality**: Unauthenticated customers and non-admin authenticated users may NEVER `get`, `list`, `update`, or `delete` any document in `/responses/{responseId}`. Only a verified store admin (`isAdmin()`) may inspect survey results.
2. **Public Submission Integrity**: Customers may `create` a document in `/responses/{responseId}` only if it strictly matches all required and allowed keys, passes type/range checks (scores `0..5`), caps text/array sizes, uses `submittedAt == request.time`, and sets `isSample == false`.
3. **Admin-Only Question Authoring**: Only verified admins (`request.auth.token.email_verified == true` and either bootstrapped owner email `tarjoyo.com@gmail.com` or existing `/admins/{uid}` document) may `create`, `update`, or `delete` `/questions/{questionId}` or `/settings/{settingId}`.
4. **Draft Question Isolation**: Customers can only read/list `/questions/{questionId}` documents where `active == true`. Inactive/draft questions remain private to admins.
5. **Immutable Audit Timestamps**: `createdAt` on `/questions` and `/admins` cannot change after creation. `submittedAt` and `updatedAt` must always equal `request.time`.
6. **ID Poisoning Prevention**: Every single-document path operation validates `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, length `1..128`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Be Denied)
1. Unauthenticated `list` on `/responses` (customer trying to see survey results after submitting).
2. Non-admin signed-in user `get` on `/responses/resp_1`.
3. Spoofed email admin (`email == "tarjoyo.com@gmail.com"`, `email_verified == false`) `list` on `/responses`.
4. Customer `create` on `/responses/resp_bad` with shadow field `{ ..., isAdmin: true }`.
5. Customer `create` on `/responses/resp_bad` with out-of-range score `{ ..., satisfactionScore: 99 }`.
6. Customer `create` on `/responses/resp_bad` with forged timestamp (`submittedAt` != `request.time`).
7. Customer `create` on `/responses/resp_bad` setting `isSample: true`.
8. Customer `create` on `/responses/resp_bad` with 5000-character `suggestionText` (> 1000 limit).
9. Customer `create` on `/questions/q_hack` attempting to inject fake survey questions.
10. Customer `list` on `/questions` including `active == false` draft questions.
11. Admin `update` on `/questions/q_1` modifying immutable `createdAt`.
12. Non-owner user `create` on `/admins/{uid}` attempting self-promotion to admin.
