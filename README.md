# Browser Doc Q&A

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
