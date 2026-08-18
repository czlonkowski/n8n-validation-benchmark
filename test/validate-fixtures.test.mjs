import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { validateFixtureTree } from "../scripts/validate-fixtures.mjs";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const temporaryRoots = [];

after(async () => {
  await Promise.all(
    temporaryRoots.map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

async function fixtureTreeCopy() {
  const root = await mkdtemp(path.join(os.tmpdir(), "n8n-fixtures-"));
  temporaryRoots.push(root);
  await cp(path.join(repositoryRoot, "schema"), path.join(root, "schema"), {
    recursive: true,
  });
  await cp(path.join(repositoryRoot, "fixtures"), path.join(root, "fixtures"), {
    recursive: true,
  });
  return root;
}

test("the committed fixture corpus is valid", async () => {
  const result = await validateFixtureTree(repositoryRoot);
  assert.deepEqual(result, { errors: [], fixtureCount: 7 });
});

test("a fixture id must equal its filename", async () => {
  const root = await fixtureTreeCopy();
  const fixturePath = path.join(
    root,
    "fixtures",
    "controls",
    "control-manual-http-set.json",
  );
  const fixture = JSON.parse(await readFile(fixturePath, "utf8"));
  fixture.id = "control-renamed-without-moving-file";
  await writeFile(fixturePath, `${JSON.stringify(fixture, null, 2)}\n`);

  const { errors } = await validateFixtureTree(root);
  assert.ok(errors.some((error) => error.includes("must equal filename")));
});

test("a fixture kind must match its directory", async () => {
  const root = await fixtureTreeCopy();
  const fixturePath = path.join(
    root,
    "fixtures",
    "controls",
    "control-manual-http-set.json",
  );
  const fixture = JSON.parse(await readFile(fixturePath, "utf8"));
  fixture.kind = "probe";
  fixture.id = "probe-manual-http-set";
  fixture.defect = { class: "other", detail: "Intentional test mutation." };
  await writeFile(fixturePath, `${JSON.stringify(fixture, null, 2)}\n`);

  const { errors } = await validateFixtureTree(root);
  assert.ok(errors.some((error) => error.includes("must be control")));
});

test("a schema-invalid fixture fails validation", async () => {
  const root = await fixtureTreeCopy();
  const fixturePath = path.join(
    root,
    "fixtures",
    "probes",
    "probe-unknown-node-type.json",
  );
  const fixture = JSON.parse(await readFile(fixturePath, "utf8"));
  delete fixture.title;
  await writeFile(fixturePath, `${JSON.stringify(fixture, null, 2)}\n`);

  const { errors } = await validateFixtureTree(root);
  assert.ok(
    errors.some((error) => error.includes("must have required property 'title'")),
  );
});
