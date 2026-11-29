---
name: spl
camp: orchestration                 # syntactic | verification | orchestration — or adjacent | unclassified, see below
spans_camps: [syntactic]                    # optional secondary camp(s)
one_liner: "Agentic VM for d"
url: https://www.spl-lang.io/
repo: dgawlik                  # GitHub owner/name; null if not on GitHub
paper: null                        # arXiv URL for paper-only entries
author: Dominik Gawlik
implementation_language: Rust, Typescript
compilation_target: Runtime
license: Apache 2.0
maturity: working_compiler         # thought_experiment | research_paper | early_implementation | working_compiler | production_ready
date_appeared: 2026-10             # YYYY-MM
agent_tooling: [SKILL.md, AGENTS.md]
key_idea: |
  Two to four sentences explaining the central design move.
  Focus on what is distinctive, not what is shared with the camp.
---

# Semantic Prompt Langauge

SPL solves reproducibility of agentic worfklows by compiling natural language prose to bytecode. 
The .spl syntax is closest to Typescript with mixin of Rust. Because llms suck at generating assembly
some syntax should have been invented. 

The translation step uses constrained decoding with custom Lark grammar (unfortunately only avaiable in OpenAI). The 
generated code is meant to be checked and edited. After revising it is compiled to bytecode.

## VM as harness

Virtual machine is written in Rust. It is simple computing environment with addition of effects. Effects are when
vm has to reach outside and cause sideeffects on host. Every effect is denied by default and only opened by special
configuration file called catalog. In the catalog you can mount folders, permit url adresses and mcp calls.

## Transactionality

The worfklows are replayable. When run vm records performed effects. Only on succeessful return the effects are dropped to a 
given file. With trace file it is possible to rerun worfklow "offline"
