import axios from "axios";
import readline from "readline";
import { QdrantClient } from "@qdrant/js-client-rest";

const COLLECTION_NAME = "node_repo";
const qdrant = new QdrantClient({ url: "http://localhost:6333" });

async function getEmbedding(text) {
  const res = await axios.post("http://localhost:11434/api/embeddings", {
    model: "nomic-embed-text",
    prompt: text,
  });

  return res.data.embedding;
}

async function retrieveContext(query, limit = 5) {
  const embedding = await getEmbedding(query);

  const result = await qdrant.search(COLLECTION_NAME, {
    vector: embedding,
    limit,
    with_payload: true,
  });

  return result.map((hit) => ({
    score: hit.score,
    filePath: hit.payload.filePath,
    chunkIndex: hit.payload.chunkIndex,
    text: hit.payload.text,
  }));
}

function buildPrompt(question, contexts) {
  const contextText = contexts
    .map((c, idx) => {
      return `### Context ${idx + 1}
File: ${c.filePath} (chunk ${c.chunkIndex})
\`\`\`
${c.text}
\`\`\`
`;
    })
    .join("\n");

  return `
You are a senior Node.js backend engineer.
You must answer ONLY using the given repository context.
If the answer is not present, say: "Not found in repo context".

Repo Context:
${contextText}

User Question:
${question}

Answer in a clear, structured way.
If code is needed, output full code.
`;
}

async function askLLM(prompt) {
  const res = await axios.post("http://localhost:11434/api/generate", {
    model: "qwen2.5-coder:7b",
    prompt,
    stream: false,
  });

  return res.data.response;
}

async function chatOnce(question) {
  console.log("\n🔍 Retrieving relevant repo context...\n");
  const contexts = await retrieveContext(question, 6);

  console.log("Top Retrieved Chunks:");
  contexts.forEach((c, i) => {
    console.log(
      `${i + 1}. score=${c.score.toFixed(4)} file=${c.filePath} chunk=${c.chunkIndex}`
    );
  });

  const prompt = buildPrompt(question, contexts);

  console.log("\n🤖 Generating answer using local LLM...\n");
  const answer = await askLLM(prompt);

  console.log("====================================");
  console.log(answer.trim());
  console.log("====================================\n");
}

async function startChat() {
  console.log("✅ Local Repo RAG Chatbot Started");
  console.log("Type your question. Type 'exit' to quit.\n");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = () => {
    rl.question("You> ", async (question) => {
      if (question.toLowerCase() === "exit") {
        rl.close();
        return;
      }

      try {
        await chatOnce(question);
      } catch (err) {
        console.error("Error:", err.message);
      }

      ask();
    });
  };

  ask();
}

startChat();
