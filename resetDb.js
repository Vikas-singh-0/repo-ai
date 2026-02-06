import { QdrantClient } from "@qdrant/js-client-rest";

const qdrant = new QdrantClient({ url: "http://localhost:6333" });

async function reset() {
  const name = "node_repo";

  try {
    await qdrant.deleteCollection(name);
    console.log("Deleted collection:", name);
  } catch (err) {
    console.log("Collection did not exist or already deleted.");
  }
}

reset();
