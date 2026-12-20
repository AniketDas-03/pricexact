# Pricexact Security Specification

## 1. Data Invariants
1. Every document in `price_reports/{reportId}` is a public non-PII market observation (`status == 'published'`) with strictly bounded string lengths, positive price (`pricePerUnit > 0 && pricePerUnit <= 250000`), positive quantity (`quantity > 0 && quantity <= 500000`), valid `role` (`farmer` or `consumer`), and server-enforced timestamps (`request.time`).
2. `price_reports` ownership is immutable: `authorId` must equal `request.auth.uid` on create and remain unchanged on update. Only the original author may update (`pricePerUnit`, `quantity`, `qualityGrade`, `notes`, `updatedAt`) or delete their own report.
3. No email addresses, phone numbers, or street addresses are ever stored in `price_reports` or `predictions`.
4. `users/{userId}` isolates PII (`email`) so only the authenticated owner (`userId == request.auth.uid`) can `get`, `create`, or `update` their own profile. `list` on `users` is permanently denied.
5. `predictions/{predictionId}` is private per user (`ownerId == request.auth.uid`) and immutable after creation (`allow update: if false`).
6. All writes require verified Google authentication (`request.auth != null && request.auth.token.email_verified == true`).

## 2. Adversarial "Dirty Dozen" Payloads
1. **Identity Spoofing on `price_reports` create**: `authorId: "other-user-uid"` while signed in as `user-a` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on `price_reports` create**: extra field `isVerified: true` -> `PERMISSION_DENIED` (`hasOnly`).
3. **Negative or Extreme Price on `price_reports` create**: `pricePerUnit: -50` or `99999999` -> `PERMISSION_DENIED`.
4. **Client Timestamp Forgery on `price_reports` create**: `createdAt` set to past date instead of `request.time` -> `PERMISSION_DENIED`.
5. **Cross-user Edit on `price_reports` update**: `user-b` tries updating `user-a`'s report -> `PERMISSION_DENIED`.
6. **Immutable Field Tampering on `price_reports` update**: `user-a` tries changing `marketArea` or `authorId` -> `PERMISSION_DENIED` (`affectedKeys().hasOnly`).
7. **ID Poisoning on `price_reports` create**: `reportId` containing 300 chars or spaces/slashes -> `PERMISSION_DENIED` (`isValidId`).
8. **Unverified Email Write**: token with `email_verified: false` tries writing to `price_reports` -> `PERMISSION_DENIED`.
9. **Cross-user PII Read on `users/{userId}`**: `user-b` attempts `get` on `users/user-a` -> `PERMISSION_DENIED`.
10. **Blanket User Listing**: any user attempts `list` on `users` -> `PERMISSION_DENIED`.
11. **Prediction Array Flooding**: `keyFactors` with 25 elements or non-string first element -> `PERMISSION_DENIED`.
12. **Prediction Update Attempt**: owner tries mutating an immutable saved forecast -> `PERMISSION_DENIED`.
