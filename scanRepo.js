import path from "path";
import fg from "fast-glob";

async function scanRepo() {
  const repoPath = path.join(process.cwd(), "../Todo-App");

  const patterns = ["**/*.js", "**/*.ts", "**/*.md", "**/*.yml", "**/*.yaml"];

  const ignore = [
    "**/node_modules/**",
    "**/.git/**",
    "**/dist/**",
    "**/build/**",
    "**/coverage/**",
  ];

  const files = await fg(patterns, {
    cwd: repoPath,
    ignore,
    dot: false,
    onlyFiles: true,
  });

  console.log("Repo path:", repoPath);
  console.log("Total files found:", files.length);

  console.log("\nSample files:");
  files.slice(0, 20).forEach((f) => console.log(" -", f));
}

scanRepo();
