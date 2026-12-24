# 13 — Data Platforms: Warehouses, Lakes, OLAP, Batch Processing

> **⚡ In one sentence:** Apps run on OLTP databases (many small reads and writes); analytics runs on OLAP systems (big scans and aggregations) built on columnar storage, data lakes or lakehouses, and fed by batch and streaming pipelines.
>
> **🧩 Think of it like…** The shop till (OLTP) records each sale instantly. The accountant (OLAP) reads a year of receipts at once to answer "which products sell best in winter?", and needs them organised by column, not by receipt.

### 🗺️ The big picture

```mermaid
flowchart LR
  APP[("OLTP DBs")] -- "CDC (Debezium)" --> K["Kafka"]
  SAAS["SaaS sources"] -- "Fivetran / Airbyte" --> LAKE
  K --> F["Flink<br/>streaming"] --> RT[("Real-time OLAP<br/>Pinot / ClickHouse")] --> DASH["📊 Live dashboards"]
  K --> LAKE[("🏞️ Lakehouse<br/>Iceberg on S3")]
  LAKE --> SP["Spark / dbt<br/>batch"] --> WH[("Warehouse marts")] --> BI["📈 BI tools"]
  LAKE --> ML["🤖 ML training / feature store"]
```


## OLTP vs OLAP
| | OLTP | OLAP |
|---|------|------|
| Workload | Many small reads/writes by key | Few large scans & aggregations |
| Users | Applications | Analysts, dashboards, ML |
| Data | Current state | Historical |
| Storage | Row-oriented | **Column-oriented** |
| Examples | Postgres, MySQL, DynamoDB | Snowflake, BigQuery, Redshift, ClickHouse, Druid, Pinot, DuckDB |

## Column-oriented storage
- Store each column contiguously → read only needed columns; similar values compress extremely well (run-length, dictionary, delta, bit-packing).
- **Vectorized execution**: process batches of column values with SIMD.
- Sort keys / clustering + zone maps (min/max per block) to skip data.
- File formats: **Parquet**, **ORC**; in-memory: **Apache Arrow**.

## Data warehouse modeling
- **Star schema**: central **fact table** (events: sales with foreign keys and measures) + **dimension tables** (date, product, customer, store).
- **Snowflake schema**: normalized dimensions.
- **Slowly changing dimensions** (SCD Type 1 overwrite, Type 2 history rows with validity ranges).
- **Materialized views / OLAP cubes** for pre-aggregation.

## Data lake & lakehouse
- **Data lake**: raw files (Parquet/JSON) in object storage; schema-on-read; cheap, flexible; risk of "data swamp".
- **Lakehouse**: open **table formats** add ACID transactions, schema evolution, time travel, and efficient upserts on object storage: **Apache Iceberg**, **Delta Lake**, **Apache Hudi**. Query engines: Spark, Trino/Presto, Flink, Snowflake/BigQuery external tables, DuckDB.
- **Medallion architecture**: bronze (raw) → silver (cleaned, conformed) → gold (business aggregates).

## Batch processing
- **MapReduce** (Dean & Ghemawat, 2004): map → shuffle/sort by key → reduce; fault tolerant via re-execution; disk-heavy.
- **Apache Spark**: in-memory DAG of transformations on RDDs/DataFrames; lazy evaluation; Catalyst optimizer; much faster for iterative jobs.
- **Joins at scale**: sort-merge join, broadcast hash join (small table to all workers), skew handling (salting).
- **Orchestration**: Airflow, Dagster, Prefect; transformations with **dbt** (SQL models, tests, lineage).

## ETL vs ELT
- **ETL**: transform before loading (traditional).
- **ELT**: load raw into warehouse/lake, transform there with SQL (modern, enabled by cheap compute).
- Ingestion tools: Fivetran, Airbyte, Kafka Connect, Debezium (CDC).

## Real-time OLAP
- **Apache Druid, Apache Pinot, ClickHouse, StarRocks**: ingest from Kafka, sub-second aggregations over billions of rows; used for user-facing analytics (LinkedIn "Who viewed my profile" on Pinot, Uber, Cloudflare on ClickHouse).
- Pre-aggregation (rollups), star-tree indexes, bitmap indexes.

## Data governance & quality
- Data catalogs (DataHub, Amundsen, Unity Catalog), lineage, ownership.
- Data contracts between producers and consumers; schema registries.
- Quality checks (Great Expectations, dbt tests), freshness SLAs.
- Access control, PII tagging, masking, retention policies.

## Typical modern data architecture
```
OLTP DBs ─CDC─► Kafka ─► Flink (streaming transforms) ─► Real-time OLAP (Pinot/ClickHouse) ─► dashboards / product features
     │                └─► Lakehouse (Iceberg on S3) ─► Spark/dbt batch ─► Warehouse marts ─► BI (Looker, Tableau)
SaaS sources ─Fivetran─┘                                               └─► ML feature store / training
```

## 🧠 Check yourself

_Try answering out loud first, then click a question to reveal the answer._

<details>
<summary><b>1. Why are columnar formats faster for analytics?</b></summary>

Analytics queries touch a few columns across millions of rows. Columnar storage reads only those columns (far less I/O), compresses each column extremely well (similar values sit together), and lets CPUs process values in tight vectorized (SIMD) loops. Row stores must read whole rows, including columns the query ignores.

</details>

<details>
<summary><b>2. What does a table format like Iceberg add on top of Parquet files?</b></summary>

A table format adds a metadata layer that tracks exactly which Parquet files form each table version. That gives ACID commits (readers never see half-written data), schema and partition evolution, time travel to old snapshots, efficient upserts and deletes, and file-level statistics for skipping, all directly on cheap object storage.

</details>

<details>
<summary><b>3. When would you choose Pinot/Druid over a warehouse?</b></summary>

When analytics is user-facing or operational: sub-second queries at high concurrency over fresh streaming data, such as "who viewed my profile", live merchant dashboards or ad-spend monitors. Warehouses are better for complex ad-hoc SQL by analysts, where seconds of latency and minutes of freshness are fine.

</details>

---

[⬅️ Performance Engineering & Queueing Theory](12-performance-queueing-theory.md) &nbsp;·&nbsp; [🏠 Index](../README.md) &nbsp;·&nbsp; [Security at Scale ➡️](14-security-at-scale.md)

<!-- enriched:v1 -->
