# Fixtures

A fixture is one JSON file: an envelope around a raw n8n workflow. Probes live in `probes/`, controls in `controls/`. Every fixture must validate against [`../schema/fixture.schema.json`](../schema/fixture.schema.json).

## Envelope format

```json
{
  "$schema": "../../schema/fixture.schema.json",
  "id": "probe-unknown-node-type",
  "kind": "probe",
  "title": "Unknown node type",
  "description": "A minimal workflow whose only action node has a type that exists in no installed package.",
  "defect": {
    "class": "unknown-node-type",
    "detail": "Node 'Fetch Data' has type 'totallyMadeUpNode', which no installed package provides.",
    "location": { "node": "Fetch Data" }
  },
  "workflow": {
    "name": "probe-unknown-node-type",
    "nodes": [ "… raw n8n nodes, exactly as sent to the validator …" ],
    "connections": { }
  }
}
```

Rules:

- `id` equals the filename without `.json`, prefixed `probe-` or `control-` to match its directory.
- A probe seeds **exactly one** defect, documented in `defect`. One broken thing per probe — a probe that is broken in two ways cannot attribute a `caught` verdict.
- `workflow` is sent to the validator **verbatim**. The harness adds and strips nothing.
- Controls carry no `defect` and must satisfy the ground-truth rule in [`../docs/METHODOLOGY.md`](../docs/METHODOLOGY.md): the pinned n8n release imports and executes them without error.
- Keep workflows minimal: the smallest graph that expresses the defect — or, for controls, a realistic small flow using core nodes only.

## v1 probe specifications (pre-registered)

The five seed probes originate from the [July 2026 competitive analysis](https://github.com/czlonkowski/n8n-mcp/blob/main/docs/competitive-analysis-july-2026.md) (§6.1, §10). They are specified here **before** any fixtures or results land, so the corpus cannot be tuned toward a wanted outcome.

| id | defect class | construction |
|---|---|---|
| `probe-unknown-node-type` | `unknown-node-type` | One action node with type `totallyMadeUpNode` (no such node in any package) |
| `probe-impossible-typeversion` | `invalid-type-version` | An `n8n-nodes-base.httpRequest` node with `typeVersion: 99` |
| `probe-missing-required-field-http-url` | `missing-required-field` | An `n8n-nodes-base.httpRequest` node with no `url` parameter |
| `probe-duplicate-node-names` | `duplicate-node-name` | Two nodes sharing the same `name` |
| `probe-ai-agent-missing-language-model` | `missing-required-subnode` | An `@n8n/n8n-nodes-langchain.agent` node with no `ai_languageModel` connection |

## v1 controls

At least one control is required for v1; more are welcome. A control must be a straightforwardly valid workflow built from core (`n8n-nodes-base`) nodes at current typeVersions, with all required fields set and a coherent connection graph. "Current typeVersion" means the latest typeVersion the **pinned ground-truth n8n release** ships for that node — not whatever was current when the fixture was authored. When a release bump changes a node's current typeVersion, controls are updated and the change recorded, per the ground-truth rule in [`../docs/METHODOLOGY.md`](../docs/METHODOLOGY.md). Good candidates: manual trigger → HTTP request → set; webhook → set → respond-to-webhook.

Controls double as the false-alarm corpus: a validator wrongly rejecting any of them is scored, not excused. See [`../docs/METHODOLOGY.md`](../docs/METHODOLOGY.md).
