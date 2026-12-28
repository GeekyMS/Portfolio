---
title: Reading Designing Data-Intensive Applications
publish: true
stage: seedling
project: commonwealth
reading:
  title: Designing Data-Intensive Applications
  author: Martin Kleppmann
summary: When does adding a queue improve reliability, and when does it only move the complexity somewhere else?
---

> [!question] What I'm reading it for
> When does adding a queue improve reliability, and when does it merely relocate complexity?

In the [[commonwealth|Commonwealth]] ingestion pipeline, an SQS queue sat between the uploads and the model calls. That is why a failed Bedrock call never blocked the next upload. It is also why the design had to answer questions about retries and a dead-letter queue that a direct call would never have raised.
