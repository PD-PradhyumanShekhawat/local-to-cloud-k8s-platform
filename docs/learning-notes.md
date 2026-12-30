# Learning Notes: Local-to-Cloud Kubernetes Platform

This document is the revision guide for the project. It will grow as each milestone introduces new concepts. Each entry should explain what the concept is, why this project uses it, how it is implemented, and what evidence shows it works.

## Project goal

Build a small service and a repeatable platform path around it: local process, container, local Kubernetes, automated delivery, observability, security checks, then a cost-reviewed AWS EKS design. The API is a workload to exercise the platform, not the project's main product.

## Concepts introduced in milestone 0

### HTTP service and API contract

The Node.js service uses the built-in HTTP server and exposes a small set of routes. The method and path define the operation; the status code and JSON body tell a client what happened. A stable API contract lets us test the service independently from Docker and Kubernetes.

### Liveness and readiness

Liveness answers whether a process is alive enough to keep running. Readiness answers whether it should receive traffic. Kubernetes uses these signals for different actions: a failed liveness probe can trigger a restart, while a failed readiness probe removes a pod from service endpoints. This baseline has no external dependency, so readiness initially reports ready; when dependencies are added, readiness must check them deliberately.

### Graceful shutdown

When a container or pod is stopped, the process should stop accepting new work and finish in-flight requests within a bounded period. The server listens for termination signals and uses a ten-second shutdown timeout.

### Structured logs

Structured logs store named fields rather than relying only on free-form text. Request logs include method, path, response status, and elapsed time, which makes later aggregation and incident investigation easier.

### Container image

A container image packages the application and runtime filesystem needed to run it. This image starts from the small Alpine Node image, copies only the service and package metadata, and runs as the built-in unprivileged `node` account. A later hardening milestone will compare this baseline with a smaller multi-stage or distroless image.

### Least privilege in the container

The final image runs as a non-root user. Compose also drops Linux capabilities, enables a read-only root filesystem, and prevents gaining extra privileges. These controls reduce what an exploited process can do. We will verify which controls are compatible with the application when the container can run.

### Stateless demo workload

Tasks are held in process memory for this first milestone. A restart loses them. This is intentional: it keeps focus on the platform baseline. It also gives us a concrete learning point later about replica behavior, persistent state, and when to use a managed database.

## Evidence to collect later

- Build and test outcomes, including test count.
- Container image size and vulnerability-scan results.
- Kubernetes rollout time, readiness behavior, and restart behavior.
- Load-test request count, throughput, latency percentiles, and error rate with the test conditions recorded.
- Alert detection and recovery times during controlled failure drills.
- Cost estimate and resource assumptions for the AWS design.

Never turn a target into a result. Record the tool, environment, test conditions, and date with every measured number.
