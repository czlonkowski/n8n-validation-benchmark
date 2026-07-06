# Result snapshots

None published yet.

Each run will be committed as `results/<YYYY-MM-DD>-n8n-<version>/`:

- `snapshot.json` — machine-readable, validates against [`../schema/result.schema.json`](../schema/result.schema.json)
- `README.md` — the rendered table for humans

Publication criteria: the v1 fixture corpus is merged, the harness is merged and produces schema-valid snapshots, and the methodology document is frozen for that run. Every snapshot is self-describing — the benchmark commit, the n8n ground-truth release, and each endpoint's server version are pinned in its header.
