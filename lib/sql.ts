import { RowDataPacket } from "mysql2";
import { getPool, sanitizeSqlIdentifier, toScopedTableName } from "./db";
import type { GeneratedQuestion, QueryExecutionResult, TablePreview } from "./types";

const SELECT_ONLY_REGEX = /^\s*select\b/i;

export function assertSelectOnly(sql: string) {
  if (!SELECT_ONLY_REGEX.test(sql) || sql.includes(";")) {
    throw new Error("Only a single SELECT query is allowed.");
  }
}

export function scopeSqlToSession(sql: string, sessionId: string, baseTableNames: string[]) {
  let scopedSql = sql;

  for (const tableName of baseTableNames) {
    const safeBase = sanitizeSqlIdentifier(tableName);
    const scopedName = toScopedTableName(sessionId, safeBase);
    const pattern = new RegExp(`\\b${safeBase}\\b`, "g");
    scopedSql = scopedSql.replace(pattern, scopedName);
  }

  return scopedSql;
}

export async function createScopedTables(sessionId: string, question: GeneratedQuestion) {
  const pool = getPool();

  for (const table of question.tables) {
    const scopedName = toScopedTableName(sessionId, table.name);
    const createSql = table.createSql.replace(new RegExp(`\\b${table.name}\\b`, "g"), scopedName);

    await pool.query(`DROP TABLE IF EXISTS \`${scopedName}\``);
    await pool.query(createSql);

    for (const statement of table.insertSql) {
      const insertSql = statement.replace(new RegExp(`\\b${table.name}\\b`, "g"), scopedName);
      await pool.query(insertSql);
    }
  }
}

export async function executeSelect(sql: string): Promise<QueryExecutionResult> {
  const pool = getPool();
  const [rows] = await pool.query<RowDataPacket[]>(sql);
  const normalizedRows = rows.map((row) => ({ ...row }));
  const columns = normalizedRows[0] ? Object.keys(normalizedRows[0]) : [];

  return {
    columns,
    rows: normalizedRows
  };
}

export async function getTablePreviews(sessionId: string, question: GeneratedQuestion): Promise<TablePreview[]> {
  const previews: TablePreview[] = [];

  for (const table of question.tables) {
    const scopedName = toScopedTableName(sessionId, table.name);
    const result = await executeSelect(`SELECT * FROM \`${scopedName}\` LIMIT 8`);

    previews.push({
      name: scopedName,
      columns: table.columns,
      rows: result.rows
    });
  }

  return previews;
}

function normalizeRows(rows: Array<Record<string, unknown>>) {
  return rows
    .map((row) => {
      const orderedEntries = Object.entries(row).sort(([left], [right]) => left.localeCompare(right));
      return JSON.stringify(orderedEntries);
    })
    .sort();
}

export function compareResults(userResult: QueryExecutionResult, expectedResult: QueryExecutionResult) {
  const userColumns = [...userResult.columns].sort();
  const expectedColumns = [...expectedResult.columns].sort();

  const sameColumns = JSON.stringify(userColumns) === JSON.stringify(expectedColumns);
  const sameRows = JSON.stringify(normalizeRows(userResult.rows)) === JSON.stringify(normalizeRows(expectedResult.rows));

  return {
    isCorrect: sameColumns && sameRows,
    sameColumns,
    sameRows
  };
}
