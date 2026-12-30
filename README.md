# Local-to-Cloud Kubernetes Platform

A production-style platform engineering portfolio project. We will develop and verify a small API locally, package it as a hardened container, run it on local Kubernetes, and then extend the platform toward AWS EKS after reviewing the cloud design and cost.

The API is a demonstration workload. Its task data is held in memory and resets when the process restarts; it is not a durable task-management service. The portfolio focus is the delivery and operation of the workload.

## Current milestone

**Milestone 0: service and container baseline.** The repository includes a small Node.js API, request logging, health endpoints, input validation, tests using Node's built-in test runner, a non-root image, and a restrictive local Compose service definition. Docker Desktop is installed on the development Mac, but its engine was not available during the first check; see [`docs/engineering-log.md`](docs/engineering-log.md).

## Run locally

Requires Node.js 20 or later and Docker Desktop.

```sh
npm test
npm start
```

In another terminal:

```sh
curl -i http://localhost:8080/health/live
curl -i http://localhost:8080/health/ready
curl -i http://localhost:8080/api/v1/tasks
curl -i -X POST http://localhost:8080/api/v1/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Review the platform baseline"}'
```

Run the container after Docker Desktop is ready:

```sh
docker compose up --build
```

Stop it with `Ctrl-C`, then run `docker compose down`.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health/live` | Liveness check: the process can serve requests. |
| GET | `/health/ready` | Readiness check: this baseline service is ready to accept requests. |
| GET | `/api/v1/tasks` | List in-memory demo tasks. |
| POST | `/api/v1/tasks` | Create an in-memory demo task with a non-empty title (up to 120 characters). |

## Project path

1. Establish and verify the service and local container baseline.
2. Build a local Kubernetes cluster and deploy the service with explicit probes, resource requests/limits, and a restricted security context.
3. Add CI checks and image supply-chain controls.
4. Add metrics, dashboards, and failure drills; record measured results.
5. Add policy-as-code checks and document security decisions.
6. Design the AWS EKS stage, estimate ongoing cost, and wait for explicit approval before creating billable resources.

## Working records

- [`docs/learning-notes.md`](docs/learning-notes.md): concepts and explanations for revision.
- [`docs/engineering-log.md`](docs/engineering-log.md): material DevOps/cloud issues, evidence, options, resolution, and verification.
- [`docs/demo-plan.md`](docs/demo-plan.md): planned final video walkthrough and evidence to capture.
