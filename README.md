# Talus Test Versioner

Make several versions of one classroom assessment, with a matching answer key for each. Start with a test you wrote in Word or Google Docs, review how Talus interpreted it, then download editable Word files to polish and print. Talus runs in your browser and saves your working assessment on that device.

**[Open Talus](https://ccheng.github.io/talus1/)** · **[Download the sample Word assessment](docs/teacher/water-filter-lab.docx?raw=true)**

[Import an existing test](#1-import-an-existing-test) · [Keep questions with a shared reading or diagram](#2-keep-questions-with-a-shared-reading-or-diagram) · [Make and export versions](#3-make-and-export-versions) · [Back up and reuse a test](#back-up-and-reuse-a-test)

## 1. Import an existing test

1. Choose **Import assessment** and upload your Word `.docx`. In Google Docs, use **File → Download → Microsoft Word (.docx)** first. Use a file upload when your test has a table, diagram, or equation. For a quick text-only import, paste into the source box and choose **Detect sections and questions**.
2. In **Review proposed structure**, compare the proposed sections and questions with **Original source**. Open each question to check its type, marks, choices, and correct answer or reference answer. Fix any split or merged questions and review the warnings. If you see a line of underscores in a written-response prompt, remove it if you want to use the response space Talus adds.
3. If the review shows **Shared question ranges**, confirm only the ranges that match the source. When the review is complete, choose **Accept reviewed import**. If you're replacing a test you want to keep, download **Backup JSON** first.

![Talus import review showing the source text from the sample Word document on the left and a proposed Questions 7–9 group with the shared diagram and table on the right](docs/teacher/talus-import.jpg)

*The sample uses source numbers 7–9 for its shared lab questions. Talus uses those numbers to identify the group and renumbers the questions in each generated form.*

## 2. Keep questions with a shared reading or diagram

If Talus detected a group during import, select one of its questions in **1. Author** to review the group and its shared material. To create a group yourself, select the first question in a consecutive set within a section, pick the last one under **Group through question**, then click **Group questions**. Add or edit the material in **Shared group material**.

The group stays together when the section shuffles. Leave **Shuffle questions within this group** off when students need to answer the questions in sequence. Talus updates the displayed range on each form, so keep the shared material free of hard-coded question numbers.

![Talus Author editor showing the instructions, diagram, measurement table, and equation shared by Questions 2–4](docs/teacher/talus-author.jpg)

## 3. Make and export versions

1. In **1. Author**, set question shuffling for each section and answer-choice shuffling for each applicable question. Section order stays fixed. To rotate between equivalent prompts, use **+ Copy alternative** on a question and edit the copy. Each form uses one alternative per question.
2. Under **Generate versions**, set the **Number of versions**, resolve any validation messages, and click **Generate**. To reproduce a run, keep the same assessment, version count, and **Reproducibility seed**.
3. In **2. Versions & answer keys**, pick a **Version** and toggle **Answer key** to inspect its matching key. Use **Student Word (.docx)** or **Answer key Word (.docx)** for that version. Choose **Word/DOCX (ZIP) — all versions & keys** for the whole set. Three versions produce six editable Word documents plus a generation manifest.
4. Adjust **Word layout & pagination** if you need different margins, spacing, or page size. Open the downloaded student forms and keys in Word, or upload the DOCX files to Google Drive to edit in Google Docs. Check page breaks and response space in the editor you'll print from.

![Talus showing Word download buttons above the Water Filter Lab Version B answer key](docs/teacher/talus-versions.jpg)

### Change shuffle settings in bulk

In **1. Author**, use **Bulk shuffle settings** to apply Enable all / Disable all / Unchanged to the entire assessment or current section. The three settings control section shuffling, ungrouped question movement, and answer-choice shuffling (including every MC/select-all alternative in groups). Group membership and each group's internal shuffle switch stay unchanged: disabling section shuffling does not turn off a group's separate internal shuffle. Review dependent questions and ordered choices and make individual exceptions afterward. Applying actual changes clears the previous generated run and Word receipts, so generate again. Identical settings do not invalidate a run. These edits save in the existing JSON fields; no schema migration is needed.

## Keep a record of the shuffle

Select a version in **Versions & answer keys** and choose **Download receipt (PDF)**. The teacher copy lists the original reviewed section and question, the selected alternative, the version's question number, and how each choice letter moved. The **Key** column shows the correct letters in the generated version.

To verify an exact Word export later, download the student form, key, or Word ZIP first. Then choose **Download receipt (JSON)** for that version and keep it with the export. Use **Verify a Word export** to select the saved JSON and the individual DOCX file. Renaming a file still matches. Editing and saving in Word can change the file's bytes, so keep the unedited export if you need to verify it later. Exporting again replaces the recorded fingerprint for that file type in new receipts.

Talus hides marks beside questions by default. Turn on **Show marks beside questions** in **Versions & answer keys** to include them in the preview, browser print, and Word and Markdown exports for students and answer keys. The switch saves with your test. You can toggle it and export again without regenerating versions.

New runs number multiple-choice and select-all questions as **1, 2, 3**, numerical responses as **NR1, NR2**, and short and written responses as **WR1, WR2**. To use a single sequence, choose **Continuous** under **Question numbering** before generating. Choose **Numerical response** as a question type during import review or in the authoring view. Sections and pinned questions constrain how far questions can move, and saved runs reopen with the labels and order they had when generated.

## Back up and reuse a test

- **Backup JSON** saves an editable Talus project. Keep it alongside the source Word file and exported versions. Use **Import JSON** to reopen it in Talus or move it to another browser. Clearing browser data can erase the local working copy.
- **New test** starts an assessment in Talus. Add a title and instructions, then use **+ Question** to build each section. For multiple choice, enter the choices and mark the correct answer before generating.


### Interoperability and programmatic assessment creation

The portable `.talus.json` backup uses schema version 1. External tools can create or validate master assessments using the [file-format specification](docs/TALUS-BACKUP-FORMAT.md), [JSON Schema (Draft 2020-12)](public/schema/talus-backup-v1.schema.json), and [synthetic example](docs/examples/example.talus.json). The published schema validates structure; Talus additionally validates question content, keys and generation integrity. Keep assessment backups private because they include answers.

## For contributors

[Development handoff](docs/HANDOFF.md) · [Milestone and roadmap notes](docs/MILESTONES.md) · [Quality gate](docs/QUALITY_GATE.md) · [AI import design](docs/MILESTONE_2D.md) · [Development history](docs/DEVELOPMENT_HISTORY.md)
