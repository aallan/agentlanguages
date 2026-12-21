---
name: qq
camp: syntactic
spans_camps: [verification]
one_liner: "An experimental, self-hosted systems language that combines compact syntax with compiler queries and machine-applicable repairs for coding agents."
url: https://qq-lang.com
repo: qq-core/qq
paper: null
author: Aleksis
implementation_language: "qq, with a Rust bootstrap compiler"
compilation_target: "Native executables for macOS (ARM64), Linux (ARM64, x86-64 and RISC-V) and Windows (x86-64), bare metal, WebAssembly, C11 and a reference interpreter"
license: Apache-2.0
maturity: working_compiler
date_appeared: "2026-12"
agent_tooling:
  - "Agent skill (skills/qq/SKILL.md), an ai.txt primer and llms.txt"
  - "JSON diagnostics with machine-applicable source edits (qq c --fix)"
  - "Symbol context with a UTF-8 byte budget (qq x)"
  - "Safety reports and contract verification (qq safety, qq verify)"
  - "Differential testing across execution backends (qq d)"
  - "Language server (qq lsp) and a VS Code extension with read-only code views"
benchmark:
  label: Application benchmarks
  url: https://qq-lang.com/benchmarks/
key_idea: |
  qq aims to make the code an agent reaches for on its first attempt idiomatic in the language. Recurring workarounds inform changes to the syntax, compiler and standard library. Fast compilation and targeted compiler queries aim to keep the cost of each subsequent attempt low.
crossrefs:
  - slug: ilo
    name: ilo
    camp: syntactic
    relation: "Both languages treat token cost as a design constraint. ilo gives builtins short, fixed aliases. qq also puts a budget on the source context the compiler returns to an agent."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Vera requires contracts on every function. qq makes contracts optional and checks ownership and borrowing even in functions without contracts."
history:
  - when: "Dec 2026"
    what: "Published on GitHub on 19 December under the WTFPL. Versions 0.7.0 to 0.7.5 followed within a day. Version 0.7.5 added a browser WebAssembly target and an immediate-mode UI module, std/ui. Version 0.8.8 changed the licence to Apache-2.0."
---

## The thesis.

A short program can still be expensive for an agent to write. Consider changing the return type of a parser. The edit might fit on one line. Finding the callers, checking which of them retain views into the input and repairing the resulting type errors can take several more exchanges with the compiler.

[qq](https://qq-lang.com/) treats that whole sequence as a language design problem. The project aims to reduce the time and tokens spent getting from an edit to a checked, tested program.

One design question is whether an agent familiar with other languages can predict how to write an unfamiliar piece of qq. Agents working on the compiler and standard library report recurring irritations, such as having to introduce a temporary variable to satisfy the borrow checker. The project logs them in a [friction dataset](https://github.com/qq-core/qq/blob/main/bench/agent_cost/friction.md). Those reports feed back into language design. If agents keep trying the same shorter spelling, the project investigates whether the compiler can accept it safely.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre>square(x <span class="ty">uint</span>) <span class="ty">uint</span>: x*x
<!-- -->
<span class="kw">test</span> <span class="str">"square"</span>:
 assert(square(<span class="num">7</span>)==<span class="num">49</span>)
<!-- -->
main() <span class="kw">uses</span> io:
 print_u(square(<span class="num">7</span>))</pre>
  </div>
  <p class="caption">The final expression supplies the return value. The test sits alongside the function, and the entry point declares its I/O effect.</p>
</div>

Paste the program into the [playground](https://qq-lang.com/play/?example=hello) and press Run. It prints `49`. Remove `uses io` and the compiler points to `main` with error `E105`.

## Distinctive moves.

Consider `v.push(v[0])`, an example from the [compiler's tests](https://github.com/qq-core/qq/blob/main/bench/cases/aliasing.py). An agent might naturally write this to append a copy of the first element of a non-empty vector of integers. A borrow checker that treats the receiver as exclusively borrowed throughout argument evaluation can force the agent to save the element in a separate variable. qq's two-phase borrowing lets the argument read the element before the call takes exclusive access.

Save the original program as `square.qq` and run `qq x square -b 512 square.qq`. The compiler returns the definition of `square` and both calls, one in the test and one in `main`. The budget is 512 UTF-8 bytes. The token count depends on the model’s tokeniser.

The [language reference](https://github.com/qq-core/qq/blob/main/SPEC.md) describes ownership, borrowing and effects, with optional preconditions (`req`), postconditions (`ens`) and loop invariants (`inv`). A function without contracts is still checked for uses of a moved value. `qq verify` tries to prove that no bounds check, division by zero, `ens`, `assert` or `inv` can trap, using abstract interpretation and, optionally, an external SMT solver. Its report counts each obligation as proved, disproved, unknown or assumed. A successful run can include assumed or unresolved obligations.

With qq 0.8.9, `qq t square.qq` passes for the input 7. Running `qq verify --json square.qq` also exits successfully, but reports the assertion as `unknown`. An agent that checks only the exit code misses that distinction.

## Maturity.

The compiler is written in qq, with a separate bootstrap compiler in Rust. Maintaining agreement between the two implementations and their execution backends gives the project a reason to ship differential testing as a compiler command.

The project times compilation by having the compiler rebuild itself. Its [application benchmarks](https://qq-lang.com/benchmarks/) measure a different cost. They run four programs in qq, Rust, Go and Python on the same inputs, check the outputs and time each process from startup to exit. The published source token counts exclude prompts, tool output and retries.

The author describes the longer-term ambition as an “everything language”. An agent could write a command-line tool, a network service and a graphical client with the same types, libraries and ownership rules. Version 0.7.5 added a browser WebAssembly target and an immediate-mode UI module, `std/ui`, for the graphical side.

For CI, the project recommends pinning the compiler and `std/` to the same revision. Its [stability policy](https://github.com/qq-core/qq/blob/main/STABILITY.md) classifies the JSON diagnostics and fix previews as stable. Execution on Windows x86-64 remains experimental.

## Agent tooling.

An agent can start with [`llms.txt`](https://qq-lang.com/llms.txt) to check whether the language fits a task. [`ai.txt`](https://qq-lang.com/ai.txt) covers syntax, ownership and the standard library with a program to run and test.

For the missing `io` effect above, `qq c --fix --dry-run --json square.qq` proposes inserting ` uses io` after `main()`. The preview exits with status 1 and leaves the file alone. As the [agent guide](https://github.com/qq-core/qq/blob/main/skills/qq/SKILL.md) explains, `qq c --fix --atomic square.qq` applies the edit only if the program passes a fresh check.

The playground and [VS Code extension](https://github.com/qq-core/qq/tree/main/editors/vscode) can show the same function in Python, typed JavaScript or Go syntax. These are read-only views of the qq source. In VS Code, following a call in the view takes you to its definition in the original file.
