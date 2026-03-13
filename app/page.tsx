"use client";

import { useState } from "react";

type Difficulty = "easy" | "medium" | "hard";

type TablePreview = {
  name: string;
  columns: Array<{ name: string; type: string }>;
  rows: Array<Record<string, unknown>>;
};

type SessionPayload = {
  sessionId: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
  prompt: string;
  explanation: string;
  tables: TablePreview[];
};

type QueryResult = {
  columns: string[];
  rows: Array<Record<string, unknown>>;
};

export default function HomePage() {
  const [topic, setTopic] = useState("e-commerce orders");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [query, setQuery] = useState("SELECT *\nFROM ");
  const [runResult, setRunResult] = useState<QueryResult | null>(null);
  const [gradeResult, setGradeResult] = useState<{
    isCorrect: boolean;
    feedback: string;
    expectedResult?: QueryResult;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<"generate" | "run" | "grade" | null>(null);

  async function handleGenerate() {
    setLoading("generate");
    setError(null);
    setRunResult(null);
    setGradeResult(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, difficulty })
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to generate a question.");
      }

      setSession(payload);
      setQuery(`SELECT *\nFROM ${payload.tables[0]?.name ?? ""}`);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unknown error");
    } finally {
      setLoading(null);
    }
  }

  async function handleRun() {
    if (!session) return;

    setLoading("run");
    setError(null);
    setGradeResult(null);

    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.sessionId, query })
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to run query.");
      }

      setRunResult(payload.result);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unknown error");
    } finally {
      setLoading(null);
    }
  }

  async function handleGrade() {
    if (!session) return;

    setLoading("grade");
    setError(null);

    try {
      const response = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.sessionId, query })
      });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to grade query.");
      }

      setRunResult(payload.userResult);
      setGradeResult({
        isCorrect: payload.isCorrect,
        feedback: payload.feedback,
        expectedResult: payload.expectedResult
      });
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unknown error");
    } finally {
      setLoading(null);
    }
  }

  return (
    <main className="page-shell">
      <div className="page-inner">
        <section className="hero">
          <div className="eyebrow">Web prototype</div>
          <h1>AI creates the SQL problem. You solve it in MySQL syntax.</h1>
          <p>
            Generate a compact practice dataset, inspect the schema and sample rows, submit a
            single SELECT query, then get graded by comparing your result set to the expected
            answer.
          </p>
        </section>

        <section className="grid">
          <aside className="card stack">
            <h2>New Problem</h2>

            <label className="label">
              Topic
              <input
                className="input"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="e.g. churn, subscriptions, delivery orders"
              />
            </label>

            <label className="label">
              Difficulty
              <select
                className="select"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value as Difficulty)}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>

            <button className="button" onClick={handleGenerate} disabled={loading !== null}>
              {loading === "generate" ? "Generating..." : "Generate Problem"}
            </button>

            <div className="hint">
              The prototype is intentionally narrow: one problem, one MySQL SELECT, one grade.
            </div>

            {session ? (
              <div className="stack">
                <div className="meta-grid">
                  <span className="pill">{session.topic}</span>
                  <span className="pill">{session.difficulty}</span>
                </div>
                <span className="pill">Session {session.sessionId}</span>
              </div>
            ) : null}
          </aside>

          <section className="stack">
            <div className="card stack">
              {session ? (
                <>
                  <div className="stack" style={{ gap: 8 }}>
                    <div className="eyebrow">Problem</div>
                    <h2 className="problem-title">{session.title}</h2>
                    <p>{session.prompt}</p>
                  </div>

                  <div className="stack">
                    <h3>Dataset Preview</h3>
                    {session.tables.map((table) => (
                      <div key={table.name} className="preview-block">
                        <div className="preview-header">
                          <strong>{table.name}</strong>
                          <span className="pill">{table.rows.length} sample rows</span>
                        </div>

                        <div className="table-box">
                          <table>
                            <thead>
                              <tr>
                                {table.columns.map((column) => (
                                  <th key={column.name}>
                                    {column.name}
                                    <div className="column-type">{column.type}</div>
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {table.rows.map((row, index) => (
                                <tr key={index}>
                                  {table.columns.map((column) => (
                                    <td key={column.name}>{String(row[column.name] ?? "")}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="empty-state">
                  Generate a problem first. The schema and sample rows will appear here.
                </div>
              )}
            </div>

            <div className="card stack">
              <div className="stack" style={{ gap: 8 }}>
                <div className="eyebrow">Submit Query</div>
                <h2>Write your MySQL answer</h2>
              </div>

              <label className="label">
                Query
                <textarea
                  className="textarea"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="SELECT ..."
                />
              </label>

              <div className="button-row">
                <button
                  className="button button-secondary"
                  onClick={handleRun}
                  disabled={!session || loading !== null}
                >
                  {loading === "run" ? "Running..." : "Run Query"}
                </button>
                <button className="button" onClick={handleGrade} disabled={!session || loading !== null}>
                  {loading === "grade" ? "Grading..." : "Grade Query"}
                </button>
              </div>

              <div className="hint">Only one SELECT statement is allowed in this prototype.</div>

              {error ? <div className="status error">{error}</div> : null}

              {gradeResult ? (
                <div className={gradeResult.isCorrect ? "status" : "status error"}>
                  <strong>{gradeResult.isCorrect ? "Correct" : "Incorrect"}</strong>
                  <div>{gradeResult.feedback}</div>
                </div>
              ) : null}

              {runResult ? <ResultTable title="Your Result" result={runResult} /> : null}

              {gradeResult && !gradeResult.isCorrect && gradeResult.expectedResult ? (
                <ResultTable title="Expected Result" result={gradeResult.expectedResult} />
              ) : null}

              {session ? <div className="hint">Solution note: {session.explanation}</div> : null}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}

function ResultTable({ title, result }: { title: string; result: QueryResult }) {
  return (
    <div className="stack">
      <h3>{title}</h3>
      <div className="table-box">
        <table>
          <thead>
            <tr>
              {result.columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.length === 0 ? (
              <tr>
                <td colSpan={Math.max(result.columns.length, 1)}>No rows returned.</td>
              </tr>
            ) : (
              result.rows.map((row, index) => (
                <tr key={index}>
                  {result.columns.map((column) => (
                    <td key={column}>{String(row[column] ?? "")}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
