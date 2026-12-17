# UI.1 · Compact desktop appearance

Reduce scrolling while teachers author and review assessments. Change screen styling only.
Keep the existing reading order, controls, breakpoints where practical, and document
typography. Defer moving settings, pane resizing and new commands to UI.2.
No changes to data, generation, storage, import or exports.

Check header and navigation height, visible keyboard focus, selection, long text,
and horizontal fit on desktop, tablet and phone. Run the full regression suite.
Review the visual direction and obtain independent acceptance before merging.

## Independent acceptance brief

Compare a local production build of this PR with f73d163 in separate clean profiles.
Use the synthetic assessment from e2e/fixtures.ts, saved once as JSON for both.
At 1365×900 and 1024×768, capture Author, Import, and Versions. Repeat at 390×844.
Tab through actions and settings, switch questions, edit rich text, add a choice,
check bulk shuffle and restore from the same backup. Confirm invalid JSON is rejected.
Import a synthetic Word file with a table and review a warning. Check focus,
selection and clipping, including long labels. Generate six versions with seed
10482 from the unchanged backup on each build. Compare run IDs, ordered question
and choice mappings, keys and all six student and key Word exports for equivalent
content and pagination. Report build hashes, screenshots, results and reproduction
steps for failures. Use no classroom material. Repeat smoke checks after deployment.
