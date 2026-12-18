---
name: Rattle
camp: verification
spans_camps: []
one_liner: "A Rust-like systems language from Anthropic whose contracts and proofs are written in AnTT, a dependently typed proof assistant, compiled by a verified backend whose proofs reach the bytes of the x86 Linux executable."
url: https://github.com/anthropics/rattle
repo: anthropics/rattle
paper: null
author: Anthropic
implementation_language: Rattle (self-hosted, bootstrapped through AnTT, which is written in Rust)
compilation_target: x86-64 Linux executables, through a verified backend with an O3 optimiser
license: Apache-2.0
maturity: working_compiler
date_appeared: 2026-12
agent_tooling:
  - Agent Skills for Rattle and AnTT
  - AGENTS.md and CLAUDE.md
  - Incremental checker that prints each open goal with the facts known at that point
key_idea: |
  Formal verification for software that LLMs mostly write. Functions carry `requires` and
  `ensures` contracts written in AnTT, and the compiler turns each one into proof obligations
  over MIR, its intermediate representation. It discharges the routine obligations itself and
  leaves the rest to a tactic or a written proof. A verified backend carries the proofs down to
  the executable. A person reviews the contracts, and AnTT checks the proofs.
crossrefs:
  - slug: millipede
    name: Millipede
    camp: verification
    relation: "Both prove their compilers correct down to the bytes of the executable. Millipede embeds a small language with no heap, recursion or closures in Lean 4; Rattle keeps most of Rust, including threads, async and unsafe code, and writes its proofs in AnTT, a proof assistant of its own."
  - slug: thermite
    name: Thermite
    camp: verification
    relation: "Both keep a Rust-shaped surface with requires and ensures clauses. Thermite lowers through rustc and records an assurance level for each obligation, from a Verus proof to a runtime check; Rattle replaces the Rust toolchain with its own verified backend, and a verified build accepts only checked proofs."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same camp, different weight of proof. Vera discharges contracts with Z3 and falls back to a runtime check when Z3 cannot decide; Rattle has no runtime fallback, and whatever its tactics leave open becomes a goal the author proves in AnTT."
history:
  - when: "Dec 2026"
    what: "Released on 17 December as a research preview, in a single commit that also holds AnTT and a formal model of x86 processors and Linux."
---

## The thesis.

Anthropic built Rattle for a time when LLMs write most code. The README argues that formal verification is how that software stays correct and secure, and that the design should scale as models get better at mechanising proofs. AnTT, the proof assistant that holds Rattle's contracts and proofs, is described as designed for large verification projects made up mostly of agent-authored code.

The threat model sets the terms. Given a correct trusted base, a reader should be able to trust a verified program without reading its proofs, even if their author is "careless or looking for a shortcut". Proofs can't contain holes or add their own axioms, and specifications can't depend on proofs. A person reviews the contracts and the specifications, and AnTT checks everything else.

<p class="pullquote">A person reads the contracts. The checker reads the proofs.</p>

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">pub fn</span> interpret(expr: <span class="op">&amp;</span><span class="ty">Expr</span>) <span class="op">-&gt;</span> <span class="ty">String</span>
    <span class="ct">ensures</span> { result <span class="op">≡</span> twin.interpret expr.now }
{
    <span class="kw">let mut</span> text <span class="op">=</span> expr.eval().cast_signed().to_string();
    text.push(<span class="str">'\n'</span>);
    text
}
<!-- -->
<span class="kw">pub fn</span> compile(expr: <span class="ty">Expr</span>) <span class="op">-&gt;</span> <span class="ty">Vec</span>&lt;<span class="ty">u8</span>&gt;
    <span class="ct">ensures</span> { Prints result (twin.interpret expr) }
{
    link(<span class="op">&amp;</span>evaluate(expr))
}</pre>
  </div>
  <p class="caption">From the verified compiler example. <code>interpret</code> defines what an expression means, and the contract of <code>compile</code> states the theorem: when Linux runs the bytes it returns, they print what the interpreter returns. <code>twin</code> is a copy of the interpreter in AnTT, and the first contract proves that the two agree.</p>
</div>

Rattle reads as Rust, with structs, enums, traits, generics, closures and `async`. The text inside a contract's braces is an AnTT proposition and never runs, so `≡` is equality and functions apply without parentheses. Arithmetic that could overflow and indexing that could go out of bounds create proof obligations instead of run-time checks.

## Distinctive moves.

- **Proofs reach the executable.** Rattle gives MIR formal semantics and lifts each function's contracts into obligations over it. Each backend has to prove that it preserves the program's meaning, down to an x86 Linux executable checked against a formal model of the processor and the kernel. The front end, which lowers source to MIR, is trusted.
- **The compiler does the routine proofs.** It discharges what it can from the borrow checker and leaves the rest to a default tactic or a written proof. The build prints each open goal with the facts known at that point in the code. `unsafe` blocks and inline assembly are verified along with everything else.
- **Types are linear by default.** A value must be consumed exactly once unless its type implements `Drop` or `Copy`. Panics abort without unwinding. `#[total]` proves that a function terminates and never panics, and mutexes with lock levels let a program prove that it cannot deadlock.
- **A Rust dialect to start from.** Ordinary Rust, in a `.rs` file or under `#![dialect(Rust)]`, gets a proof of memory safety, often with no contracts or written proofs. The two dialects can call each other.
- **The compiler is written in Rattle.** AnTT runs a small compiler written in AnTT to build the first Rattle compiler. That compiler rebuilds itself until two O3 builds match byte for byte.

## Maturity.

Anthropic released Rattle on 17 December 2026 as a research preview, and the README says the project is not maintained and does not accept contributions. It supports only x86-64 Linux, builds run through Bazel, and building the compiler from source takes four to six hours on 12 cores.

The demos are a verified compiler for a small expression language, a zlib with three implementations proved against one 500-line reference decoder, and a ray tracer proved against the rendering equation over the real numbers. The README reports, as preliminary results, that the zlib decompresses whole files about 1.5 times as fast as libdeflate and that the ray tracer is competitive with industry renderers.

Where it strains: the threat model lists known holes in both AnTT and Rattle and asks that neither be used in production. A verified program can still run out of stack or heap. The front end silently miscompiles some programs, and the project reports that AI agents auditing the code found dozens of bugs in the front end, foreign code support and contracts. Most of the standard library has no functional contracts yet, and a call to C takes its contract as an axiom.

## Agent tooling.

The repository ships two Agent Skills, one for Rattle and one for AnTT, and an `AGENTS.md` that sends an agent to the matching skill before it writes either language. The Rattle skill sets out a loop: write the spec, the code and its contracts, run the incremental checker after each edit, and answer the open goals one at a time, copying each name from the output instead of guessing it. It tells the agent to expect twenty runs or more, and never to get a pass by weakening a contract or adding an axiom unless asked to.
