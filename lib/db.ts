import mysql, { Pool } from "mysql2/promise";

let pool: Pool | null = null;

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: getRequiredEnv("MYSQL_HOST"),
      port: Number(process.env.MYSQL_PORT ?? 3306),
      user: getRequiredEnv("MYSQL_USER"),
      password: getRequiredEnv("MYSQL_PASSWORD"),
      database: getRequiredEnv("MYSQL_DATABASE"),
      connectionLimit: 10,
      multipleStatements: false
    });
  }

  return pool;
}

export function toScopedTableName(sessionId: string, tableName: string) {
  return `q_${sessionId}_${tableName}`.replace(/[^a-zA-Z0-9_]/g, "_");
}

export function sanitizeSqlIdentifier(value: string) {
  return value.replace(/[^a-zA-Z0-9_]/g, "_");
}
