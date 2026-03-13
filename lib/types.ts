export type Difficulty = "easy" | "medium" | "hard";

export type GeneratedTable = {
  name: string;
  createSql: string;
  insertSql: string[];
  columns: Array<{
    name: string;
    type: string;
  }>;
};

export type GeneratedQuestion = {
  title: string;
  topic: string;
  difficulty: Difficulty;
  prompt: string;
  expectedQuery: string;
  explanation: string;
  tables: GeneratedTable[];
};

export type QueryExecutionResult = {
  columns: string[];
  rows: Array<Record<string, unknown>>;
};

export type TablePreview = {
  name: string;
  columns: Array<{
    name: string;
    type: string;
  }>;
  rows: Array<Record<string, unknown>>;
};
