-- Riazi Asan question bank schema for Cloudflare D1
-- Content is authored independently and mapped to the current Iranian textbook curriculum.

CREATE TABLE IF NOT EXISTS question_bank (
  id TEXT PRIMARY KEY,
  academic_year TEXT NOT NULL DEFAULT '1405-1406',
  grade INTEGER NOT NULL CHECK (grade BETWEEN 7 AND 12),
  track TEXT NOT NULL DEFAULT 'general'
    CHECK (track IN ('general', 'math_physics', 'experimental_sciences', 'humanities')),
  chapter_number INTEGER NOT NULL,
  chapter_title TEXT NOT NULL,
  topic TEXT NOT NULL,
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  question_type TEXT NOT NULL CHECK (question_type IN ('multiple_choice', 'constructed_response', 'integrated')),
  prompt TEXT NOT NULL,
  options_json TEXT,
  correct_answer TEXT NOT NULL,
  solution TEXT NOT NULL,
  rubric_json TEXT,
  points REAL NOT NULL DEFAULT 1 CHECK (points > 0),
  tags_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'reviewed', 'published', 'retired')),
  source_alignment TEXT NOT NULL DEFAULT 'curriculum_aligned_original',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_questions_grade_track_chapter
  ON question_bank (grade, track, chapter_number, status);

CREATE INDEX IF NOT EXISTS idx_questions_topic_type_difficulty
  ON question_bank (topic, question_type, difficulty, status);

CREATE INDEX IF NOT EXISTS idx_questions_year
  ON question_bank (academic_year, grade, track);
