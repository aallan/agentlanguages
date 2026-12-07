---
name: SPL
camp: orchestration                 # syntactic | verification | orchestration — or adjacent | unclassified, see below
spans_camps: [syntactic]                    # optional secondary camp(s)
one_liner: "Transpiler of natural language to TypeScript and Python"
url: https://www.spl-lang.io/
repo: dgawlik/semantic-prompt-language                  # GitHub owner/name; null if not on GitHub
paper: null                        # arXiv URL for paper-only entries
author: Dominik Gawlik
implementation_language: TypeScript
compilation_target: Runtime, Python, TypeScript
license: Apache 2.0
maturity: early_implementation         # thought_experiment | research_paper | early_implementation | working_compiler | production_ready
date_appeared: 2026-10             # YYYY-MM
agent_tooling:
key_idea: |
  SPL uses token masking and typechecking to generate 100% syntactic and type correct code. SPL is intermediate human-readable functional language operating on JSON values mixing in builtin-s for LLM conversation, shell invocations, file r/w and MCP. All sideeffects are sandboxed and checked at compile and runtime.
---

## The Thesis

SPL aims to bring more reproducibility into agentic workflows. By compiling natural language to intermediate general purpose code, once this is done whole flow is set in stone and repeatable. The only variability stems from agentic builtins that are pushed down to AST leafs and their JSON is validated.

The orchestration classification comes from strict boundary between probablistic workflow generation and deterministic/replayable runs. Generation works by token 
masking with custom grammar, typechecker checks each generation and repeats if errors are found. This give 100% syntactic and type correct workflow code.

## What it looks like 

The syntax is closest to TypeScript with small addition Rust (mutability checking).

```text 
SPL aims to make agentic workflows reproducible by compiling natural language to LLM-friendly syntax.
```

Becomes

```
pub fn is_prime(value: Int) -> Bool {
  if value < 2 {
    return false;
  }
  let mut divisor: Int = 2;
  loop {
    if divisor * divisor > value {
      break;
    }
    if value % divisor == 0 {
      return false;
    }
    divisor = divisor + 1;
  }
  return true;
}
```

## Distictive Moves

The most imporatant part is Context Free Grammar generation with OpenAI models. The tool supplies the Lark Grammar and model constrains tokens according to the grammar. Generation works in a loop until types are satisfied. All builtins and agentic tools (including MCP) are compiled into the prompt so model hows intrisincs of the language. 

Every effect is traced and sandboxed. Catalog file (TOML) is for constraining permissions for these effects. By default only pure computations are permitted. Runtime mounts 2 folders, workspace and output with read and r/w respectively. 
Package manager checks capabilities of packages and none of the packages can have capabibilites surpassing host capabilities. 

SPL packages can be transpiled to either Python or Typescript. 

## Maturity 

As of 7-12-2026 SPL is contained in the repository only. From repository one can install the tool as npm package and install vscode code coloring.

## Agent tooling 

None


