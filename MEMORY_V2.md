# Memory V2

Memory V2 is a local, additive memory index for Reverie Studio. Conversations remain the source of truth. The index can be paused, rebuilt, rolled back, exported, or discarded without rewriting chat messages.

## Data model

- `memorySources`: content hashes and provenance for message versions. Full message text is not duplicated here.
- `memoryAssertions`: compact facts with a literal evidence quote and source coordinates.
- `memoryPostings`: local lexical index scoped to one conversation.
- `memoryJobs`: durable extraction queue with leases, bounded retries, and exponential backoff.
- `memorySnapshots`: reversible snapshots made before an index rebuild.
- `memoryMeta`: extraction health metadata.

IndexedDB upgrades from schema 2 to 3 only create these stores. They do not iterate over or rewrite `conversations`, `attachments`, or `revisions`.

## Pipeline

1. A completed turn is hashed and staged locally.
2. Conservative local rules create provisional assertions for explicit preferences, constraints, goals, decisions, and profile facts.
3. The durable worker batches up to six sources and sends them to the configured memory model.
4. Model output is accepted only when it is complete JSON and every evidence quote occurs literally in the source message.
5. A changed or removed message supersedes its prior source version and hides dependent assertions.
6. Assertions sharing a mutable `stateKey` supersede earlier active values instead of silently coexisting.

The worker uses five-minute leases, exponential retry delays, and a five-attempt ceiling. A crash or app restart does not lose pending work.

## Retrieval and prompt safety

Retrieval never crosses conversation boundaries. Candidates are ranked by lexical overlap, exact entities, salience, state, recency, and explicit pinning. The memory block is bounded to at most 20% of the configured input budget and ten items.

Only literal evidence is sent back to the chat model. Dynamic memory is inserted as escaped, untrusted historical data in the user-content layer; it is never appended to the system instruction. The current turn always wins conflicts.

The legacy rolling capsule remains as a long-context fallback, but it is likewise injected as untrusted historical data rather than elevated to system authority.

## Privacy and recovery

- Sources and assertions are local IndexedDB records.
- The API key remains in local settings and is never included in an export.
- Full exports use schema 3 and include Memory V2 records.
- Import is conflict-preserving: an incoming chat with an occupied ID is saved under a new ID instead of replacing the local chat.
- Rebuilding an index first creates a snapshot. “Deshacer” restores the prior derived index.

## Verification

Run:

```bash
npm test
npm run build
cd src-tauri && cargo test --locked
```

`scripts/test-memory-v2.mjs` covers additive migration, evidence validation, edit invalidation, mutable-state supersession, retrieval budget behavior, prompt-boundary escaping, durable jobs, partial batch commits, and snapshot rollback.
