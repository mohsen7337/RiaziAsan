# Riazi Asan — Question Bank Production Standard

## Scope
- Academic-year baseline: 1405–1406.
- Grades: 7–12.
- Grades 7–9: general curriculum.
- Grades 10–12: separate curriculum maps and question banks for mathematics/physics, experimental sciences, and humanities wherever the official textbook/course differs.
- The official Iranian textbook catalog at https://chap.sch.ir/ is the authority for chapter names, learning outcomes, and curriculum alignment. Recheck it before each grade/track batch.

## Initial production target
- Planning target: 100 questions per chapter/course unit.
- Provisional composition per 100-question unit:
  - 40 multiple-choice questions.
  - 30 constructed-response questions.
  - 30 integrated/application questions.
- Difficulty target across a unit: 30 easy, 50 medium, 20 hard.
- These are production targets, not a claim that the questions have already been written or reviewed.
- The total estimated 8,800 questions is provisional and must be recalculated after the official grade/track course maps are checked.

## Required fields for every question
`id`, `academic_year`, `grade`, `track`, `chapter_number`, `chapter_title`, `topic`, `difficulty`, `question_type`, `prompt`, `options_json`, `correct_answer`, `solution`, `rubric_json`, `points`, `tags_json`, `status`, `source_alignment`

## Quality and review gates
1. Author original questions; do not copy commercial question banks or reproduce textbook pages.
2. Map each item to a specific textbook chapter/topic and learning objective.
3. Check mathematical correctness independently, including all distractors and the worked solution.
4. Use age-appropriate Persian, clear notation, and RTL-friendly text.
5. Include plausible distractors based on common student misconceptions.
6. For constructed responses, include a scoring rubric and allow mathematically equivalent forms where appropriate.
7. Mark new items as `draft`; only move them to `reviewed` after checking; only reviewed items may be served as published exam content.
8. Keep a version/year field so curriculum changes do not silently mix old and new questions.

## Exam generation rules
- Draw only from selected grade, track, and chapters.
- Balance selected chapters as evenly as possible; distribute remainder questions deterministically.
- Respect requested question type and difficulty mix.
- Do not repeat an item in the same attempt.
- Store attempt-level question IDs so a submitted exam can be reviewed consistently.

## Cloud storage
- Target database: Cloudflare D1, accessed only through the existing Worker API.
- Never expose database credentials or administrative write access in the browser.
- Bulk imports should be batched and validated before publication.
- D1 database creation and remote insertion are pending Cloudflare account setup; this file is only the schema/production standard, not a live database.
