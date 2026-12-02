---
name: spl
camp: orchestration                 # syntactic | verification | orchestration — or adjacent | unclassified, see below
spans_camps: [syntactic]                    # optional secondary camp(s)
one_liner: "Transpiler of natural language to TypeScript and Python"
url: https://www.spl-lang.io/
repo: dgawlik                  # GitHub owner/name; null if not on GitHub
paper: null                        # arXiv URL for paper-only entries
author: Dominik Gawlik
implementation_language: Typescript
compilation_target: Runtime, Python, TypeScript
license: Apache 2.0
maturity: working_compiler         # thought_experiment | research_paper | early_implementation | working_compiler | production_ready
date_appeared: 2026-10             # YYYY-MM
agent_tooling: [SKILL.md, AGENTS.md]
key_idea: |
  Two to four sentences explaining the central design move.
  Focus on what is distinctive, not what is shared with the camp.
---

# Semantic Prompt Langauge

SPL solves reproducibility of agentic worfklows by compiling natural language to LLM-friendly syntax.
Frontend compiles AST which can be run on Node.js with harness or transpiled to TypeScript or Python.
The .spl syntax is closest to Typescript with mixin of Rust.

The translation step uses constrained decoding with custom Lark grammar (OpenAI). The 
generated code is meant to be checked and edited. After revising it is compiled to AST.
