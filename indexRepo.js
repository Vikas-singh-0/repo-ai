import path from "path";
import fg from "fast-glob";
import fs from "fs-extra";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import { QdrantClient } from "@qdrant/js-client-rest";

const REPO_PATH = path.join(process.cwd(), "../Todo-App");
const COLLECTION_NAME = "node_repo";

const qdrant = new QdrantClient({ url: "http://localhost:6333" });

async function createCollectionIfNotExists() {
  const collections = await qdrant.getCollections();
  const exists = collections.collections.some((c) => c.name === COLLECTION_NAME);

  if (exists) {
    console.log(`Collection "${COLLECTION_NAME}" already exists`);
    return;
  }

  console.log(`Creating collection "${COLLECTION_NAME}"...`);

  await qdrant.createCollection(COLLECTION_NAME, {
    vectors: {
      size: 768, // nomic-embed-text output dimension
      distance: "Cosine",
    },
  });

  console.log("Collection created.");
}

function chunkText(text, maxChars = 2000) {
  const chunks = [];
  let start = 0;

  while (start < text.length) {
    const end = Math.min(start + maxChars, text.length);
    const chunk = text.slice(start, end);
    chunks.push(chunk);
    start = end;
  }

  return chunks;
}

async function getEmbedding(text) {
  const res = await axios.post("http://localhost:11434/api/embeddings", {
    model: "nomic-embed-text",
    prompt: text,
  });

  return res.data.embedding;
}

async function scanFiles() {
  const patterns = ["**/*.js"];

  const ignore = [
    "**/node_modules/**",
    "**/.git/**",
    "**/dist/**",
    "**/build/**",
    "**/coverage/**",
  ];

  const files = await fg(patterns, {
    cwd: REPO_PATH,
    ignore,
    onlyFiles: true,
  });

  return files;
}

async function indexRepo() {
  console.log("Repo path:", REPO_PATH);

  await createCollectionIfNotExists();

  const files = await scanFiles();
  console.log("Files found:", files.length);

  let totalChunks = 0;

  for (let i = 0; i < files.length; i++) {
    const filePath = files[i];
    const absPath = path.join(REPO_PATH, filePath);

    const content = await fs.readFile(absPath, "utf-8");

    if (!content.trim()) continue;

    const chunks = chunkText(content, 2000);

    for (let j = 0; j < chunks.length; j++) {
      const chunkTextValue = chunks[j];

      const embedding = await getEmbedding(chunkTextValue);

      const id = uuidv4();

      await qdrant.upsert(COLLECTION_NAME, {
        points: [
          {
            id,
            vector: embedding,
            payload: {
              filePath,
              chunkIndex: j,
              text: chunkTextValue,
            },
          },
        ],
      });

      totalChunks++;
      if (totalChunks % 20 === 0) {
        console.log(`Indexed chunks: ${totalChunks}`);
      }
    }

    console.log(`Indexed file ${i + 1}/${files.length}: ${filePath}`);
  }

  console.log("\nDONE. Total chunks indexed:", totalChunks);
}

indexRepo().catch((err) => {
  console.error("Indexing failed:", err.message);
  process.exit(1);
});
