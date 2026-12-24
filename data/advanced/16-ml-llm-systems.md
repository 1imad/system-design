# 16 — ML & LLM Systems Design

> **⚡ In one sentence:** ML systems need data pipelines, feature stores, training infrastructure, model serving and monitoring. LLM applications add retrieval (RAG), agents with tools, and GPU-efficient inference (KV cache, continuous batching).
>
> **🧩 Think of it like…** RAG is an open-book exam: instead of hoping the student memorised everything, you hand them the three most relevant textbook pages first and ask them to answer, citing the pages.


## Classic ML system lifecycle
```
Data collection → labeling → feature engineering → training → evaluation → deployment → monitoring → retraining
```

### Feature store
- Shared definitions of features for training (offline store: warehouse/lake) and serving (online store: Redis/DynamoDB/Cassandra, ms latency).
- Solves **training-serving skew** (features computed differently offline vs online) and **point-in-time correctness** (no label leakage in training joins).
- Tools: Feast, Tecton, Databricks/SageMaker feature stores, in-house (Uber Michelangelo, Airbnb Zipline).

### Training infrastructure
- Distributed training: data parallelism (all-reduce), model/tensor parallelism, pipeline parallelism, FSDP/ZeRO sharding.
- Experiment tracking & model registry (MLflow, Weights & Biases).
- Reproducibility: versioned data, code, configs, seeds.

### Model serving
| Mode | Use |
|------|-----|
| Batch (offline) predictions | Precompute recommendations nightly; store in KV |
| Online (realtime) inference | Fraud scoring, ranking at request time |
| Streaming | Score events as they arrive |
| On-device / edge | Low latency, privacy |
- Servers: Triton, TorchServe, TF Serving, KServe, Ray Serve, BentoML.
- Optimizations: batching (dynamic batching), quantization, distillation, caching predictions, GPU sharing.

### Recommendation system architecture (two/multi-stage)
```
Candidate generation (10^9 → 10^3): ANN over embeddings (two-tower), collaborative filtering, heuristics
   → Ranking (10^3 → 10^2): heavy model with rich features (GBDT / deep nets)
   → Re-ranking (business rules, diversity, freshness, fairness) → top-N served
Feedback (impressions, clicks, watch time) → logs → training data
```

### Monitoring
Data drift, concept drift, prediction distribution, feature freshness, latency, business KPIs; shadow deployments and A/B tests (with guardrail metrics) before full rollout.

## LLM application systems

### Retrieval-Augmented Generation (RAG)

<p align="center"><img src="../assets/rag-pipeline.svg" alt="Animated: a question is embedded, similar chunks retrieved, combined into a prompt, answered by the LLM" width="100%"/></p>

<p align="center"><sub>🎬 a question is embedded, similar chunks retrieved, combined into a prompt, answered by the LLM</sub></p>

```
Ingestion: docs → parse → chunk (by structure, ~200–1,000 tokens, overlap) → embed → vector DB (+ metadata, + keyword index)
Query:     question → (rewrite/expand) → hybrid retrieval (vector + BM25) → rerank (cross-encoder) → top-k chunks
           → prompt assembly (system instructions + context + question) → LLM → answer with citations
```
- Vector DBs / indexes: pgvector, Pinecone, Weaviate, Milvus, Qdrant, Elasticsearch/OpenSearch kNN, FAISS. ANN algorithms: **HNSW** (graph), **IVF**, **PQ** (compression), DiskANN.
- Quality levers: chunking strategy, embedding model, hybrid search, reranking, metadata filters (permissions!), query rewriting, contextual chunk headers.
- **Access control**: filter retrieval by the user's permissions — never retrieve documents the user couldn't open.
- Evaluation: retrieval recall/precision, answer faithfulness/groundedness, LLM-as-judge with human-validated rubrics, golden datasets, regression tests.

### Agents & tool use
- LLM decides which tools/APIs to call in a loop (plan → act → observe).
- Design concerns: tool schemas, sandboxing, permission prompts for side effects, step/time/cost budgets, idempotent tools, state persistence for long tasks, observability of every step (traces), human-in-the-loop for high-stakes actions.
- **Prompt injection**: treat retrieved content and tool outputs as untrusted data; separate instructions from data; least-privilege tool access; output filtering.

### LLM inference serving
- Autoregressive decoding: **prefill** (process prompt, compute-bound) then **decode** (one token at a time, memory-bandwidth bound).
- **KV cache** stores attention keys/values per token → memory is the bottleneck; **PagedAttention** (vLLM) manages it like virtual memory pages.
- **Continuous (in-flight) batching**: add/remove sequences from the batch at each step → much higher GPU utilization.
- **Prefix/prompt caching**: reuse KV cache for shared prefixes (system prompts, documents) → lower latency & cost.
- **Speculative decoding**: small draft model proposes tokens, large model verifies in parallel.
- Quantization (INT8/FP8/INT4), tensor/pipeline parallelism across GPUs, disaggregated prefill/decode clusters.
- Metrics: time-to-first-token (TTFT), inter-token latency / tokens per second, throughput (tokens/s/GPU), cost per 1M tokens, GPU utilization.
- Engines: vLLM, TensorRT-LLM, SGLang, TGI.

### LLM gateway / platform layer
```
Apps → LLM Gateway: auth, per-team quotas & rate limits (tokens/min), routing across models/providers,
                    fallbacks & retries, prompt caching, semantic caching, PII redaction, logging & cost attribution,
                    safety filters, streaming (SSE)
     → Model providers / self-hosted inference clusters
```
- Model routing: cheap model for simple requests, frontier model for hard ones.
- Streaming tokens to clients via SSE; handle client disconnects (cancel generation to save cost).
- Long-running/agentic jobs: async job API + webhooks/polling; durable workflow engines.

### Cost & latency levers
Smaller/distilled models, prompt compression, caching (prefix + exact + semantic), batching offline workloads (batch APIs at lower price), limiting max output tokens, retrieval instead of giant contexts.

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. What is training-serving skew and how does a feature store prevent it?</b></summary>

The model is trained on features computed one way (a nightly SQL job) but served with features computed differently (new application code at request time), so predictions in production silently degrade. A feature store defines each feature once, materializes it both offline (training) and online (serving), and does point-in-time-correct joins, so both sides see identical values.

</details>

<details>
<summary><b>2. Why does continuous batching improve LLM serving throughput?</b></summary>

Requests generate different numbers of tokens. With static batching, the GPU waits for the longest sequence while finished slots sit idle. Continuous batching admits new requests and retires finished ones at **every decoding step**, so the batch stays full and GPU utilization (tokens per second) rises dramatically, while time-to-first-token for new requests drops.

</details>

<details>
<summary><b>3. How do you enforce document permissions in a RAG system?</b></summary>

Store access-control metadata (ACL groups, tenant, owner) with every chunk in the vector index, and apply it as a **mandatory filter at retrieval time**, using the requesting user's identity, before anything reaches the prompt. Never rely on the LLM to hide content. Re-sync ACLs when permissions change, and audit what was retrieved.

</details>

---

[⬅️ SRE, Reliability Targets & Deployment](15-sre-deployment.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Must-Read Papers, Books & References ➡️](17-papers-and-references.md)

<!-- enriched:v1 -->
