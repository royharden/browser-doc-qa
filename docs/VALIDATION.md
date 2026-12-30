# Policy desk validation

Run `npm run evaluate` with Node 24.22.1. The 2026-12-30 run used engine SHA-256 33c54fc46e01ba8601e0df1e9b03513bc14dbed783d1004d5130a50b82cfb3e8 and [23 frozen synthetic cases](../policy/cases.json). Each arm creates a new service, asks once cold and once warm, then removes the manager role while keeping the same session before the revoked group. Twelve answerable and eleven unanswerable labels produce 46 requests per arm. Repeats test caching and are not independent examples.

| Ranking | Supported answers | Answerable recall | Refusal precision | Refusal recall | Mean / p95 ms |
|---|---:|---:|---:|---:|---:|
| BM25 | 18/18 | 18/24 | 22/28 | 22/22 | 0.102 / 0.232 |
| BM25 + concept cosine | 24/24 | 24/24 | 22/22 | 22/22 | 0.074 / 0.183 |

In both arms, unauthorized hits cold and warm respectively were 0/9 and 0/9 for manager, 0/10 and 0/10 for new hire, 0/4 and 0/4 after revocation. The evaluator checks component and fused IDs, citations and restricted values. Support checks the expected ID, page, exact source quote, page marker and value. These mechanical checks cannot judge every inference. Targets were 80% recall and refusal metrics, complete support and zero leaks.

BM25 missed three paraphrases about vacation, reimbursement and remote equipment. A separate review found that a filing deadline had been supplied for a location question. The updated gate checks intent before dropping question words. Seven additional regression prompts are separate from the table. The small domain vocabulary and authored examples limit generalization. No outside test set was used.

Timings cover the in-process call including identity, ranking or cache and response copy. They exclude browser and transport, use nearest-rank p95 and mix warm and cold calls. No hosted requests or model fees occur. Local power and hardware costs were not measured. The separate browser workbench requires consent for optional model assets. Current embedding latency and download costs are unmeasured.

## Earlier personal document workbench results

The following historical run used the [browser measurement protocol](MEASUREMENT.md). It is independent of the employee benchmark.

## Observed authored-corpus result

An author production run calibrated only on 12 frozen calibration questions, choosing keyword coverage 0.55 and
dense cosine 0.75. Evaluation then ran one excluded warm-up and three measured passes on the unchanged 24 questions
(18 answerable, 6 negatives), serial independent arms. All 216 measured rows were OK; the export has 288 rows with
warm-up included. Identical repeated ranks do not turn 18 unique positives into 54 independent examples.

| Arm | Recall@1 | Recall@3 | Recall@5 | MRR@5 | Positive refusals /18 | Correct negative refusals /6 |
|---|---:|---:|---:|---:|---:|---:|
| Keyword | .639 | .778 | .833 | .736 | 14 | 6 |
| Dense | .611 | .944 | 1.000 | .780 | 10 | 6 |
| Hybrid | .694 | .833 | .889 | .792 | 9 | 6 |

These are small original-fictional-corpus observations, not generalized quality guarantees. Traceable excerpts
and recall do not establish complete reasoning or entailment. The heuristic gates refused many answerable questions;
hybrid did not dominate dense recall. No threshold/label was changed after viewing evaluation outcomes.

Actual observed vectors had 384 finite components and norm about 1.000000058. Queries above the real 512-token budget
(670 tokens) were refused explicitly; an over-budget passage (542 tokens) failed dense indexing while keyword stayed
available. Nothing was silently truncated. WebGPU was unavailable in the GPU-disabled baseline and was not executed.
