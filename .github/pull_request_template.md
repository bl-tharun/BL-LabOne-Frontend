<!-- PR title: "BLO-xx: short imperative summary" -->

**Task:** BLO-
**Requirements:** <!-- e.g. TS-01, TSK-02, NFR-09 -->

## What changed
<!-- Add before/after screenshots for any visible change, at 1280 px and 390 px. -->

## Why
<!-- Context a reviewer needs. If this makes or changes a decision, add it to BL-LabOne-Backend/DECISIONS.md. -->

## How it was tested

## Checklist
- [ ] Title and branch carry the task ID (`BLO-xx`)
- [ ] Matches the prototype (`BL-LabOne.html`): layout, components, colours, design tokens
- [ ] Works at 1280 px and 390 px; keyboard use, labels and contrast meet WCAG 2.1 AA
- [ ] Uses the backend API as documented (`/api/v1`, problem-JSON errors handled, 404 shown as "not found")
- [ ] Hiding a button is not the access check: the backend still enforces scope
- [ ] Loading, empty and error states handled
- [ ] Tests added or updated (unit, and Playwright where a user story is touched)
- [ ] No secrets, tokens or real personal data in code, fixtures or logs
- [ ] Decision log updated if a decision was made or changed
