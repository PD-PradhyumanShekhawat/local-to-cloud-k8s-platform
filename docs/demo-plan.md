# Final Project Video: Demo Plan

The final video should show the system working and explain the engineering choices with evidence. Update this outline as milestones finish; do not claim cloud deployment or performance results until they have been verified.

## Planned walkthrough

1. State the problem: a repeatable, secure path for running a service from local development to Kubernetes and, later, EKS.
2. Show the repository layout and explain what is application code versus platform configuration.
3. Demonstrate the API and its health endpoints.
4. Show the container build, non-root runtime, and security restrictions.
5. Demonstrate local Kubernetes deployment, probes, rollout, and failure recovery.
6. Show GitHub Actions running the unit tests and hardened-container smoke check.
7. Show observability dashboards and controlled failure drills.
8. Present measured results with environment and test conditions.
9. Explain cost assumptions and the boundary between local validation and any AWS deployment.

## Evidence capture checklist

- Clean local setup and exact commands.
- Successful automated checks and deployment status.
- A controlled failure and the observed detection/recovery path.
- Dashboard or logs tied to a documented test.
- Final architecture diagram and cost estimate.
- Git history showing milestone progression.
