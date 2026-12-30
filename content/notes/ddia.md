---
title: Reading Designing Data-Intensive Applications
publish: false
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

## Update 2026-12-28 — a correction: there were two queues

The paragraph above describes one SQS queue between the uploads and the model calls. That's not right. The tagging path had two queues on the normal route: one holding work before the Bedrock call, and one holding results after it, before anything was written to Aurora. Each had its own dead-letter queue for messages that kept failing.

Because of the second queue, a failed database write could be retried from the results queue without running the model again. The corrected diagram is in the [[commonwealth|case study]] and the [[two-queues|Lab]].
