import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { generateQuestion } from "@/lib/openai";
import { createScopedTables, getTablePreviews } from "@/lib/sql";
import type { Difficulty } from "@/lib/types";

const requestSchema = z.object({
  topic: z.string().min(2).max(120),
  difficulty: z.enum(["easy", "medium", "hard"])
});

export async function POST(request: Request) {
  try {
    const body = requestSchema.parse(await request.json());
    const sessionId = randomUUID().replace(/-/g, "").slice(0, 12);
    const question = await generateQuestion(body.topic, body.difficulty as Difficulty);

    await createScopedTables(sessionId, question);
    const previews = await getTablePreviews(sessionId, question);

    const pool = getPool();
    await pool.query(
      `INSERT INTO question_sessions (id, topic, difficulty, title, prompt_text, answer_query, explanation, schema_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sessionId,
        question.topic,
        question.difficulty,
        question.title,
        question.prompt,
        question.expectedQuery,
        question.explanation,
        JSON.stringify(question.tables)
      ]
    );

    return NextResponse.json({
      sessionId,
      title: question.title,
      topic: question.topic,
      difficulty: question.difficulty,
      prompt: question.prompt,
      explanation: question.explanation,
      tables: previews
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to generate question.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
