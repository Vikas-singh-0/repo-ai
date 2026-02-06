import path from "path";
import fg from "fast-glob";
import fs from "fs-extra";

const REPO_PATH = path.join(process.cwd(), "../Todo-App");

async function scanFiles() {
  const patterns = ["**/*.js", "**/*.ts"];

  const ignore = [
    "**/node_modules/**",
    "**/.git/**",
    "**/dist/**",
    "**/build/**",
    "**/coverage/**",
    "**/*.min.js",
  ];

  return fg(patterns, {
    cwd: REPO_PATH,
    ignore,
    onlyFiles: true,
  });
}

function extractImportantLines(content) {
  const lines = content.split("\n");

  return lines
    .filter((line) => {
      const l = line.trim();
      return (
        l.startsWith("import ") ||
        l.startsWith("const ") ||
        l.includes("require(") ||
        l.includes("app.use(") ||
        l.includes("router.get(") ||
        l.includes("router.post(") ||
        l.includes("router.put(") ||
        l.includes("router.delete(") ||
        l.includes("module.exports") ||
        l.includes("export ")
      );
    })
    .slice(0, 80)
    .join("\n");
}

async function buildRepoMap() {
  const files = await scanFiles();

  const map = [];

  for (const file of files) {
    const absPath = path.join(REPO_PATH, file);
    const content = await fs.readFile(absPath, "utf-8");

    const important = extractImportantLines(content);

    map.push({
      file,
      preview: important,
    });
  }

  await fs.writeJson("repoMap.json", map, { spaces: 2 });

  console.log("✅ Repo map created: repoMap.json");
  console.log("Total files indexed:", map.length);
}

buildRepoMap();
