# UI.4 · Hierarchical authoring

A. Select assessment and sections independently of disclosure. Keep Versions and
Bulk Shuffle in the inspector. Disable question controls outside question editing.
B. Create and edit groups and membership without modifying the backup schema.
C. Group consecutive standalone questions in either direction with Shift-click
and a contextual action. Keep a keyboard and touch range picker. Show read-only
shared material above each child.

Independent QA: use the synthetic fixture in e2e/fixtures.ts and seed 10482.
Compare six versions, keys and manifests with fcfacea. Check desktop and phone,
new and imported tests, section deletion, group creation, reorder, ungroup
destination, cross-boundary rejection, previews and restored JSON. Record
build and failures. No classroom fixtures. Roll back via a revert of the UI PR.
