# Engineering Log

Record only issues that affect infrastructure, deployment, security, reliability, observability, cost, or repeatability. Skip routine syntax mistakes and one-off typos. For each material issue, capture symptoms, evidence, impact, cause, options, selected resolution, and verification.

## 2026-12-29 - Docker engine unavailable

- **Area:** Local container runtime / environment readiness.
- **Symptom:** `docker version` returned client details, then failed to connect to `unix:///Users/pd/.docker/run/docker.sock`; Docker Compose could not reach the daemon.
- **Impact:** Cannot yet build or run the Compose container, which blocks container-level verification and local Kubernetes work.
- **Evidence:** Docker CLI 29.8.2 is installed; active context reported as `desktop-linux`; socket path did not exist when checked.
- **Likely cause:** Docker Desktop's Linux VM/engine was not running or had not finished starting. A context/socket mismatch is a secondary possibility.
- **Options:** Start Docker Desktop and recheck; inspect `docker context ls` if the daemon remains unavailable; restart Docker Desktop if its UI reports a failed engine start.
- **Proposed resolution:** Start Docker Desktop, then run `docker info` and `docker compose version`. Do not change contexts or reset Docker data unless the evidence points to a context or daemon-state problem.
- **Status:** Open; no configuration or data reset attempted.
- **Verification needed:** `docker info` reaches the server and `docker compose version` succeeds.
