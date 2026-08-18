import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import Ajv2020 from "ajv/dist/2020.js";

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

function formatSchemaErrors(file, errors) {
  return errors.map((error) => {
    const location = error.instancePath || "/";
    return `${file}${location}: ${error.message}`;
  });
}

export async function validateFixtureTree(root = repositoryRoot) {
  const schemaPath = path.join(root, "schema", "fixture.schema.json");
  const schema = JSON.parse(await readFile(schemaPath, "utf8"));
  // `defect` is declared at the root and conditionally required inside allOf.
  // Ajv's strictRequired check only searches the immediate subschema, so keep
  // every other strict check while allowing this valid cross-level reference.
  const validate = new Ajv2020({
    allErrors: true,
    strict: true,
    strictRequired: false,
  }).compile(schema);
  const errors = [];
  let fixtureCount = 0;

  for (const kind of ["probe", "control"]) {
    const directory = path.join(root, "fixtures", `${kind}s`);
    const entries = await readdir(directory, { withFileTypes: true });
    const files = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
      .map((entry) => entry.name)
      .sort();

    for (const fileName of files) {
      fixtureCount += 1;
      const filePath = path.join(directory, fileName);
      const relativePath = path.relative(root, filePath);
      let fixture;
      try {
        fixture = JSON.parse(await readFile(filePath, "utf8"));
      } catch (error) {
        errors.push(`${relativePath}: invalid JSON (${error.message})`);
        continue;
      }

      if (!validate(fixture)) {
        errors.push(...formatSchemaErrors(relativePath, validate.errors ?? []));
      }

      const expectedId = path.basename(fileName, ".json");
      if (fixture.id !== expectedId) {
        errors.push(
          `${relativePath}/id: must equal filename without .json (${expectedId})`,
        );
      }
      if (fixture.kind !== kind) {
        errors.push(
          `${relativePath}/kind: must be ${kind} inside fixtures/${kind}s/`,
        );
      }
    }
  }

  return { errors, fixtureCount };
}

const invokedPath = process.argv[1]
  ? pathToFileURL(path.resolve(process.argv[1])).href
  : "";
if (import.meta.url === invokedPath) {
  const { errors, fixtureCount } = await validateFixtureTree();
  if (errors.length > 0) {
    console.error(`Fixture validation failed with ${errors.length} error(s):`);
    for (const error of errors) {
      console.error(`- ${error}`);
    }
    process.exitCode = 1;
  } else {
    console.log(
      `Validated ${fixtureCount} fixtures against schema and path invariants.`,
    );
  }
}
