## What changed

<!-- One paragraph. What does the academy get that it did not have before? -->

## Why

<!-- The problem, not the patch. Link the issue if there is one. -->

Closes #

## Data contract

- [ ] No migration needed
- [ ] Adds a migration (next number in `supabase/migrations/`, never edits a shipped one)
- [ ] Touches Row Level Security — the policy change is described below

<!-- If RLS changed: which role gains or loses which rows, and why that is safe. -->

## Checks

- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`

## Interface

- [ ] No user-facing strings changed
- [ ] New strings added to **all three** dictionaries (`uz`, `en`, `ru`)

## Notes for the reviewer

<!-- Trade-offs taken, anything deliberately left out, anything to look at twice. -->
