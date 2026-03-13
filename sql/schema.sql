CREATE TABLE IF NOT EXISTS question_sessions (
  id VARCHAR(64) PRIMARY KEY,
  topic VARCHAR(128) NOT NULL,
  difficulty VARCHAR(32) NOT NULL,
  title VARCHAR(255) NOT NULL,
  prompt_text TEXT NOT NULL,
  answer_query TEXT NOT NULL,
  explanation TEXT NOT NULL,
  schema_json JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
