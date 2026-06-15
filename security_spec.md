# Security Specification for Happy Receipt Assistant

## 1. Data Invariants
- A receipt must have a valid owner ID.
- Users can only read, create, update, or delete their own receipts.
- All amounts must be non-negative.
- Timestamps must be numbers.

## 2. The "Dirty Dozen" Payloads (Rejected)
1. Creating a receipt with someone else's `ownerId`.
2. Reading a receipt without being signed in.
3. Reading another user's receipt.
4. Updating a receipt to change the `ownerId`.
5. Creating a receipt with a negative total amount.
6. Injecting a massive string into `storeName`.
7. Updating a receipt with a ghost field not in the schema.
8. Deleting a receipt owned by another user.
9. Creating a receipt without required fields (e.g., items).
10. Spoofing `createdAt` to a future date (though simple rules might allow this, we'll check types).
11. Large item price (Denial of Wallet check).
12. Invalid receipt ID format.

## 3. Test Runner (Conceptual)
Verified through logic analysis in rules drafting.
