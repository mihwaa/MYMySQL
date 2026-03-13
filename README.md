# SQL AI Web Prototype

AI가 MySQL 문제와 샘플 데이터를 생성하고, 사용자가 직접 `SELECT` 쿼리를 제출하면 결과 확인과 채점을 해주는 웹 시제품입니다.

## 지금 들어있는 기능

- 주제와 난이도 기반 문제 생성
- MySQL용 테이블/샘플 데이터 생성
- 생성된 데이터 미리보기
- 사용자 쿼리 실행
- 정답 결과셋 비교 기반 채점

## 필요 환경변수

```env
OPENAI_API_KEY=your_openai_api_key
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=password
MYSQL_DATABASE=sql_ai_prototype
```

## 테이블 생성

```sql
CREATE DATABASE sql_ai_prototype;
USE sql_ai_prototype;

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
```

## 실행

```bash
npm install
npm run dev
```

## 제약

- 현재는 단일 `SELECT` 문만 허용합니다.
- 세션마다 MySQL 테이블을 별도로 만들기 때문에 장기 운영 전에는 정리 로직이 필요합니다.
