---
name: SPL
camp: orchestration
spans_camps: [syntactic]
one_liner: "A model translates a natural-language workflow into SPL. The program then runs in a sandboxed runtime or transpiles to TypeScript and Python."
url: https://www.spl-lang.io/
repo: dgawlik/semantic-prompt-language
paper: null
author: Dominik Gawlik
implementation_language: TypeScript
compilation_target: Runtime, Python, TypeScript
license: Apache-2.0
maturity: early_implementation
date_appeared: "2026-10"
agent_tooling: []
key_idea: |
  SPL translates natural-language workflows into a human-readable functional
  language operating on JSON values. It combines context-free grammar
  generation with static type checking and pushes model calls, shell
  invocations, file access, web access, and MCP calls into audited effect
  operations. A TOML catalogue declares the capabilities permitted for each
  run.
---

## The thesis.

SPL aims to improve workflow reproducibility by compiling natural-language descriptions into explicit general-purpose code. It then separates deterministic computation from agentic builtins, whose inputs and outputs are represented as JSON values and checked through the language's type system.

The orchestration classification comes from the boundary between probabilistic workflow generation and deterministic execution. SPL's documentation describes a bounded translation loop that uses Context-Free Grammar token masking and type checking, with translation repeated when the generated source does not compile. The project attributes guarantees for syntax and type correctness to this compile-repair process; execution still depends on the runtime behaviour of agentic builtins.

## What it looks like.

The repository includes the following prompt:

```text
Answer what is the tenth fibonacci number.
List primes from 2 to 100.
```

SPL translates that prompt into a module containing explicit functions:

```text
module fibonacci_and_primes;

pub fn tenth_fibonacci() -> Int {
  let mut a = 0;
  let mut b = 1;
  for i in 0 .. 10 {
    let next = a + b;
    a = b;
    b = next;
  }
  return a;
}

pub fn primes_from_2_to_100() -> List[Int] {
  let mut primes = List[Int]();
  for n in 2 ..= 100 {
    let mut is_prime = true;
    for divisor in 2 .. n {
      if n % divisor == 0 {
        is_prime = false;
        break;
      }
    }
    if is_prime {
      primes = seq.concat(primes, [n]);
    }
  }
  return primes;
}
```

## Distinctive moves.

SPL uses an OpenAI-backed translator that supplies an Lark grammar and constrains token generation at the grammar level. A compile-repair loop checks the result before execution. Builtins and agentic tools, including MCP servers, are represented as typed operations rather than leaving the model to invoke arbitrary tools during a replay.

Every effect is traced and governed by a TOML catalogue. The catalogue declares permitted models, filesystem access, web domains, shell profiles, JavaScript tools, and MCP servers. SPL's runtime applies those capabilities, so a programme cannot exceed the permissions prepared for its run. SPL can transpile programs to Python or TypeScript.

## Maturity.

As of December 2026, SPL is at an early implementation stage. The public repository contains the implementation and examples, and the README documents npm installation and local run commands. It also provides VS Code syntax colouring; there are no tagged releases yet.

## Agent tooling.

None
