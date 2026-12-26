---
name: qq
camp: syntactic
spans_camps: [verification]
one_liner: "A self-hosted systems language that combines compact syntax, compiler queries and machine-applicable repairs for coding agents."
url: https://qq-lang.com
repo: qq-core/qq
paper: null
author: Aleksis
implementation_language: "qq, with a Rust bootstrap compiler"
compilation_target: "Native code for macOS, Linux, Windows and bare metal, WebAssembly, C11 and a reference interpreter"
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
    what: "Published on GitHub on 19 December under the WTFPL. The first releases added a browser WebAssembly target and an immediate-mode UI library. The project subsequently adopted Apache-2.0."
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

Paste the example into the [playground](https://qq-lang.com/play/) and press Run. It prints `49`. Remove `uses io` and the compiler points to the undeclared effect in `main`.

## Distinctive moves.

Consider `v.push(v[0])`, an example from the [compiler's tests](https://github.com/qq-core/qq/blob/main/bench/cases/aliasing.py). An agent might naturally write this to append a copy of the first element of a non-empty vector of integers. A borrow checker that treats the receiver as exclusively borrowed throughout argument evaluation can force the agent to save the element in a separate variable. qq's two-phase borrowing lets the argument read the element before the call takes exclusive access.

Save the original program as `square.qq` and run `qq x square -b 512 square.qq`. The compiler can show an agent the definition of `square` and both calls, one in the test and one in `main`. The budget is 512 UTF-8 bytes. The token count depends on the model’s tokeniser.

The [language reference](https://qq-lang.com/reference/) describes ownership, borrowing and effects. Functions can also have preconditions (`req`), postconditions (`ens`) and loop invariants (`inv`). Even without a contract, the compiler checks for uses of a moved value.

There are two different questions an agent can ask about the assertion. `qq t square.qq` runs the test for the input 7. `qq verify --json square.qq` asks what the compiler can establish by reasoning about the code. A successful exit can still leave obligations marked `unknown` or `assumed`. An agent needs to read the report before claiming a proof.

## Maturity.

The compiler is written in qq, with a separate bootstrap compiler in Rust. Maintaining agreement between the two implementations and their execution backends gives the project a reason to ship differential testing as a compiler command.

The project’s [application benchmarks](https://qq-lang.com/benchmarks/) compare implementations on the same inputs, check the outputs and time each process from startup to exit. A source token count leaves out the prompts, compiler output and retries it took to get there.

The author describes the longer-term ambition as an “everything language”. An agent could write a command-line tool, a network service and a graphical client with the same types, libraries and ownership rules.

For CI, the project recommends pinning the compiler and standard library to the same revision. The [target reference](https://qq-lang.com/reference/#compilers--targets) covers platforms and backends. The [stability policy](https://qq-lang.com/stability/) distinguishes the interfaces an agent can rely on from those still changing.

## Agent tooling.

An agent can start with [`llms.txt`](https://qq-lang.com/llms.txt) to check whether the language fits a task. [`ai.txt`](https://qq-lang.com/ai.txt) covers syntax, ownership and the standard library with a program to run and test.

For the missing `io` effect above, `qq c --fix --dry-run --json square.qq` lets an agent inspect the proposed edit without writing to the file. The [agent skill](https://github.com/qq-core/qq/blob/main/skills/qq/SKILL.md) describes how to apply a repair only if the corrected program passes a fresh check.

The playground and [VS Code extension](https://qq-lang.com/editor/) offer read-only views of the same source in a more familiar syntax. A reviewer can follow a call in the editor’s Python-style view back to its definition in the original qq file.
