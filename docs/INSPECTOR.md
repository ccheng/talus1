# Inspector tabs

Versions, Test, Section and Bulk Shuffle are mutually exclusive. Panels remain
mounted so changing tabs keeps draft values and scroll offsets. Versions is
selected on entering the workspace. The generation button and validation
summary stay outside the scrolling panels. Use arrow keys, Home and End
to navigate. This change supersedes the disclosure and jump controls.

## Independent acceptance

Use the synthetic fixture from e2e/fixtures.ts and seed 10482. Check 1365×900,
1024×768 and 390×844. Confirm one visible panel, keyboard focus, retained
scroll after returning to Versions, section changes while Section stays selected,
bulk overrides and edits preserved after switching. Check invalid data disables
Generate and a valid assessment generates six versions from every tab. Compare
the manifests and 12 Word documents with the previous release. Record build,
viewport, screenshots and steps for failures. Use no classroom assessments.
