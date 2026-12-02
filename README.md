# NoteCraft Local — API-Independent Study Studio

A completely self-contained, zero-API, offline-capable codebase environment for **NoteCraft** that runs 100% locally in the browser without any external LLM keys, backend servers, or network calls.

## How It Works (Zero-API Local Engine)

Instead of calling an external API, `src/engine/localStudyEngine.ts` uses deterministic client-side NLP and extractive synthesis:

- **Section & Hierarchy Parsing:** Detects Markdown headings, numbered chapter sections, or paragraph topic boundaries.
- **Keyword & Sentence Scoring:** Computes stop-word-filtered term frequencies, positional weights, and custom refinement keyword boosts to rank high-yield sentences.
- **Extractive Summarization:** Produces *TL;DR (3 sentences)*, *Executive Summary*, and *Detailed Overview* strictly from your source material.
- **Definition & Fact Mining:** Extracts `Term: Definition` pairs, copula definitions (`"X is Y"`), parenthetical acronyms, chemical/math equations, dates, and numerical thresholds.
- **Exam Questions & Flashcards:** Converts extracted definitions, formulas, and cause-and-effect relationships into interactive 3D flashcards and exam self-check questions.
- **Offline Topic Packs:** Includes built-in offline study packs when generating from core topic titles alone, plus a structured Active Recall scaffolder for any custom topic.

## Quick Start

```bash
cd standalone-offline
npm install
npm run dev       # Starts standalone studio at http://localhost:3001
npm test          # Runs deterministic local engine unit tests
npm run lint      # TypeScript check
npm run build     # Produces static dist/ bundle (deployable anywhere)
```
