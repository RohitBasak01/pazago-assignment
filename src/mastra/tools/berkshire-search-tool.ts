import { createTool } from "@mastra/core/tools";
import { embed } from "ai";
import { openai } from "@ai-sdk/openai";
import { PgVector } from "@mastra/pg";
import { z } from "zod";

const INDEX_NAME = "berkshire_documents";

export const berkshireSearchTool = createTool({
  id: "berkshire_search",
  description:
    "Search Berkshire Hathaway shareholder letters for relevant information",
  inputSchema: z.object({
    query: z.string(),
    topK: z.number().default(5),
  }),

  execute: async ({ context }) => {
    const { query, topK = 5 } = context;
    const vectorStore = new PgVector({
      connectionString: process.env.DATABASE_URL!,
    });

    const embedding = await embed({
      model: openai.embedding("text-embedding-3-small"),
      value: query,
    });

    const results = await vectorStore.query({
      indexName: INDEX_NAME,
      queryVector: embedding.embedding,
      topK,
    });

    return results.map((r) => ({
      text: r.metadata?.text ?? "",
      year: r.metadata?.year,
      source: r.metadata?.source,
      file: r.metadata?.file,
      score: r.score,
    }));
  },
});
