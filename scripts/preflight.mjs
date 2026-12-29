import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const major = (v) => Number(v.trim().replace(/^v/, "").split(".")[0]);

export const requiredNodeMajor = () =>
  major(readFileSync(new URL("../.nvmrc", import.meta.url), "utf8"));

export function checkNodeVersion(currentVersion = process.version, required = requiredNodeMajor()) {
  if (major(currentVersion) < required) {
    return `node ${required}+ required (.nvmrc), running ${currentVersion}. Run: nvm use`;
  }
  return null;
}

export function checkNodeModulesNotSymlink(cwd = process.cwd()) {
  try {
    if (lstatSync(join(cwd, "node_modules")).isSymbolicLink()) {
      return "node_modules is a symlink, which Turbopack rejects. Remove the link first, or both fixes write through it into the main checkout: `rm node_modules && cp -Rc <main>/node_modules node_modules` or `rm node_modules && npm ci`.";
    }
  } catch (err) {
    if (err && typeof err === "object" && "code" in err && err.code === "ENOENT") {
      return null;
    }
    throw err;
  }
  return null;
}

// Matched by path so a sibling project's dev server doesn't block this build.
// pgrep takes a regex, so the path has to be escaped; it is passed as an argv
// entry rather than a shell string, which also keeps pgrep from matching the
// lookup itself. A missing pgrep leaves a non-zero status and the build runs.
export function checkNoRunningDevServer(cwd = process.cwd()) {
  const pattern =
    `${cwd}/node_modules/.bin/next dev`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const { status, stdout } = spawnSync("pgrep", ["-f", pattern], { encoding: "utf8" });
  if (status === 0) {
    const pids = stdout.trim().split("\n").join(", ");
    return `next dev is running (pid ${pids}); the build would poison its .next. Stop it first.`;
  }
  return null;
}

export function runPreflight(mode, cwd = process.cwd(), currentVersion = process.version) {
  const nodeError = checkNodeVersion(currentVersion);
  if (nodeError) return nodeError;
  if (mode === "dev") {
    const symlinkError = checkNodeModulesNotSymlink(cwd);
    if (symlinkError) return symlinkError;
  }
  if (mode === "build") {
    const devError = checkNoRunningDevServer(cwd);
    if (devError) return devError;
  }
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const error = runPreflight(process.argv[2]);
  if (error) {
    console.error(`\n  preflight: ${error}\n`);
    process.exit(1);
  }
}
