import axios from "axios";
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

async function search(query) {
  const embedding = await getEmbedding(query);

  const result = await qdrant.search(COLLECTION_NAME, {
    vector: embedding,
    limit: 5,
    with_payload: true,
  });

  console.log("\nTop Matches:\n");

  for (const hit of result) {
    console.log("Score:", hit.score.toFixed(4));
    console.log("File:", hit.payload.filePath);
    console.log("Chunk:", hit.payload.chunkIndex);
    console.log("Text Preview:\n", hit.payload.text.slice(0, 400));
    console.log("\n------------------------\n");
  }
}

const query = process.argv.slice(2).join(" ");
if (!query) {
  console.log("Usage: node searchRepo.js <your query>");
  process.exit(1);
}

search(query);
