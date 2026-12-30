# Policy desk • Browser Doc Q&A

Employees need to check handbook rules without seeing another person’s private instructions. Policy desk answers from the pages the current employee may read and shows the exact supporting clause. A manager can check a spending limit while a new hire asking the same question gets no restricted details.

## Try the synthetic handbook

Use Node 24. From the project folder run `npm run policy` (no dependency install needed for this mode). Pass an available loopback port with `npm run policy -- 21700`. Only the launcher operator should see both temporary session links. Open each in a separate browser window. Anyone holding a link can act as that demo user until shutdown. Reopen the original link after refresh.

1. Both sessions ask about the travel approval limit. Compare the manager’s page 7 with the new hire’s refusal.
2. Ask again as manager to see **Cache hit**. Click **Revoke manager role**. The same question runs immediately. Ask again to see the cached refusal.
3. Try “How much vacation time?” to see a page 5 answer from a paraphrase. Ask about pet insurance to see a refusal.

![Manager answer with page 7 evidence](docs/policy-demo.png)

## How it works

The Node service serves only three web assets. It resolves a random bearer grant to an employee and looks up the current role on every request. It filters by employee and role **before** building BM25 statistics, computing cosine similarity or looking up a cached answer. A 128-entry memory cache keys by user, role, allowed page IDs and exact question. Revocation clears the cache. Old answers already read or copied cannot be recalled.

Keyword and domain-concept rankings combine by reciprocal rank fusion (k=60). The top clause must cover at least two recognized concepts and pass the vocabulary and intent checks. A small grammar writes the sentence from that clause’s slots and includes its page. The source quote is shown separately. This uses a hand-built synonym vocabulary and deterministic wording. It does not call an LLM. Unsupported wording may be refused, and ambiguous wording can still select a wrong clause. See [measured results and failures](docs/VALIDATION.md).

## Operate and extend

- Keep this synthetic demo on loopback. The terminal links replace an identity provider for demonstration. For real use require authenticated, expiring sessions, an authoritative policy store, coordinated invalidation across instances and audited access. Never put real policies in the source tree or serve it with a static file server.
- Add clauses, concept groups, scope and wording together in [the engine](policy/engine.mjs). Extend [labelled requests](policy/cases.json) and denial tests. Each row contains actor, question, expected page ID or null, then an optional required phrase. Run manager, hire and finally revoked (same manager token after role loss).
- Stop with Ctrl+C to drop all grants, cache and role changes. Restart for fresh links. For rollback stop the service, restore a known-good reviewed revision and reinstall from its lockfile. Keep the service off if access tests fail.
- Run `npm run evaluate` for the offline comparison. For the full checks install with `npm ci --ignore-scripts`, then run `npm test`, `npm run build` and, with Chrome installed and the demo stopped, `node policy/browser.mjs 21700`.
- This mode reuses this project’s scoring code and adds original fictional clauses. It is separate from the single-user document workbench below. The workbench’s optional embedding download requires consent.

## Personal document workbench

Browser Doc Q&A is a local document question-and-answer workbench for comparing keyword, embedding, and hybrid retrieval. Import a text file or PDF, ask a question, and follow a citation to the matching passage. The Measurements panel runs a fixed evaluation on fictional, labeled documents and exports the results as JSON.

For example, load the included Harbor Line Ferry tutorial and ask a question about the text. The app returns short excerpts with page citations; select a citation to highlight the source. Keyword search works without downloading a model. Embedding and hybrid search require an optional model download after consent.

## Run locally

Use Node.js 22.13 or newer (the project has also been run with Node 24.18). Install the locked dependencies and start the development server:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To run the automated tests and create a production build:

```sh
npm test
npm run build
```

## Data and limits

Document processing is designed to run in the browser without an application backend, accounts, analytics, or document uploads. Documents are kept in memory by default; saving to browser storage is opt-in. The embedding model and runtime are downloaded when enabled, so a first visit is not necessarily offline and zero network traffic is not claimed.

The included tutorial and evaluation corpus are fictional and small; their measurements are useful for inspecting this implementation, not as a broad benchmark. PDF extraction does not perform OCR. The browser tests have exercised keyword citations and an opt-in storage reload; they do not establish persistence across every browser or device. Full measurement qualification, hosted deployment, and WebGPU certification remain open.

## Provenance

Roy Harden's project includes the application, synthetic tutorial, and evaluation fixtures. It uses React, Vite, PDF.js and Transformers.js, among other dependencies. The optional embedding model is Xenova's conversion of BAAI's BGE small English model. See [NOTICE](NOTICE) for dependency, model, and attribution details. This repository does not itself grant a public license to the project-authored code.
