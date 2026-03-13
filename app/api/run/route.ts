import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { assertSelectOnly, executeSelect, scopeSqlToSession } from "@/lib/sql";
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
      "SELECT schema_json FROM question_sessions WHERE id = ? LIMIT 1",
      [body.sessionId]
    );

    const sessionRow = Array.isArray(rows) ? (rows[0] as { schema_json: string | GeneratedTable[] } | undefined) : undefined;

    if (!sessionRow) {
      return NextResponse.json({ error: "Question session not found." }, { status: 404 });
    }

    const tables = (typeof sessionRow.schema_json === "string" ? JSON.parse(sessionRow.schema_json) : sessionRow.schema_json) as GeneratedTable[];
    const scopedSql = scopeSqlToSession(body.query, body.sessionId, tables.map((table) => table.name));
    const result = await executeSelect(scopedSql);

    return NextResponse.json({ result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to run query.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
