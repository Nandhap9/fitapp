# FitLife AI Firestore Security Specification

## 1. Data Invariants
- Every user profile and subcollection record under `/users/{userId}` belongs strictly to the authenticated Firebase user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
- Every document's `uid` field must match both `request.auth.uid` and the parent `{userId}` path parameter, and cannot be reassigned on update.
- All path document IDs (`userId`, `entryId`, `logId`, `dateId`, `settingId`, `favId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
- All string fields have strict `.size()` upper bounds, numeric biometrics/macros have sane physiological bounds, and bounded arrays (e.g. `completedMealSlots`, `slots`) enforce `.size() <= 20`.
- Unknown or shadow fields are rejected via `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## 2. Adversarial "Dirty Dozen" Payloads Blocked
1. Unauthenticated read or write on `/users/{userId}`.
2. Unverified email (`email_verified == false`) attempting to create or update `/users/{userId}`.
3. Cross-user read (`get` or `list`) on `/users/otherUser/foodLogs`.
4. Spoofed `uid` field (`uid: "victim"`) inside `/users/attacker/foodLogs/{id}`.
5. Ghost/shadow privilege field (`isAdmin: true`, `role: "admin"`) injected into `/users/{userId}`.
6. Oversized `userId` or `entryId` (> 128 chars or containing slashes/spaces).
7. Oversized `allergies` (> 300 chars) or `name` (> 160 chars) payload poisoning.
8. Negative or absurd `calories` (< 0 or > 20000) or `waterGoalMl` (< 500 or > 10000).
9. Reassigning `uid` during an `update` on `/users/{userId}` or any subcollection document.
10. Unbounded array (`completedMealSlots` with > 20 items) on `dailyMetrics`.
11. Invalid `fitnessGoal` or `mealType` enum string outside the allowed set.
12. Cross-user `delete` attempt on `/users/victim/weightLogs/{id}`.
