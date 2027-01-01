// Tests of the extension's behaviour, against a fake `vscode` module.

import assert from "node:assert/strict";
import { register } from "node:module";
import { beforeEach, test } from "node:test";
import type { ExtensionContext } from "vscode";
import {
  fake,
  window,
  type FakeCompletionItem,
} from "./support/fake-vscode.ts";

register("./support/vscode-hook.ts", import.meta.url);
const { activate } = await import("../src/extension.ts");

function start(): void {
  activate({ subscriptions: [] } as unknown as ExtensionContext);
  assert.deepEqual(fake.errorMessages, []);
}

function completions(): FakeCompletionItem[] {
  assert.equal(fake.providers.length, 1, "one provider is registered");
  return fake.providers[0]!.provider.provideCompletionItems();
}

const labels = () => completions().map((item) => item.label);

beforeEach(() => fake.reset());

test("suggests global and workspace names, deduplicated and sorted", () => {
  fake.configuration.set("markdown-contacts.globalNames", ["Zoe", "Ana"]);
  fake.configuration.set("markdown-contacts.workspaceNames", ["bob", "Ana"]);
  start();
  assert.deepEqual(labels(), ["Ana", "bob", "Zoe"]);
});

test("completes after the contact symbol, without inserting it twice", () => {
  fake.configuration.set("markdown-contacts.globalNames", ["Ana"]);
  start();
  assert.deepEqual(fake.providers[0]!.triggers, ["@"]);
  const [item] = completions();
  assert.equal(item?.filterText, "@Ana");
  assert.equal(item?.insertText, "Ana");
});

test("finds contacts in the active, opened and saved documents", () => {
  window.activeTextEditor = { document: fake.document("hi @PabloPicasso!") };
  start();
  fake.open(fake.document("@Opened and me@lowercase.com"));
  fake.save(fake.document("@Saved, @Saved"));
  assert.deepEqual(labels(), ["Opened", "PabloPicasso", "Saved"]);
});

test("finds contacts with ñ", () => {
  start();
  fake.open(fake.document("@Ñoño and @IñakiMuñoz"));
  assert.deepEqual(labels(), ["IñakiMuñoz", "Ñoño"]);
});

test("supports # as the contact symbol", () => {
  fake.configuration.set("markdown-contacts.symbol", "#");
  start();
  fake.open(fake.document("#Ana @Bob"));
  assert.deepEqual(fake.providers[0]!.triggers, ["#"]);
  assert.deepEqual(labels(), ["Ana"]);
});

test("reloads the configured names when the configuration changes", () => {
  fake.configuration.set("markdown-contacts.globalNames", ["Old"]);
  start();
  fake.changeConfiguration("markdown-contacts.globalNames", ["New"]);
  assert.deepEqual(labels(), ["New"]);
});

test("reports an unsupported contact symbol", () => {
  fake.configuration.set("markdown-contacts.symbol", "!");
  activate({ subscriptions: [] } as unknown as ExtensionContext);
  assert.equal(fake.errorMessages.length, 1);
  assert.match(fake.errorMessages[0]!, /contact symbol '!'/);
});
