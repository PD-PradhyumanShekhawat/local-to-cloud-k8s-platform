# Learning Notes: Local-to-Cloud Kubernetes Platform

This document is the project revision guide. Each milestone adds concepts with an explanation of why they are used, how they are implemented, and what evidence verifies them.

## Project goal

Build a small service and a repeatable platform path around it: local process, container, local Kubernetes, automated delivery, observability, security checks, then a cost-reviewed AWS EKS design. The API is a workload to exercise the platform, not the project's main product.

## Concepts introduced in milestone 0

### HTTP service and API contract

The Node.js service uses the built-in HTTP server and exposes a small set of routes. The method and path define the operation; the status code and JSON body tell a client what happened. A stable API contract allows the service to be tested independently from Docker and Kubernetes.

### Liveness and readiness

Liveness answers whether a process is alive enough to keep running. Readiness answers whether it should receive traffic. Kubernetes uses these signals for different actions: a failed liveness probe can trigger a restart, while a failed readiness probe removes a pod from service endpoints. This baseline has no external dependency, so readiness initially reports ready; when dependencies are added, readiness must check them deliberately.

### Graceful shutdown

When a container or pod is stopped, the process should stop accepting new work and finish in-flight requests within a bounded period. The server listens for termination signals and uses a ten-second shutdown timeout.

### Structured logs

Structured logs store named fields rather than relying only on free-form text. Request logs include method, path, response status, and elapsed time, which makes later aggregation and incident investigation easier.

### Container image

A container image packages the application and runtime filesystem needed to run it. This image starts from the small Alpine Node image, copies only the service and package metadata, and runs as the built-in unprivileged `node` account. A later hardening milestone will compare this baseline with a smaller multi-stage or distroless image.

### Least privilege in the container

The final image runs as a non-root user. Compose also drops Linux capabilities, enables a read-only root filesystem, and prevents gaining extra privileges. These controls reduce the potential impact of a compromised process. The container has been verified with these settings.

### Stateless demo workload

Tasks are held in process memory for this first milestone. A restart loses them. This keeps focus on the platform baseline and provides a concrete way to study replica behavior, persistent state, and when to use a managed database.

## Evidence to collect later

- Build and test outcomes, including test count.
- Container image size and vulnerability-scan results.
- Kubernetes rollout time, readiness behavior, and restart behavior.
- Load-test request count, throughput, latency percentiles, and error rate with the test conditions recorded.
- Alert detection and recovery times during controlled failure drills.
- Cost estimate and resource assumptions for the AWS design.

Never turn a target into a result. Record the tool, environment, test conditions, and date with every measured number.

## Concepts introduced in the local Kubernetes stage

### Cluster and node

A Kubernetes cluster is the control plane plus worker nodes that schedule and run workloads. `kind` provides a local cluster by running node containers in Docker. This makes it possible to exercise Kubernetes behavior without creating cloud infrastructure.

### Deployment and desired state

A Deployment declares the desired number and shape of application pods. Kubernetes continuously compares the desired state with the current state and replaces failed pods. The one-replica setting is intentional because this demo stores tasks in process memory.

### Service and stable networking

A Service provides a stable in-cluster name and virtual IP for matching pods. The API container listens on port 8080; the Service exposes port 80 and forwards to the named container port. `kubectl port-forward` makes that Service reachable from the development Mac for local verification.

### Probes

The startup probe gives the process time to initialize before other checks take over. The liveness probe answers whether the process should be restarted. The readiness probe answers whether it should receive traffic. These checks have separate failure effects and should reflect real app behavior.

### Resource requests and limits

Requests tell the scheduler what capacity to reserve for a container. Limits cap its resource consumption. Values in this project are initial local settings, not measured production sizing; later load tests should inform adjustments.

### Pod security controls

The pod does not receive a service-account token, runs as a non-root UID, uses the runtime's default seccomp profile, disallows privilege escalation, has a read-only root filesystem, and drops Linux capabilities. The namespace asks Kubernetes Pod Security Admission to enforce the restricted standard so policy violations are surfaced at deployment time.

### Local image loading

The image built by Docker exists in the local Docker image store. A kind node has its own image store, so `kind load docker-image` copies the image into the cluster. `IfNotPresent` tells Kubernetes to use that loaded image instead of trying to pull it from a registry.

### Observed local deployment

The `portfolio-local` cluster runs kind v0.33.0 with node image `kindest/node:v1.37.0`. The `platform-api` Deployment reached one Ready pod. Through a temporary Service port-forward on local port 18080, the readiness endpoint returned `ready`, and a task created through the Service was returned by a subsequent list request. The pod reports UID/GID 1000 (`node`). These are verification results from this local environment, not a cloud production benchmark.

## Concepts introduced in the continuous integration stage

### Continuous integration

Continuous integration (CI) runs a defined set of checks when code is pushed or a pull request is opened. This project runs the Node.js test suite, builds the container image, starts the image with the same restrictive runtime settings used locally, and checks the readiness endpoint. A passing local test alone does not prove that a clean CI runner can reproduce the result.

### Workflow permissions

The workflow grants the `GITHUB_TOKEN` read access to repository contents only. The workflow does not publish an image or modify repository contents, so write permissions are unnecessary. Restricting token permissions reduces the impact of a compromised workflow step.

### Container smoke test

A smoke test starts the built image and makes a real HTTP request to it. The workflow checks that the process uses the `node` account, the root filesystem is read-only, all Linux capabilities are dropped, and privilege escalation is disabled. It then checks the readiness endpoint. The workflow cleans up the container even when a check fails, so a failed job does not leave a process behind on the runner.

### CI evidence

The GitHub Actions run records the commit, test output, container build result, security-setting assertions, and readiness check result. The initial workflow run passed all checks. The workflow was also exercised locally: all five tests passed, the image built, and the hardened container returned `{"status":"ready"}`. These checks establish a repeatable baseline; they do not replace Kubernetes deployment checks, vulnerability scanning, or load testing planned for later milestones.
