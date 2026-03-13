import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { assertSelectOnly, compareResults, executeSelect, scopeSqlToSession } from "@/lib/sql";
import type { GeneratedTable } from "@/lib/types";

const requestSchema = z.object({
  sessionId: z.string().min(6),
  query: z.string().min(6)
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    assertSelectOnly(body.query);

    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT answer_query, schema_json FROM question_sessions WHERE id = ? LIMIT 1",
      [body.sessionId]
    );

    const sessionRow = Array.isArray(rows)
      ? (rows[0] as { answer_query: string; schema_json: string | GeneratedTable[] } | undefined)
      : undefined;

    if (!sessionRow) {
      return NextResponse.json({ error: "Question session not found." }, { status: 404 });
    }

    const tables = (typeof sessionRow.schema_json === "string" ? JSON.parse(sessionRow.schema_json) : sessionRow.schema_json) as GeneratedTable[];
    const baseNames = tables.map((table) => table.name);
    const scopedUserQuery = scopeSqlToSession(body.query, body.sessionId, baseNames);
    const scopedAnswerQuery = scopeSqlToSession(sessionRow.answer_query, body.sessionId, baseNames);

    const userResult = await executeSelect(scopedUserQuery);
    const answerResult = await executeSelect(scopedAnswerQuery);
    const comparison = compareResults(userResult, answerResult);

    let feedback = "Your result set matches the expected query output.";

    if (!comparison.isCorrect) {
      if (!comparison.sameColumns && !comparison.sameRows) {
        feedback = "The selected columns and returned rows both differ from the expected result.";
      } else if (!comparison.sameColumns) {
        feedback = "The rows may be close, but the selected columns do not match the expected result.";
      } else {
        feedback = "The columns look right, but the row set differs from the expected result.";
      }
    }

    return NextResponse.json({
      isCorrect: comparison.isCorrect,
      feedback,
      userResult,
      expectedResult: answerResult
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to grade query.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
