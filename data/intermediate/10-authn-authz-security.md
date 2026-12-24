# 10 — Authentication, Authorization & Security Basics

> **⚡ In one sentence:** Authentication proves who you are (passwords, OAuth, OIDC); authorization decides what you may do (RBAC, ABAC, ReBAC). Store passwords with slow hashes, keep tokens short-lived, and check permissions on the server for every request.
>
> **🧩 Think of it like…** Authentication is showing your passport at the airport. Authorization is your boarding pass, which says which plane and seat you're allowed on. OAuth is a valet key: it lets the valet drive your car but not open the boot.


## Authentication (AuthN) — who are you?
### Password storage
- Never store plaintext or plain hashes. Use slow, salted hashing: **Argon2id**, bcrypt, scrypt, PBKDF2.
- Add MFA (TOTP, WebAuthn/passkeys, SMS as last resort).
- Protect login with rate limits, lockouts, breached-password checks.

### Sessions vs tokens
| | Server-side sessions | Stateless tokens (JWT) |
|---|---------------------|------------------------|
| Storage | Session ID in cookie → session store (Redis) | Signed token contains claims |
| Revocation | Easy (delete session) | Hard (wait for expiry or keep a denylist) |
| Scalability | Needs shared store | No lookup required |
| Size | Small cookie | Larger header |

**JWT** = `base64(header).base64(payload).signature`
- Signed (HS256 shared secret, or RS256/ES256 public-key — prefer asymmetric so services verify without the signing key).
- Keep short-lived **access tokens** (5–15 min) + longer **refresh tokens** (rotated, stored securely, revocable).
- Validate `exp`, `iss`, `aud`, signature algorithm (reject `alg: none`).
- Don't put secrets in JWT payloads (they're only encoded, not encrypted, unless JWE).

### Cookie security
`HttpOnly` (no JS access), `Secure` (HTTPS only), `SameSite=Lax/Strict` (CSRF protection), short expiry.

## OAuth 2.0 & OpenID Connect

<p align="center"><img src="../assets/oauth-flow.svg" alt="Animated: OAuth 2.0 authorization-code flow with PKCE, from login to API call" width="100%"/></p>

<p align="center"><sub>🎬 OAuth 2.0 authorization-code flow with PKCE, from login to API call</sub></p>

- **OAuth 2.0** = delegated **authorization**: lets an app act on a user's behalf without their password.
- **OIDC** = identity layer on top of OAuth 2.0 → adds the **ID token** (JWT about the user) — used for "Sign in with Google".

**Roles**: Resource owner (user), Client (app), Authorization server, Resource server (API).

**Grant types**
| Flow | Use |
|------|-----|
| **Authorization Code + PKCE** | Web, mobile, SPA — the recommended default |
| **Client Credentials** | Machine-to-machine (service accounts) |
| **Device Code** | TVs, CLIs |
| Refresh Token | Get new access tokens |
| ~~Implicit~~, ~~Password~~ | Deprecated |

```
User ─► App ─redirect─► Auth server (login + consent)
          ◄─ code ──────┘
App ─(code + PKCE verifier)─► Auth server ─► access_token (+ refresh, id_token)
App ─(Bearer access_token)─► API
```

### SSO & federation
- SAML 2.0 (enterprise XML), OIDC (modern). Identity providers: Okta, Auth0, Azure AD/Entra, Keycloak, Cognito.

## Authorization (AuthZ) — what can you do?
| Model | Idea | Example |
|-------|------|---------|
| **ACL** | List of who can access each resource | File permissions |
| **RBAC** | Users → roles → permissions | admin, editor, viewer |
| **ABAC** | Policies on attributes of user/resource/environment | "managers can approve expenses < $5k in their department during business hours" |
| **ReBAC** | Permissions from relationships in a graph | Google Zanzibar: "user is editor of folder which is parent of doc" |
Policy engines: OPA (Rego), Cedar (AWS), OpenFGA/SpiceDB (Zanzibar-style).

**Principles**: least privilege, deny by default, check authorization on the server for every request (never trust the client), avoid IDOR (insecure direct object references — always verify resource ownership).

## Common web vulnerabilities (OWASP Top 10 highlights)
| Vulnerability | Defense |
|---------------|---------|
| Broken access control / IDOR | Server-side ownership checks |
| Injection (SQL, command) | Parameterized queries, input validation |
| XSS | Output encoding, CSP headers, sanitize HTML |
| CSRF | SameSite cookies, CSRF tokens |
| SSRF | Allowlist outbound destinations, block metadata IPs |
| Security misconfiguration | Hardened defaults, IaC scanning |
| Vulnerable dependencies | SCA scanning, patching |
| Cryptographic failures | TLS everywhere, strong algorithms, key rotation |

## Data protection
- **In transit**: TLS 1.2+/1.3; mTLS internally.
- **At rest**: disk/DB encryption (AES-256), KMS-managed keys, **envelope encryption** (data key encrypted by master key).
- **Secrets**: Vault, cloud secret managers; never in code or images.
- **PII**: minimize, tokenize, mask in logs; comply with GDPR/CCPA (right to erasure), PCI-DSS for cards (tokenize via payment provider), HIPAA for health.

## DDoS & abuse protection
CDN/edge absorption, anycast, WAF, rate limiting, CAPTCHAs, bot detection, autoscaling with caps.

## 🎤 Interview tips & pitfalls
- Mention auth at the gateway, token validation in services, and HTTPS everywhere.
- Pitfall: long-lived JWTs with no revocation path.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why use Authorization Code + PKCE instead of Implicit flow?</b></summary>

Implicit flow returns the access token in the browser URL fragment, where it can leak through history, referrers, logs or malicious scripts, and nothing proves the requester is the real app. Authorization Code + PKCE returns a short-lived one-time *code*, which is useless without the secret `code_verifier` that only the app that started the flow holds.

</details>

<details>
<summary><b>2. Session cookies vs JWTs: when would you choose each?</b></summary>

**Session cookies** suit traditional web apps that need instant logout or revocation; the cost is a session store lookup. **JWTs** suit stateless verification across many services or third-party APIs; the cost is that revoking them is hard. A common blend is short-lived JWT access tokens plus revocable refresh tokens or server sessions.

</details>

<details>
<summary><b>3. Describe RBAC vs ReBAC with an example.</b></summary>

**RBAC:** "Editors can edit documents" (permissions attach to roles). **ReBAC:** "You can edit this document because you're an editor of the folder it lives in" (permissions come from relationships in a graph, like Google Drive sharing). ReBAC handles per-object sharing that RBAC can't express without a role explosion.

</details>

---

[⬅️ API Gateway, BFF, Service Discovery & Service Mesh](09-api-gateway-service-discovery.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Observability: Logs, Metrics, Traces ➡️](11-observability.md)

<!-- enriched:v1 -->
