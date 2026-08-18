# n8n-validation-benchmark

A public, reproducible benchmark for **workflow validators exposed over MCP** in the n8n ecosystem. It measures one thing: **validation honesty** — whether a validator tells an AI agent the truth about a workflow.

Two scored axes, both first-class:

- **Miss rate** — invalid workflows the validator accepts (`valid: true` on a seeded, known defect).
- **False-alarm rate** — valid workflows the validator rejects.

A validator that rubber-stamps broken workflows silently fails agent loops that use `valid: true` as their stop signal. A validator that cries wolf on correct workflows is just as useless — the agent churns on non-problems. Every published table scores **both axes for every endpoint measured**, including [n8n-mcp](https://github.com/czlonkowski/n8n-mcp), whose author also maintains this benchmark.

## Status

**Skeleton.** The fixture format, result schema, probe specifications, and methodology draft are in place; the fixture corpus and the runner harness are open for contribution (see [czlonkowski/n8n-mcp#904](https://github.com/czlonkowski/n8n-mcp/issues/904)). **No results are published yet.** Nothing in this repository currently makes a comparative claim about any validator.

## Layout

| Path | Contents |
|---|---|
| `fixtures/probes/` | Invalid workflows, each with one seeded, documented defect |
| `fixtures/controls/` | Valid workflows that a correct validator must accept |
| `fixtures/README.md` | Fixture envelope format and the pre-registered v1 probe specs |
| `schema/fixture.schema.json` | JSON Schema every fixture must validate against |
| `schema/result.schema.json` | JSON Schema for published result snapshots |
| `docs/METHODOLOGY.md` | What is measured, how results are classified, known limits |
| `results/` | Version-pinned result snapshots (none yet) |

## Design principles

- **Endpoint-neutral fixtures.** Probes and controls are raw n8n workflow JSON plus a defect annotation. They encode nothing about any particular validator, and the harness treats every endpoint as ordinary configuration — none is privileged, mocked, or special-cased.
- **Reproducibility over claimed neutrality.** This benchmark is maintained by the author of one of the tools it will measure. The mitigation is not a disclaimer — it is that fixtures are pure JSON, defect specs are pre-registered before any results are published, snapshots pin every version involved and embed the verbatim tool responses, and anyone can re-run the suite against their own endpoints and check the tables.
- **Ground truth is n8n itself**, not either validator: a control is valid because the pinned n8n release accepts and runs it; a probe is invalid because that release rejects it or cannot run it as intended. See [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md).
- **v1 scope is deliberately narrow**: five seed probes plus controls. The expanded matrix (community nodes, expression syntax, graph/connection errors) comes after v1 publishes and re-runs cleanly across an n8n release bump.

## Contributing

Fixture contributions must validate against `schema/fixture.schema.json` and follow the specs in [`fixtures/README.md`](fixtures/README.md). Methodology disagreements are welcome as issues — the scoring rules are meant to be argued with before the first snapshot is published, not after.

Before opening a fixture pull request, install Node.js 22 and run:

```bash
npm ci
npm run check
```

The same check runs on every pull request and push to `main`. It validates the
JSON Schema plus the invariants a schema cannot see: each fixture ID must equal
its filename, and its `kind` must match the `probes/` or `controls/` directory.

## Trademark note

n8n is a trademark of n8n GmbH. This is an independent project, not affiliated with, sponsored by, or endorsed by n8n GmbH; the name is used descriptively to identify the software the benchmark targets.

## License

[Apache-2.0](LICENSE)
