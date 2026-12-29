/**
 * Tags the built package as the version of package.json, for whoever installs it from GitHub.
 * The tag holds only what the package needs, so nobody has to build it. Push it to release it.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";

const own = JSON.parse(readFileSync("package.json", "utf8"));
const tag = `v${own.version}`;
const index = ".git/release-index";

const git = (args: string[], input?: string) =>
  execFileSync("git", args, {
    encoding: "utf8",
    env: { ...process.env, GIT_INDEX_FILE: index },
    stdio: ["pipe", "pipe", "inherit"],
    ...(input !== undefined && { input }),
  }).trim();

if (execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }))
  throw new Error("Commit first.");
if (git(["tag", "--list", tag])) throw new Error(`${tag} is already out. Raise the version.`);
if (!readFileSync("README.md", "utf8").includes(`#${tag}`))
  throw new Error(`README.md does not install ${tag}.`);

try {
  git(["add", "--force", "dist", "README.md", "LICENSE"]);
  // With scripts, npm would try to build it again.
  const { scripts: _, devDependencies: __, ...manifest } = own;
  const blob = git(["hash-object", "-w", "--stdin"], `${JSON.stringify(manifest, null, 2)}\n`);
  git(["update-index", "--add", "--cacheinfo", `100644,${blob},package.json`]);
  const source = git(["rev-parse", "HEAD"]);
  const commit = git([
    "commit-tree",
    git(["write-tree"]),
    "-m",
    `the-visualizers ${own.version}`,
    "-m",
    `Built from ${source}`,
  ]);
  git(["tag", "-m", `the-visualizers ${own.version}`, tag, commit]);
  console.log(`${tag} is ready. Release it with: git push origin ${tag}`);
} finally {
  rmSync(index, { force: true });
}
