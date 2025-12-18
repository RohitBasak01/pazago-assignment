import fs from "fs";
import path from "path";
import { createRequire } from "module";
import { MDocument } from "@mastra/rag";
import { embedMany } from "ai";
import { openai } from "@ai-sdk/openai";
import { PgVector } from "@mastra/pg";
import "dotenv/config";

// ✅ Correct way to use CommonJS in ESM (Node 18+)
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const DATA_DIR = path.join(process.cwd(), "data", "berkshire_letters");
const INDEX_NAME = "berkshire_documents";

async function loadPDF(filePath: string): Promise<string> {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return data.text;
}

async function ingest() {
  console.log("🚀 Starting Berkshire Hathaway document ingestion...");

  const connectionString =
    process.env.POSTGRES_CONNECTION_STRING || process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error("DATABASE_URL or POSTGRES_CONNECTION_STRING is missing");
  }

  const vectorStore = new PgVector({
    connectionString,
  });

  // Create index safely (re-runnable)
  await vectorStore
    .createIndex({
      indexName: INDEX_NAME,
      dimension: 1536,
    })
    .catch(() => {
      console.log("ℹ️ Vector index already exists, skipping creation");
    });

  const files = fs
    .readdirSync(DATA_DIR)
    .filter((file) => file.endsWith(".pdf"));

  for (const file of files) {
    const year = file.replace(".pdf", "");
    console.log(`📄 Processing ${file}...`);

    const text = await loadPDF(path.join(DATA_DIR, file));

    const doc = MDocument.fromText(text, {
      source: "Berkshire Hathaway Shareholder Letter",
      year,
      file,
    });

    const chunks = await doc.chunk({
      strategy: "recursive",
      maxSize: 800,
      overlap: 150,
    });

    const texts = chunks.map((c) => c.text);
    const metadata = chunks.map((c) => ({
      ...c.metadata,
      source: "Berkshire Hathaway Shareholder Letter",
      year,
      file,
    }));

    const { embeddings } = await embedMany({
      model: openai.embedding("text-embedding-3-small"),
      values: texts,
    });

    await vectorStore.upsert({
      indexName: INDEX_NAME,
      vectors: embeddings,
      metadata,
    });

    console.log(`✅ Finished ${file}`);
  }

  console.log("🎉 Ingestion completed successfully.");
}

ingest().catch((err) => {
  console.error("❌ Ingestion failed:", err);
  process.exit(1);
});
