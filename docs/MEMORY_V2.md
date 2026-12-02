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
3. The durable worker batches up to six sources of the same conversation and sends them to the configured memory model.
4. Model output is accepted only when it is complete JSON and every evidence quote occurs literally in the source message.
5. A changed or removed message supersedes its prior source version and hides dependent assertions.
6. Assertions sharing a mutable `stateKey` supersede earlier active values instead of silently coexisting.

The worker uses five-minute leases, exponential retry delays, and a five-attempt ceiling. A crash or app restart does not lose pending work.

## Retrieval and prompt safety

Retrieval never crosses conversation boundaries. Candidates are ranked by lexical overlap, exact entities, salience, state, recency, and explicit pinning. The memory block is bounded to at most 20% of the configured input budget and ten items. Model-role evidence is ranked below user-role evidence: a poisoned model turn (for example via untrusted web content) must not replay at full priority on every later turn.

Only literal evidence is sent back to the chat model. Dynamic memory is inserted as escaped, untrusted historical data in the user-content layer; it is never appended to the system instruction, on the Gemini path and on the OpenCode Go path alike. The current turn always wins conflicts.

The legacy rolling capsule remains as a long-context fallback, but it is likewise injected as untrusted historical data rather than elevated to system authority.

## Extraction model

The memory worker is Gemini-specific (fixed endpoint plus `responseJsonSchema`). `isExtractionCapableModel` gates every run: only Gemini 2.5/3 families qualify. The resolved memory model falls back to `gemini-2.5-flash` when the configured or inherited model is not extraction-capable, so an OpenCode Go chat model can never send jobs to a terminal, silent block. Batches are scoped to one conversation: sources from different chats are never mixed in a single extraction request.

## Blocked sources

A job that fails terminally (5 attempts or a non-retryable error) purges its provisional regex-origin assertions and postings, and marks the source `blocked`. Provisional data never survives as de facto memory. A blocked source is reactivated the next time its message hash is staged again. Local profile facts carry `stateKey: profile:name` and supersede earlier active values even before model extraction.

## Privacy and recovery

- Sources and assertions are local IndexedDB records.
- The API key remains in local settings and is never included in an export.
- Full exports use schema 3 and include Memory V2 records.
- Import is conflict-preserving: an incoming chat with an occupied ID is saved under a new ID instead of replacing the local chat.
- Import is untrusted input: `sanitizeImportedMemoryBundle` recomputes every source content hash, revalidates every assertion as a literal quote of the live message, strips `pinned`, clamps numeric weights, rebuilds posting keys, drops jobs of dropped sources, and never imports memory snapshots (restoring one would bypass validation). Records that fail validation are discarded, not kept.
- Rebuilding an index first creates a snapshot. "Deshacer" restores the prior derived index.

## Verification

Run:

```bash
npm test
npm run build
cd src-tauri && cargo test --locked
```

`scripts/test-memory-v2.mjs` covers additive migration, evidence validation, edit invalidation, mutable-state supersession, retrieval budget behavior, prompt-boundary escaping, durable jobs, partial batch commits, and snapshot rollback.
