import { QdrantClient } from '@qdrant/js-client-rest';
import ollama from 'ollama';

const qdrant = new QdrantClient({ host: '127.0.0.1', port: 6333 });
const COLLECTION_NAME = "local_knowledge_base2";

async function runLocalAI() {
  // 1. Create Collection (mxbai-embed-large uses 1024 dimensions)
  // await qdrant.createCollection(COLLECTION_NAME, {
  //   vectors: { size: 1024, distance: 'Cosine' }
  // });

  // // 2. Data to store (e.g., your YouTube script ideas or Stock notes)
  // const scripts = [
  //   "The Tata Punch EV has a range of 315km and focuses on urban safety.",
  //   "A roast of the Indian education system should focus on outdated syllabus.",
  //   "Stock analysis: JSW Energy is showing bullish patterns on the weekly chart."
  // ];

  // console.log("Encoding and storing data locally...");

  // for (let i = 0; i < scripts.length; i++) {
  //   const embed = await ollama.embeddings({
  //     model: 'mxbai-embed-large',
  //     prompt: scripts[i],
  //   });

  //   await qdrant.upsert(COLLECTION_NAME, {
  //     points: [{
  //       id: i + 1,
  //       vector: embed.embedding,
  //       payload: { content: scripts[i] }
  //     }]
  //   });
  // }

  // 3. Ask a question
  const query = "summarise everything";
  const queryEmbed = await ollama.embeddings({
    model: 'mxbai-embed-large',
    prompt: query,
  });

  // 4. Search Qdrant
  const searchResult = await qdrant.search(COLLECTION_NAME, {
    vector: queryEmbed.embedding,
    limit: 1,
  });

  const context = searchResult[0].payload.content;

  // 5. Generate Answer with Local LLM (Llama 3)
  const response = await ollama.chat({
    model: 'qwen2.5-coder:7b',
    messages: [
      { role: 'system', content: `Use this context to answer: ${context}` },
      { role: 'user', content: query }
    ],
  });

  console.log("\n--- AI Response ---");
  console.log(response.message.content);
}

runLocalAI().catch(console.error);