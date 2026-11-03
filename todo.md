

## Checkout Phone Persistence Fix
- [x] Trace `customerPhone` from checkout submission through order insert and order reads
- [x] Ensure the live database schema contains the customer phone column and apply a safe migration if needed
- [x] Fix any missing order/admin display or normalization issue
- [x] Add regression coverage for phone persistence
- [x] Run TypeScript checks and the full test suite
