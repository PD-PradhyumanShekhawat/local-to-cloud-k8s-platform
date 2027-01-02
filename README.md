# Local-to-Cloud Kubernetes Platform

A production-style platform engineering project that builds and verifies a small API locally, packages it as a hardened container, runs it on local Kubernetes, and extends the platform toward AWS EKS after the cloud design and cost are reviewed.

The API is a demonstration workload. Its task data is held in memory and resets when the process restarts; it is not a durable task-management service. The portfolio focus is the delivery and operation of the workload.

## Current milestone

**Milestone 0: service and container baseline.** The Node.js API, unit tests, container image, and local Compose service are built. Five tests pass, and the container has been started locally. Liveness/readiness and task create/list calls have been verified. The container runs as the non-root `node` user with a read-only root filesystem and all capabilities dropped. See [`docs/engineering-log.md`](docs/engineering-log.md) for the Docker access issue and resolution.

**Milestone 1: local Kubernetes deployment.** A `kind` cluster is running locally. The API is deployed in a restricted namespace with one replica, resource requests/limits, and startup, liveness, and readiness probes. The Deployment reached 1/1 Ready, and task create/list calls succeeded through the Kubernetes Service.

**Milestone 2: continuous integration.** GitHub Actions runs the unit tests, builds the container image, and checks the readiness endpoint with a read-only, non-root, capability-restricted container on pushes and pull requests to `master`.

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

## Local Kubernetes

The local cluster uses `kind`, which runs Kubernetes nodes as Docker containers. Build the image first, then load that image into the cluster because the local image is not in a remote registry.

```sh
kind create cluster --name portfolio-local
kind load docker-image local-to-cloud-platform-api:dev --name portfolio-local
kubectl apply -k k8s/base
kubectl -n platform-demo rollout status deployment/platform-api
kubectl -n platform-demo port-forward service/platform-api 18080:80
```

In another terminal, call `http://127.0.0.1:18080/health/ready`. Port 18080 avoids colliding with the Compose service on port 8080. The Deployment starts with one replica because the demo task store is process-local. Do not increase replicas until the application state model is changed; otherwise requests routed to different pods can observe different task lists.

Remove only the project namespace with `kubectl delete namespace platform-demo`. Remove the local cluster with `kind delete cluster --name portfolio-local` when you are done with this local environment.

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
3. Run automated tests and a hardened-container smoke check in GitHub Actions; add image supply-chain controls.
4. Add metrics, dashboards, and failure drills; record measured results.
5. Add policy-as-code checks and document security decisions.
6. Design the AWS EKS stage, estimate ongoing cost, and wait for explicit approval before creating billable resources.

## Working records

- [`docs/learning-notes.md`](docs/learning-notes.md): concepts and explanations for revision.
- [`docs/engineering-log.md`](docs/engineering-log.md): material DevOps/cloud issues, evidence, options, resolution, and verification.
- [`docs/demo-plan.md`](docs/demo-plan.md): planned final video walkthrough and evidence to capture.
- [CI workflow](.github/workflows/ci.yaml): automated test, image build, and hardened-container smoke check.
