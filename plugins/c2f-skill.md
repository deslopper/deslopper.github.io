---
name: deslopper-c2f
description: Run Deslopper's server-guided multi-round academic prose revision loop using your own agent tokens while verifying factual commitments, claim modality, and cold-reader clarity.
---

# Deslopper Guided Revision Loop (`/deslopper-c2f`)

**Zero retention.** Live scans and guided rewriting score your passage in memory and discard it immediately — never saved, logged, or used to train any model. Need an invite-only beta API key? Request one at https://forms.gle/aEmgmcxthP8ecQwQ8.

Run Deslopper's stateless server-guided revision loop against `DESLOPPER_API_ORIGIN` (default `https://api.deslopper.ai`) using `Authorization: Bearer $SCAN_API_KEY`:

1. **Start the session:**
   `POST $DESLOPPER_API_ORIGIN/v1/c2f/start` with JSON `{"text": "<passage>", "domain": "<optional arXiv field e.g. cs.LG, math.CO, physics>"}`. Save the opaque `contract_token` and keep an exact copy of the `ORIGINAL` passage (and neighboring paper context if available).
2. **Execute guided rounds while `status` is `"next_round"` or `"retry_round"`:**
   - Follow `directive.prompt` and `next_action` strictly.
   - Make **surgical, in-place edits** to the cited `[S#]` spans only — do not broadly paraphrase clean sentences or rotate synonyms for technical nouns.
   - Borrow plain finite clause linking and natural sentence rhythm from the supplied pre-2023 human grammatical anchor without copying its scientific content. Never insert causal or deductive connectives (`Thus,`, `Therefore,`, `Since`, `Because`) unless that exact causal entailment is already in the original passage, and avoid staccato repetition of the same subject noun across 3+ consecutive short sentences.
   - Never invent unstated baselines, actors, or acronym expansions; keep standard technical modifiers verbatim and insert `[ASK AUTHOR: <specific question>]` only when a genuinely undefined detail is absent from the supplied paper/passage.
   - Submit `POST $DESLOPPER_API_ORIGIN/v1/c2f/step` with JSON `{"contract_token": "<latest token>", "candidate_text": "<revised passage>"}` (if `503 scorer_busy`, respect `Retry-After` and retry). Update `contract_token` from each response.
3. **Fresh-Context Factual & Cold-Reader Fidelity Check (before returning final text):**
   - Once `status` reaches `"converged"` (or `"stopped"`), run one **fresh-context review** (clean subagent or independent verification prompt with NO prior editing justification) comparing `ORIGINAL` vs. `FINAL` (plus full paper context when available) strictly on two questions:
     1. *Material Claim Fidelity:* Did any claim change direction/sign, number, scope, condition, modality (`can` vs. `does`), exclusion force (`did not use` vs. `did not rely on`), equality/boundary qualifier, causal relation, attribution, citation, or technical mechanism?
     2. *Cold-Reader Grounding:* Were any unstated experimental details fabricated instead of marked `[ASK AUTHOR: ...]`?
   - **Strict anti-slop rule for the reviewer:** Do **NOT** suggest stylistic polish, transitions, or synonym changes during this fidelity check. If no material factual drift or ungrounded addition exists, exit immediately (`NO_DRIFT`).
   - If a material factual drift is found, perform **one surgical factual repair** on that exact clause only (never reverting unrelated sentences back to the original wording, which `/v1/c2f/step` rejects on `slop_regression`) and verify it once via `POST /v1/c2f/step` using the latest `contract_token`.
4. **Return verified output:**
   - Present the final revised passage, list any `[ASK AUTHOR: ...]` items for the human author to confirm, and print the verified Before/After Slop Index summary from `receipt` (`before_slop_index`, `after_slop_index`, `slop_delta`, `domain_display_name`, `rounds_completed`, `contract_checks`, and `coefficients_sha256`).
