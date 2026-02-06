import fs from "fs-extra";
import axios from "axios";

async function summarize() {
  const repoMap = await fs.readJson("./repoMap.json");

  // limit to avoid too many tokens
  const trimmed = repoMap.slice(0, 60);

  const prompt = `
You are a senior software engineer.
You are given a repo map of a Node.js project.

Your job:
1. Explain what this project does
2. Explain architecture (entrypoint, routing, DB, middleware)
3. Identify key modules
4. Identify API endpoints if possible
5. Mention tech stack
6. Mention weak spots / improvements

Repo Map (important lines only):
${JSON.stringify(trimmed, null, 2)}

Give a clean structured summary.
`;

  const res = await axios.post("http://localhost:11434/api/generate", {
    model: "qwen2.5-coder:7b",
    prompt,
    stream: false,
  });

  console.log(res.data.response);
}

summarize();
