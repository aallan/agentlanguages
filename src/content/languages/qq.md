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
compilation_target: "ARM64, x86-64, WebAssembly, C11 and an interpreter"
license: WTFPL
maturity: working_compiler
date_appeared: "2026-12"
agent_tooling:
  - "skills/qq/SKILL.md"
  - "JSON diagnostics and source edits"
  - "Symbol context with a UTF-8 byte budget"
  - "Safety reports and contract verification"
  - "Differential testing across execution backends"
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
---

## The thesis.

A short program can still be expensive for an agent to write. Consider changing the return type of a parser. The edit might fit on one line. Finding the callers, checking which of them retain views into the input and repairing the resulting type errors can take several more exchanges with the compiler.

[qq](https://github.com/a1eksis/qq) treats that whole sequence as a language design problem. The project aims to reduce the time and tokens spent getting from an edit to a checked, tested program.

One design question is whether an agent familiar with other languages can predict how to write an unfamiliar piece of qq. Agents working on the compiler and standard library report recurring irritations, such as having to introduce a temporary variable to satisfy the borrow checker. Those reports feed back into language design. If agents keep trying the same shorter spelling, the project investigates whether the compiler can accept it safely.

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

Like ilo, qq takes the token cost of everyday syntax seriously. The same concern shows up in its compiler interface. An agent investigating the example can ask for the definition of `square`, its callees and references with `qq x square`. Adding `-b 512` caps the text at 512 UTF-8 bytes. The distinction matters when estimating how much of a model's context window the response will consume.

The [language reference](https://github.com/a1eksis/qq/blob/main/SPEC.md) describes ownership, borrowing and effects alongside optional preconditions and postconditions. One practical distinction from Vera is that a function can omit contracts and still be checked for uses of a moved value.

## Maturity.

The compiler is written in qq, with a separate bootstrap compiler in Rust. Maintaining agreement between the two implementations and their execution backends gives the project a reason to ship differential testing as a compiler command.

Compilation speed is a design priority because agents may compile and test after each small edit. Self-hosting gives the project a recurring workload for measuring that delay. Changes to the compiler can be timed by having it rebuild itself.

The longer-term ambition is an “everything language” in which an agent could write a command-line tool, a network service and a graphical client using the same types, libraries and ownership rules. Native and WebAssembly targets are already available. A shared UI toolkit for desktop and browser applications remains a proposal.

The language is experimental. An agent interpreting a safety report needs to distinguish proved obligations from assumptions and unresolved cases. A successful overall status can include both of the latter.

## Agent tooling.

Remove `uses io` from the example and the entry point calls an output function without declaring its effect. The [agent guide](https://github.com/a1eksis/qq/blob/main/skills/qq/SKILL.md) documents how to preview available repairs with `qq c --fix --dry-run --json`. Each edit identifies the byte range to replace and supplies the replacement text. With `--atomic`, the compiler rechecks proposed changes in memory before replacing files.
