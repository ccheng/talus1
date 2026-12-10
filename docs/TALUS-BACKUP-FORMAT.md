# Talus portable assessment backup — interchange specification v1

Source baseline: Talus application 0.4.0, `src/model.ts` blob `19b33c93fd61bed7cfb2ec12a081d6f93286edea`, `src/storage.ts` blob `c17124095706df6f246d11c738ced51bc2afdb3e`, `src/wordReceiptFiles.ts` blob `40c782d8964be78dd7f1065c83a95ea1ec9661f3`, `src/generate.ts` blob `b843fcd178f33f20661ca3d00e34524f4991d8d8`. Repository: https://github.com/ccheng/talus1. Schema version is independent of application version.

## Scope and conformance

`*.talus.json` is UTF-8 JSON containing a single master assessment, not a ZIP, a generated exam, or an AI annotation exchange. Use [talus-backup-v1.schema.json](../public/schema/talus-backup-v1.schema.json) (JSON Schema Draft 2020-12) for structural validation. The canonical interchange profile disallows unknown properties at fixed object levels to catch misspellings; the current Talus Zod JSON importer strips unknown properties instead. Optional fields should be omitted, not null. A structurally valid incomplete draft is intentionally allowed. Talus's `validateMaster` and generation/restore routines remain authoritative for semantic validity. This schema does not sanitize HTML, establish correctness of answers, verify source fidelity, or authenticate a file.

## Field reference

Required fields are listed first; optional fields are marked with `?`. Types and numeric bounds are enforced by the companion schema.

| Object | Fields and semantics |
|---|---|
| Master | `schemaVersion` = 1; `id` nonempty string; `title` string; `instructions` HTML; `sections` ordered array; `updatedAt` string (use UTC ISO 8601); `generationSettings?`, `wordLayout?`, `lastGeneration?`, `importWarnings?`, `showQuestionMarks?`, `wordQuestionNumbers?`, `wordReceiptFiles?` |
| Section | `id`, `title`, `proficiency` (free text, may be empty), `instructions` HTML, `shuffleQuestions` boolean, `items` ordered array of slots/groups |
| Slot | `kind` = `slot`, `id`, `shufflePosition` boolean, `variants` ordered array of alternative versions of one question position |
| Group | `kind` = `group`, `id`, `sharedHtml` HTML, `shuffleWithinGroup` boolean, `items` array of slots only (not nested groups), `rangeLabel?` literal true, omit when off |
| Variant | `id`, `type`, `stem` HTML, `choices` array, `correctChoiceIds` string array, `referenceAnswer` HTML, `points` nonnegative number, `shuffleChoices` boolean, `responseLines?` integer 1–30, `importWarnings?` string array |
| Choice | `id`, `html` HTML |
| Generation settings | `count` integer 1–30, `seed` string (nonblank to generate), `numbering?` = `byType` or `continuous` |
| Saved generation | `count`, `seed`, `runId`, `sourceUpdatedAt`, `manifests`, `algorithm?` = `diverse-v1`, `numbering?` |
| Manifest | `label` version identifier, `entries` ordered array |
| Manifest entry | `slotId`, `variantId`, `choiceOrder` ordered choice IDs, `number` integer (overall position), `label?` displayed question number |
| Word receipt files | `runId`, `sourceUpdatedAt`, `versions` object keyed by version label; each value is an array of at most two receipt entries |
| Receipt entry | `filename` nonempty string, `role` = `student` or `key`, `sha256` exactly 64 lowercase hexadecimal characters; digest of exported DOCX bytes |
| Word question numbers | `wordQuestionNumbers` optional map from strings to nonnegative integers; preserve as app-managed metadata |

## Questions and answers

- `singleChoice`: at least two nonblank choices; exactly one correct ID.
- `multipleSelect`: at least two nonblank choices; at least one distinct correct ID.
- `numericalResponse`, `shortAnswer`, `writtenResponse`: nonempty reference answer. For interoperability use empty `choices` and `correctChoiceIds` arrays, not null. Numerical answers are HTML strings, not numeric JSON values.
- Correct choice IDs refer to the variant's own choices, never A/B/C letters. Talus maps IDs to letters after shuffling.
- Use unique stable IDs across the master, sections, groups, slots, variants and choices (UUIDs recommended, not required by schema). Every section/group/slot must be nonempty for generation. Every alternative in a slot must have equal points. A slot contributes one selected variant per generated version.
- Sections retain their order. Slots can have fixed position; groups move as units when section shuffling is enabled. Group children can shuffle internally if enabled. Range labels are generated from version-specific question labels.
- `byType` numbers choice questions 1, 2, …; numerical responses NR1, NR2, …; short and written responses share WR1, WR2, …. `continuous` numbers all sequentially. Default for new generation is `byType`.
- Default response lines: 8 for written response; 2 otherwise when used. Show marks defaults false if omitted.

## Word layout

All eight fields are required **if** the optional `wordLayout` object is supplied. Omit the whole object to use defaults.

| Field | Allowed | Default |
|---|---|---|
| `paper` | letter, a4 | letter |
| `marginInches` | number 0.5–1.5 | 1 |
| `fontSizePt` | number 9–14 | 11 |
| `lineSpacing` | 1, 1.15, 1.5 | 1.15 |
| `sectionPageBreaks` | boolean | false |
| `responseLinesPerGroup` | 2, 4, 6 | 4 |
| `showHeader` | boolean | true |
| `showPageNumbers` | boolean | true |

## Rich content and security

HTML fragments hold prose, bold/italic, sub/superscripts, supported MathML equations, tables and embedded raster image data URIs. Supported image MIME types are PNG, JPEG, GIF, WebP; the source importer checks decoding and has 1 MiB per image / 2 MiB unique-image limits. Restored JSON validation checks per-image data URI format/size, not necessarily the same aggregate or decode checks as document import. Do not include external image links, executable markup, event handlers, or unsupported Office objects. Validate mathematics and table geometry in Talus. JSON Schema alone is not an HTML safety validator. Backups contain answer keys and may contain secure assessment material; keep them private. No source DOCX binary or all generated DOCX binaries are stored by the master schema.

## Generated records and round-trip behavior

For newly authored files omit `lastGeneration`, `wordQuestionNumbers` and `wordReceiptFiles`. Supply a fresh `updatedAt`, unique IDs, valid question content, and optional generation settings. Let Talus create run IDs, manifests and receipt hashes. Never fabricate these records. New runs use `diverse-v1`; legacy backups may omit algorithm and numbering. Restoration requires matching `sourceUpdatedAt`/`updatedAt`, a valid recomputed run ID and identical regenerated manifest; an invalid saved run is not restored. Assessment changes in Talus invalidate prior generation and receipts; Word layout-only changes preserve the generated run. On external assessment edits discard stale generation and receipt metadata and regenerate. Do not use run IDs as cryptographic content signatures. Receipt SHA-256 values fingerprint particular exported Word bytes, not the entire assessment.

## Import and validation procedure

1. Generate the JSON using the schema and the synthetic [example.talus.json](examples/example.talus.json) as a starting point.
2. Validate against the schema. For example, with Python's `jsonschema` package: `python -m jsonschema -i docs/examples/example.talus.json public/schema/talus-backup-v1.schema.json` from the repository root. Associate the schema via your editor or validator configuration, rather than adding a `$schema` property to the assessment itself.
3. In Talus select **Import JSON**, choose the file and confirm replacement of the active assessment. Back up existing work first.
4. Review the master, correct answers and any source warnings. Talus must show Validation: Ready before generation; a nonblank seed is also required.
5. Generate versions and inspect student and answer-key outputs before distributing.

## Local persistence

The portable backup serializes the active master using JSON.stringify with two-space indentation. Browser localStorage uses key `talus-draft-v1` containing JSON; IndexedDB database `talus-v1` stores structured objects in `masters` with an active pointer in `active`. The portable file is one assessment, not a full browser database, model cache, or staged AI import workspace. Browser storage can be lost; download backups regularly.

## Maintenance

The canonical schema is a manually derived interoperability contract for the inspected source baseline. When the model or Zod schema changes, update this spec, schema, fixtures and parity tests together. Do not assume future application releases remain compatible solely because `schemaVersion` stays 1. The companion example is synthetic and intentionally contains no generated records. Local validation verifies JSON Schema structure; independent live Talus import/generation should be checked separately.
