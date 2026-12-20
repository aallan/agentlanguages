---
name: qq
camp: syntactic
spans_camps: [verification]
one_liner: "An experimental, self-hosted systems language that combines compact syntax with compiler queries and machine-applicable repairs for coding agents."
url: https://github.com/a1eksis/qq
repo: a1eksis/qq
paper: null
author: Aleksis
implementation_language: "qq, with a Rust bootstrap compiler"
compilation_target: "Native ARM64 and x86-64 executables (macOS, Linux and Windows), WebAssembly for the browser, C11, and a reference interpreter"
license: WTFPL
maturity: working_compiler
date_appeared: "2026-12"
agent_tooling:
  - "Agent skill (skills/qq/SKILL.md), an ai.txt primer and llms.txt"
  - "JSON diagnostics with machine-applicable source edits (qq c --fix)"
  - "Symbol context with a UTF-8 byte budget (qq x)"
  - "Safety reports and contract verification (qq safety, qq verify)"
  - "Differential testing across execution backends (qq d)"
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
    what: "Published on GitHub on 19 December under the WTFPL. Versions 0.7.0 to 0.7.5 followed within a day. Version 0.7.5 added a browser WebAssembly target and an immediate-mode UI module, std/ui."
---

## The thesis.

A short program can still be expensive for an agent to write. Consider changing the return type of a parser. The edit might fit on one line. Finding the callers, checking which of them retain views into the input and repairing the resulting type errors can take several more exchanges with the compiler.

[qq](https://github.com/a1eksis/qq) treats that whole sequence as a language design problem. The project aims to reduce the time and tokens spent getting from an edit to a checked, tested program.

One design question is whether an agent familiar with other languages can predict how to write an unfamiliar piece of qq. Agents working on the compiler and standard library report recurring irritations, such as having to introduce a temporary variable to satisfy the borrow checker. The project logs them in a [friction dataset](https://github.com/a1eksis/qq/blob/main/bench/agent_cost/friction.md). Those reports feed back into language design. If agents keep trying the same shorter spelling, the project investigates whether the compiler can accept it safely.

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

## Distinctive moves.

Consider `v.push(v[0])`, an example from the [compiler's tests](https://github.com/a1eksis/qq/blob/main/bench/cases/aliasing.py). An agent might naturally write this to append a copy of the first element of a non-empty vector of integers. A borrow checker that treats the receiver as exclusively borrowed throughout argument evaluation can force the agent to save the element in a separate variable. qq's two-phase borrowing lets the argument read the element before the call takes exclusive access.

qq treats token cost as a design constraint in its syntax and in the compiler's replies. The language reference calls the syntax "BPE-optimal". An agent investigating the example can ask for the definition of `square`, its callees and its references with `qq x square`. Adding `-b 512` caps the reply at 512 UTF-8 bytes. The agent then knows in advance how much of its context window the answer will take.

The [language reference](https://github.com/a1eksis/qq/blob/main/SPEC.md) describes ownership, borrowing and effects, with optional preconditions (`req`), postconditions (`ens`) and loop invariants (`inv`). A function without contracts is still checked for uses of a moved value. `qq verify` tries to prove that no bounds check, division by zero, `ens`, `assert` or `inv` can trap, using abstract interpretation and, optionally, an external SMT solver. Its report counts each obligation as proved, disproved, unknown or assumed. A run with nothing disproved reports success even when some obligations are only assumed or unresolved. An agent reading the report has to check those counts separately.

## Maturity.

The compiler is written in qq, with a separate bootstrap compiler in Rust. Maintaining agreement between the two implementations and their execution backends gives the project a reason to ship differential testing as a compiler command.

Compilation speed is a design priority because agents may compile and test after each small edit. Self-hosting gives the project a recurring workload for measuring that delay. Changes to the compiler can be timed by having it rebuild itself.

The author describes the longer-term ambition as an “everything language”. An agent could write a command-line tool, a network service and a graphical client with the same types, libraries and ownership rules. Version 0.7.5 added a browser WebAssembly target and an immediate-mode UI module, `std/ui`, for the graphical side.

The language is experimental. Its [stability policy](https://github.com/a1eksis/qq/blob/main/STABILITY.md) marks several targets as experimental, including execution on Windows x86-64.

## Agent tooling.

The repository ships `ai.txt`, a primer of about 2,000 tokens covering the syntax, the ten most common first-attempt mistakes and a compiling example, for an agent to load before it starts. `llms.txt` lists the documents from smallest to most complete, with the token cost of each.

Remove `uses io` from the example and the entry point calls an output function without declaring its effect. The [agent guide](https://github.com/a1eksis/qq/blob/main/skills/qq/SKILL.md) documents how to preview available repairs with `qq c --fix --dry-run --json`. Each edit identifies the byte range to replace and supplies the replacement text. With `--atomic`, the compiler rechecks proposed changes in memory before replacing files.
