import { watch } from "node:fs";

function build() {
  const result = Bun.spawnSync([process.execPath, "main.js"], {
    stdout: "inherit",
    stderr: "inherit",
  });
  if (result.exitCode !== 0) console.error("Build failed; waiting for changes.");
}

let pending;
const rebuild = () => {
  clearTimeout(pending);
  pending = setTimeout(build, 100);
};

for (const path of ["src", "docs"]) watch(path, { recursive: true }, rebuild);
watch("main.js", rebuild);
build();
