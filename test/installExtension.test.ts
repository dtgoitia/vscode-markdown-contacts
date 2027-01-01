// Tests of scripts/install-extension.sh: it packages the extension as a .vsix
// and installs it with the VS Code CLI. The CLI is a fake
// (test/fixtures/fake-code/fake-code.sh) that logs its calls and keeps a copy
// of the .vsix it gets, so the real VS Code is never touched.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import Module, { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { listEntries, readEntry } from "./support/zip.ts";

const root = path.join(import.meta.dirname, "..");
const fakeCode = path.join(root, "test/fixtures/fake-code/fake-code.sh");

/** PATH without any directory that holds a real `code` or `code-insiders`. */
function pathWithoutVsCode(tmp: string): string {
  // Such a directory may hold needed tools too (e.g. /usr/bin), so replace it
  // with links to everything else in it.
  return (process.env["PATH"] ?? "")
    .split(path.delimiter)
    .filter((dir) => dir !== "")
    .map((dir, index) => {
      const names = ["code", "code-insiders"];
      if (!names.some((name) => fs.existsSync(path.join(dir, name)))) {
        return dir;
      }
      const links = path.join(tmp, `path-${index}`);
      fs.mkdirSync(links);
      for (const name of fs.readdirSync(dir)) {
        if (names.includes(name)) continue;
        fs.symlinkSync(path.join(dir, name), path.join(links, name));
      }
      return links;
    })
    .join(path.delimiter);
}

/** Runs the script with fake CLIs on PATH, and the given CLI override. */
function install(t: TestContext, onPath: string[], override?: string) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "install-extension-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const bin = path.join(tmp, "bin");
  const vsixDir = path.join(tmp, "vsix");
  const log = path.join(tmp, "calls.log");
  fs.mkdirSync(bin);
  fs.mkdirSync(vsixDir);
  fs.writeFileSync(log, "");
  for (const name of onPath) fs.symlinkSync(fakeCode, path.join(bin, name));

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: [bin, pathWithoutVsCode(tmp)].join(path.delimiter),
    FAKE_CODE_LOG: log,
    FAKE_CODE_VSIX_DIR: vsixDir,
  };
  delete env["MARKDOWN_CONTACTS_CLI"];
  if (override !== undefined) env["MARKDOWN_CONTACTS_CLI"] = override;

  const result = spawnSync(
    "sh",
    [path.join(root, "scripts/install-extension.sh")],
    {
      env,
      stdio: ["ignore", "pipe", "pipe"],
      encoding: "utf8",
      timeout: 120_000,
    },
  );
  return {
    tmp,
    status: result.status,
    output: `${result.stdout}${result.stderr}`,
    calls: fs.readFileSync(log, "utf8").split("\n").filter(Boolean),
    vsixes: fs.readdirSync(vsixDir).map((name) => path.join(vsixDir, name)),
  };
}

test("installs a .vsix that holds only what the extension needs", (t) => {
  const run = install(t, ["code-insiders", "code"]);
  assert.equal(run.status, 0, run.output);
  assert.equal(run.calls.length, 1);
  assert.match(
    run.calls[0]!,
    /^code-insiders --install-extension \S+\.vsix --force$/,
  );

  const files = listEntries(run.vsixes[0]!)
    .filter((name) => name.startsWith("extension/") && !name.endsWith("/"))
    .map((name) => name.slice("extension/".length).toLowerCase())
    .sort();
  assert.deepEqual(files, [
    "changelog.md",
    "dist/extension.cjs",
    "license.txt",
    "package.json",
    "readme.md",
  ]);

  // The bundle loads on its own: nothing but `vscode` is left to resolve.
  const bundle = path.join(run.tmp, "extension.cjs");
  fs.writeFileSync(
    bundle,
    readEntry(run.vsixes[0]!, "extension/dist/extension.cjs"),
  );
  const loader = Module as unknown as {
    _load: (request: string, ...rest: unknown[]) => unknown;
  };
  const load = loader._load;
  loader._load = (request, ...rest) =>
    request === "vscode"
      ? { window: { createOutputChannel: () => ({}) } }
      : load(request, ...rest);
  t.after(() => (loader._load = load));
  const extension = createRequire(import.meta.url)(bundle);
  assert.equal(typeof extension.activate, "function");
});

test("falls back to code", (t) => {
  const run = install(t, ["code"]);
  assert.equal(run.status, 0, run.output);
  assert.match(run.calls.join("\n"), /^code --install-extension/);
});

test("MARKDOWN_CONTACTS_CLI overrides the CLI", (t) => {
  const run = install(t, ["code-insiders", "my-code"], "my-code");
  assert.equal(run.status, 0, run.output);
  assert.match(run.calls.join("\n"), /^my-code --install-extension/);
});

test("fails when there is no VS Code CLI", (t) => {
  const run = install(t, []);
  assert.notEqual(run.status, 0);
  assert.match(run.output, /MARKDOWN_CONTACTS_CLI/);
});
