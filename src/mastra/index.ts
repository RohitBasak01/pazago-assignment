import { Mastra } from "@mastra/core";
import { berkshireAgent } from "./agents/berkshire-agent";

export const mastra = new Mastra({
  agents: {
    berkshire: berkshireAgent,
  },
});
