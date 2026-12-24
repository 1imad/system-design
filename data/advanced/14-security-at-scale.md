# 14 — Security at Scale

> **⚡ In one sentence:** At scale you can't trust the network perimeter. Every request is authenticated and encrypted (zero trust, mTLS), secrets and keys are centrally managed and rotated, tenants are isolated, and the software supply chain is signed and verified.
>
> **🧩 Think of it like…** Instead of a castle with one strong wall (and anyone inside trusted), it's a modern office where every door needs your badge, every badge expires daily, and every delivery is checked against a signed manifest.

### 🗺️ The big picture

```mermaid
flowchart LR
  DEV["👩‍💻 User + device"] -- "SSO + MFA + device posture" --> IAP["🛂 Identity-aware proxy"]
  IAP --> SVC1["Service A"]
  SVC1 -- "mTLS · SPIFFE ID" --> SVC2["Service B"]
  SVC2 -- "short-lived DB creds" --> DB[("🔐 Encrypted DB")]
  KMS["🗝️ KMS / HSM"] -. "envelope keys" .-> DB
  VAULT["Vault"] -. "dynamic secrets" .-> SVC2
  CI["CI/CD"] -- "signed image (cosign)" --> REG["Registry"] -- "admission check" --> K8S["Kubernetes"]
```


## Zero trust architecture
"Never trust, always verify." Network location grants no trust; every request is authenticated, authorized, and encrypted.
- **BeyondCorp** (Google): access based on user + device identity and posture, not VPN.
- Service-to-service: **mTLS** with workload identities (SPIFFE/SPIRE IDs like `spiffe://prod/payments`), short-lived certificates auto-rotated (service mesh, cert-manager).
- Fine-grained authorization policies between services (Istio AuthorizationPolicy, OPA).

## Identity & access management
- Centralized IdP, SSO, MFA everywhere, hardware keys for privileged access.
- **Least privilege** IAM roles; just-in-time elevated access with approval and auditing; break-glass procedures.
- Workload identity federation instead of long-lived cloud keys.

## Secrets management
- Vault, AWS Secrets Manager, GCP Secret Manager; dynamic short-lived DB credentials.
- Never in source code, images, or env dumps; secret scanning in CI (gitleaks, trufflehog).
- Rotation automated.

## Encryption & key management
- **KMS/HSM**-backed master keys; **envelope encryption** (DEK encrypts data, KEK in KMS encrypts DEK).
- Per-tenant keys enabling **crypto-shredding** and customer-managed keys (BYOK).
- Application-level / field-level encryption for highly sensitive data (SSNs, card numbers); tokenization vaults.
- TLS 1.3, HSTS, certificate automation (ACME/Let's Encrypt), certificate transparency monitoring.

## Multi-tenancy isolation
| Model | Isolation | Cost |
|-------|-----------|------|
| Silo (dedicated stack per tenant) | Strongest | Highest |
| Bridge (shared compute, separate DB/schema) | Medium | Medium |
| Pool (shared everything, tenant_id column) | Weakest (must enforce in code / row-level security) | Lowest |
- Enforce tenant context at every layer: Postgres **row-level security**, tenant-scoped tokens, per-tenant encryption keys, per-tenant rate limits/quotas (noisy neighbor protection), cell-based architecture.

## Supply chain security
- SBOMs, dependency scanning (Dependabot, Snyk), pinned and verified dependencies.
- Signed artifacts and provenance (**Sigstore/cosign**, **SLSA** levels), reproducible builds.
- Admission control in Kubernetes to allow only signed images (Kyverno, Gatekeeper).
- Protect CI/CD (it has production credentials): least privilege, OIDC to cloud, isolated runners.

## Infrastructure & runtime security
- Network segmentation, private subnets, egress controls.
- Container hardening: non-root, read-only filesystems, minimal base images (distroless), seccomp/AppArmor.
- Runtime detection (Falco), EDR, cloud security posture management (CSPM).
- Infrastructure as code with policy-as-code checks.

## Application security
- Secure SDLC: threat modeling (STRIDE), security reviews, SAST/DAST, fuzzing, pentests, bug bounties.
- Input validation, output encoding, parameterized queries, SSRF protections, CSP.
- Abuse prevention: bot detection, account takeover protections, fraud scoring.

## Detection & response
- Centralized security logging (SIEM), immutable audit logs, alerting on anomalies.
- Incident response playbooks, forensics readiness, tabletop exercises.

## Privacy & compliance
- Data minimization, purpose limitation, retention schedules, deletion pipelines.
- Data classification & residency.
- Frameworks: SOC 2, ISO 27001, PCI-DSS, HIPAA, GDPR, FedRAMP.
- Privacy-enhancing tech: differential privacy for analytics, k-anonymity, secure enclaves, homomorphic encryption (niche).

## DDoS defense in depth
Anycast edge absorption → L3/L4 scrubbing → WAF & rate limits at L7 → autoscaling with caps → graceful degradation. Notable: record HTTP/2 Rapid Reset attacks (2023) mitigated at edge providers.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. What is envelope encryption and why is it used?</b></summary>

Data is encrypted with a fast, unique **data key**, and that data key is itself encrypted by a **master key** that never leaves the KMS or HSM. You store the encrypted data key alongside the data. Huge data never travels to the KMS, master keys stay protected, rotation re-encrypts only small data keys, and per-tenant keys allow crypto-shredding.

</details>

<details>
<summary><b>2. Compare silo, bridge, and pool multi-tenancy.</b></summary>

**Silo:** each tenant gets a dedicated stack. Strongest isolation, highest cost (good for regulated or enterprise customers). **Bridge:** shared compute but separate databases or schemas per tenant. **Pool:** everything shared, with a `tenant_id` on every row. Cheapest and densest, but isolation depends entirely on code and row-level security being correct.

</details>

<details>
<summary><b>3. How do signed artifacts and admission control protect the supply chain?</b></summary>

CI signs each built image and records provenance (who built it, from which commit). A Kubernetes admission controller verifies the signature and provenance before allowing a pod to run. An attacker who pushes a tampered image to the registry, or a developer bypassing CI, can't get it deployed, because it isn't signed by the trusted pipeline.

</details>

---

[⬅️ Data Platforms: Warehouses, Lakes, OLAP, Batch Processing](13-data-platforms-olap.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [SRE, Reliability Targets & Deployment ➡️](15-sre-deployment.md)

<!-- enriched:v1 -->
