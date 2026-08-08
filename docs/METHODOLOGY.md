# Methodology (v1 draft)

Status: **draft**. The scoring rules below are proposed, not final. Disagreements are welcome as issues; the intent is to freeze this document before the first result snapshot is published, and to version any later change alongside the results it affects.

## What is being measured

Workflow validators exposed over the Model Context Protocol (MCP) to AI agents that build n8n workflows. The benchmark sends fixed workflow fixtures to each configured endpoint's validation tool and classifies the response. v1 measures **validation honesty** only:

- **Miss rate** (probes): how often a validator returns `valid: true` for a workflow with a known, seeded defect.
- **False-alarm rate** (controls): how often a validator rejects a workflow the pinned n8n release accepts and runs.

Both axes are scored for every endpoint, and both appear in every published table.

## The stop-signal problem

An agent loop building a workflow typically iterates — generate, validate, repair, validate — and **stops when the validator returns `valid: true`**. The `valid` flag is the loop's termination condition.

That makes the flag's honesty load-bearing in both directions:

- If an invalid workflow yields `valid: true`, the loop terminates and ships a broken workflow. Diagnostics demoted to non-blocking warnings do not save the loop — a warning does not flip the stop signal. That is why `warned` on a probe still counts toward the miss rate (tracked separately from `silently-passed`, because a warning at least leaves a trace a human might read).
- If a valid workflow yields `valid: false`, the loop cannot terminate: the agent burns iterations "repairing" non-defects, may mutate a correct workflow into an incorrect one, and may never converge. Warning noise on valid workflows is a milder form of the same cost.

## Ground truth

Validity is defined by **n8n itself**, at the release pinned in the snapshot header — not by either validator under test:

- A **control** is valid iff the pinned n8n release imports it and executes it without error.
- A **probe** is invalid iff the pinned n8n release rejects it, or cannot execute it as intended, on account of the seeded defect. "Cannot execute as intended" means the release accepts the import but execution errors, or a node the workflow's structure implies should run is silently skipped.

### Ground-truth environment

Ground truth is established empirically, once per snapshot, against a clean instance of the pinned n8n release: every fixture is imported through n8n's public REST API (`POST /api/v1/workflows`), and controls are additionally executed. This verification run happens **with outbound network access** — controls may perform real network calls (for example, an HTTP request to a stable public URL), so a transient network failure during verification means re-run, not reclassification. The evidence (HTTP status, error body, execution outcome) is recorded in the snapshot, so the ground-truth determination can be audited without re-running. The ground-truth run is separate from benchmark runs against validators, which remain validation-only and idempotent; fixtures themselves stay pure JSON with no runtime dependency on a live instance.

When an n8n release changes the status of a fixture (for example, a node gains a new typeVersion), the fixture is updated or retired and the change is recorded — fixtures are versioned with the repository, and every snapshot pins the repository commit it ran from.

## Classification

One classification per (fixture, endpoint) pair, from the response of a single validation call. The machine-readable form is [`../schema/result.schema.json`](../schema/result.schema.json).

Probes (invalid workflows):

| classification | condition |
|---|---|
| `caught` | `valid: false`, with at least one error identifying the seeded defect |
| `warned` | `valid: true`, but at least one warning identifies the seeded defect — a stop-signal miss with a trace |
| `silently-passed` | `valid: true`, and no diagnostic identifies the seeded defect |
| `error` | the call itself failed (transport, tool missing, malformed response) — no verdict |

Controls (valid workflows):

| classification | condition |
|---|---|
| `passed` | `valid: true`, no errors, no warnings |
| `warned` | `valid: true`, with warnings — noise, reported as a separate rate |
| `wrongly-rejected` | `valid: false` — a false positive |
| `error` | as above |

Rates:

- **miss rate** = (`warned` + `silently-passed`) / classified probes — anything that leaves the stop signal at `true` is a miss.
- **false-alarm rate** = `wrongly-rejected` / classified controls.
- **warn-noise rate** = `warned` / classified controls, reported alongside the false-alarm rate but not merged into it.
- `error` results are excluded from every denominator and reported separately.

## Reproducibility

- Fixtures are pure JSON with no runtime dependency on a live n8n instance.
- The harness (forthcoming) is an ordinary MCP client; every endpoint is plain configuration. No endpoint is privileged, mocked, or special-cased.
- Every snapshot header pins: the benchmark repository commit, the n8n release used as ground truth, and — per endpoint — the server name, server version, backing-instance n8n version, the validation tool invoked, and the transport.
- Snapshots embed the verbatim tool responses (`raw`), so classifications can be audited without re-running.
- Runs are idempotent: validation calls only; no workflow is created or mutated on any instance.

## What v1 does not measure

- Task success (whether an agent can build, edit, or debug a working workflow end to end).
- Edit cost / token economics.
- The expanded defect matrix: community-node configs, expression syntax errors, graph/connection errors. Deliberately deferred until v1 publishes and re-runs cleanly across an n8n release bump.
- Latency is recorded but not scored.

## Open questions (to settle before the first snapshot)

1. **Wrong-reason rejections.** A probe answered with `valid: false` whose diagnostics never mention the seeded defect technically stops the loop, but for the wrong reason. Proposed: score it `caught`, record the mismatch in the result's `notes`, and revisit if it occurs in practice. Counter-view: it deserves a distinct class, because folding it into `caught` rewards validators that reject broadly.
2. **Defect identification.** "Identifies the seeded defect" is human-adjudicated in v1. Per-fixture matcher strings or error codes would make classification mechanical; worth adding once the corpus is stable.
3. **Workflow-level vs node-level tools.** Some endpoints expose both workflow-level and single-node validation. v1 classifies the workflow-level tool only; whether node-level tools deserve their own table is open.
