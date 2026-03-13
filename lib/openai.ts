import OpenAI from "openai";
import { z } from "zod";
import type { Difficulty, GeneratedQuestion } from "./types";

const generatedQuestionSchema = z.object({
  title: z.string(),
  topic: z.string(),
  difficulty: z.enum(["easy", "medium", "hard"]),
  prompt: z.string(),
  expectedQuery: z.string(),
  explanation: z.string(),
  tables: z
    .array(
      z.object({
        name: z
          .string()
          .regex(/^[a-z_][a-z0-9_]*$/i, "Table names must be simple snake_case"),
        createSql: z.string(),
        insertSql: z.array(z.string()),
        columns: z.array(
          z.object({
            name: z.string(),
            type: z.string()
          })
        )
      })
    )
    .min(1)
    .max(3)
});

function getClient() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  return new OpenAI({ apiKey });
}

export async function generateQuestion(topic: string, difficulty: Difficulty): Promise<GeneratedQuestion> {
  const client = getClient();

  const response = await client.responses.create({
    model: "gpt-4.1-mini",
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text:
              "You generate SQL practice problems for MySQL 8 learners. Return realistic but compact data. Avoid destructive SQL. Each table must contain 5-12 rows only. The expected query must be a single SELECT statement. Return valid JSON only, with no markdown fences or extra prose."
          }
        ]
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Create one ${difficulty} MySQL SQL problem about ${topic}. Return a JSON object with title, topic, difficulty, prompt, expectedQuery, explanation, and tables. Each table must include a CREATE TABLE statement, INSERT statements, and columns. Keep table names generic because the server will scope them later.`
          }
        ]
      }
    ]
  });

  const content = response.output_text;

  if (!content) {
    throw new Error("The model returned an empty response.");
  }

  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(content);
  } catch {
    throw new Error("The model returned invalid JSON.");
  }

  return generatedQuestionSchema.parse(parsedJson);
}
