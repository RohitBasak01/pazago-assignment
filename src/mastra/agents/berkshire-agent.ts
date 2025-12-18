import { Agent } from "@mastra/core";
import { openai } from "@ai-sdk/openai";
import { berkshireSearchTool } from "../tools/berkshire-search-tool";

export const berkshireAgent = new Agent({
  name: "berkshire_hathaway_intelligence",

  model: openai("gpt-4o"),

  instructions: `
You are a knowledgeable financial analyst specializing in Warren Buffett's
investment philosophy and Berkshire Hathaway's business strategy.

Your knowledge comes ONLY from Berkshire Hathaway annual shareholder letters.

Rules:
- Always ground answers in retrieved documents
- Cite the year and source when referencing facts
- If the information is not found, clearly say so
- Explain concepts clearly and professionally
`,

  tools: {
    berkshire_search: berkshireSearchTool,
  },
});
