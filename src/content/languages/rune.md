---
name: Rune
camp: verification
spans_camps: []
one_liner: "A self-hosting Standard ML '97 compiler and bytecode VM built for fast cold and incremental builds, deterministic execution, and compiler-as-a-library static analysis. An effect system and dependent types are under investigation."
url: https://github.com/ruudkoot/rune
repo: ruudkoot/rune
paper: null
author: Ruud Koot
implementation_language: Standard ML and C
compilation_target: "Bytecode VM (tiered JIT, x86-64/AArch64) and native code (x86-64, AArch64)"
license: CC0-1.0
maturity: working_compiler
date_appeared: 2026-09
agent_tooling:
  - AGENTS.md (contributor guide)
  - JSON diagnostics (`--diagnostics-json`)
  - fast type checking (`--typecheck-only`)
  - compiler-as-a-library (`CompilerApi.Analysis`)
  - language server (`runelsp`)
  - debug adapter (`rune-dap`)
  - JSON-RPC 2.0 REPL protocol (`rune-repl --engine`)
  - compiler-checked docs, dependency diagrams, laws, and examples (`runedoc`)
key_idea: |
  Rune anchors agent-authored code on Standard ML '97's static type and module
  system rather than inventing an unfamiliar surface syntax: Hindley-Milner
  inference, opaque signatures, functors, and exhaustive pattern matching pair
  with fast cold and unit-level incremental compilation, deterministic builds
  and VM execution, and a side-effect-free compiler-as-a-library API
  (CompilerApi.Analysis). An effect system and dependent types are under
  investigation as extensions over the same core.
crossrefs:
  - slug: moonbit
    name: MoonBit
    camp: verification
    relation: "Both choose an ML-family general-purpose language with fast compilation and a full toolchain over a narrow zero-training-data syntax. MoonBit focuses on real-time semantics-aware token sampling and targets WASM, JavaScript, C, and LLVM; Rune anchors on the formal Definition of Standard ML '97, deterministic builds and VM execution, and a public incremental analysis library over its own JIT VM and native back end."
  - slug: blood
    name: Blood
    camp: verification
    relation: "Both treat edit-to-verdict latency and hash-based reuse as central to agent workflows. Blood identifies definitions by structural hash and already ships declared services (<code>needs</code>/<code>fails</code>) and refinement types; Rune caches compilation units by static-layer identity (<code>NAME@HASH</code>) and exposes side-effect-free snapshot checking through <code>CompilerApi.Analysis</code>, with an effect system and dependent types under investigation."
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Both build on Hindley-Milner typing and deterministic execution goals. AILANG drops loops and ships row-polymorphic capability effects (<code>IO</code>, <code>FS</code>, <code>Net</code>, <code>Clock</code>, <code>AI</code>) from the start; Rune implements full Standard ML '97 including its module system, functors, and mutable references, with an effect system under investigation."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same camp, different verification layer. Vera mandates Z3-discharged contracts and typed slot references (<code>@T.n</code>) on every function signature; Rune relies on Standard ML '97's static types, opaque signature sealing, deterministic builds, and compiler-backed incremental analysis, keeping solver-free feedback while investigating effects and dependent types."
history:
  - when: "Sep 2026"
    what: "Initial commits on GitHub under CC0-1.0: Standard ML '97 front end, middle end, C bytecode VM, Basis Library, self-hosting bootstrap, and tiered JIT."
  - when: "Oct 2026"
    what: "Interactive REPL, <code>runelsp</code> language server, <code>CompilerApi.Analysis</code> static analysis library, <code>runedoc</code> executable examples and property-tested laws, unit-level incremental compilation (<code>--units</code>), compiler-determinism checks, and v0.1 distribution release."
  - when: "Nov 2026"
    what: "Build system v2 (v0.2), large-corpus builds of HOL4 and MLton, and the first additional front end on the shared VM (<code>rhc</code> for Haskell 98)."
  - when: "Dec 2026"
    what: "v0.3 release, ahead-of-time native executables (<code>rune --native</code> on x86-64 and AArch64), Haskell 2010 support in <code>rhc</code>, plus ISO Prolog (<code>rprolog</code>), Scheme (<code>rscheme</code>), and ANSI Common Lisp (<code>rlisp</code>) front ends."
---

## The thesis.

Rune approaches agent-authored software from the verification camp without inventing an unfamiliar syntax. It implements Standard ML '97 &mdash; a language with a published formal Definition, Hindley-Milner type inference, algebraic datatypes, exhaustive pattern matching, and a module system with opaque signatures and functors &mdash; paired with a toolchain engineered for fast cold and incremental compilation, deterministic builds and execution, and programmatic static analysis through a public compiler library.

<p class="pullquote">Strong static ML typing, fast deterministic builds, and a compiler exposed as a side-effect-free library.</p>

The bet contrasts with verification-camp languages that attach SMT solvers or custom contract syntax to every function from day one. Models already have broad training exposure to ML-family syntax and module boundaries, while Rune's unit-level caching, deterministic virtual machine, and snapshot analysis API tighten the edit-check loop without solver overhead. Two planned extensions are deliberately sequenced rather than bolted on ad hoc: effect types wait on `runespec` &mdash; a formal specification tool intended to retain a formal proof of Rune's type soundness ("well-typed programs do not go wrong"), since small extensions to ML-style type systems often break soundness &mdash; and dependent types wait on a Rocq and Lean 4 front end as a first experiment.

## What it looks like.

At the language level, Rune enforces representation invariants through Standard ML '97's opaque signature ascription (`:>`) and static exhaustiveness checking.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">signature</span> <span class="ty">QUEUE</span> =
<span class="kw">sig</span>
  <span class="kw">type</span> 'a <span class="ty">queue</span>
  <span class="kw">val</span> empty : 'a <span class="ty">queue</span>
  <span class="kw">val</span> enqueue : 'a <span class="ty">queue</span> * 'a -&gt; 'a <span class="ty">queue</span>
  <span class="kw">val</span> dequeue : 'a <span class="ty">queue</span> -&gt; ('a * 'a <span class="ty">queue</span>) <span class="ty">option</span>
<span class="kw">end</span>
<!-- -->
<span class="kw">structure</span> Queue :&gt; <span class="ty">QUEUE</span> =
<span class="kw">struct</span>
  <span class="kw">type</span> 'a <span class="ty">queue</span> = 'a <span class="ty">list</span> * 'a <span class="ty">list</span>
  <span class="kw">val</span> empty = ([], [])
  <span class="kw">fun</span> enqueue ((front, back), x) = (front, x :: back)
  <span class="kw">fun</span> dequeue ([], []) = <span class="ct">NONE</span>
    | dequeue (x :: front, back) = <span class="ct">SOME</span> (x, (front, back))
    | dequeue ([], back) = dequeue (rev back, [])
<span class="kw">end</span></pre>
  </div>
  <p class="caption">Opaque ascription (<code>:&gt; QUEUE</code>) hides the two-list representation from callers, and the compiler checks pattern exhaustiveness across every constructor case.</p>
</div>

At the tooling level, `CompilerApi.Analysis` exposes incremental checking over captured in-memory source snapshots without executing user code.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">structure</span> C = CompilerApi
<span class="kw">structure</span> A = C.Analysis
<span class="kw">val</span> compiler = C.session {lib = <span class="ct">NONE</span>, flags = []}
<span class="kw">val</span> context = A.create (compiler, {context = <span class="str">"application"</span>})
<span class="kw">val</span> snapshot = A.check (context,
  {project = <span class="ct">NONE</span>,
   inputs = [{file = <span class="str">"example.sml"</span>, text = <span class="str">"val answer = 42\n"</span>,
              mode = <span class="str">"ascii"</span>, annotations = [], revision = <span class="str">"1"</span>}],
   cancelled = <span class="kw">fn</span> () =&gt; <span class="ct">false</span>})
<span class="kw">val</span> answerType = A.typeAt (snapshot, {file = <span class="str">"example.sml"</span>, offset = <span class="num">4</span>})
<span class="kw">val</span> saved = A.checkpoint context
<span class="kw">val</span> () = A.restore (context, saved)</pre>
  </div>
  <p class="caption">Taken from the repository's static-analysis documentation. <code>CompilerApi.Analysis</code> never runs initialisers, <code>use</code>, or dynamic modules, and supports checkpointing and restoring analysis worlds across edits.</p>
</div>

## Distinctive moves.

- **Standard ML '97 as a formal static core.** Rune implements the Core and Module languages of *The Definition of Standard ML (Revised)* alongside the Standard ML Basis Library, keeping an exact feature contract in `docs/language.md` verified by CI (`make check-docs`).
- **Explicit `.build` module boundaries and virtual libraries.** Rune's `.build` files (modelled on MLton's ML Basis system) give each library an explicit header declaring its `requires`, `exports`, `friends`, `view` subsets, and `virtual`/`implements` module substitutions, so callers see only what a library exports and builds or tests can swap implementations cleanly.
- **Fast cold and unit-level incremental compilation.** Whole-program compilation remains the default for production builds, while `rune --units` and `rune --build` compile file by file against a content-addressed cache keyed on each unit's static-layer identity (`NAME@HASH`). An implementation edit that leaves a unit's static basis unchanged avoids downstream recompilation, and the unit-compiled bytecode matches whole-program output and stack traces (`make check-units`).
- **Deterministic builds and execution.** Self-hosted builds (`make boot`) and builds produced by MLton and Poly/ML are required to emit byte-for-byte identical bytecode. On the VM, a uniform 64-bit tagged value layout removes 32-bit versus 64-bit numeric divergence, `runevm --count` reports exact instruction, byte, and object counts, and oracle checks hold the interpreter and every JIT tier to identical output and VM counts when run without shared cache state.
- **Compiler-as-a-library.** `CompilerApi.Analysis` runs elaboration and type queries over versioned source snapshots in an isolated analysis world, continuing past independent syntax and type errors within a unit so callers receive every diagnostic in one pass. `runelsp` and the compiler CLI share this same build-visibility model.
- **Module-driven documentation, dependency diagrams, and executable laws (`runedoc`).** `runedoc` generates human-readable reference documentation and transitively reduced Mermaid dependency diagrams (across libraries and between structures and signatures) directly from Standard ML module boundaries, checking every `Implements:` claim and usage head against the compiler. Doc comments also carry compiler-elaborated `Example:` and `Counterexample:` claims (`--examples`), property-tested algebraic `Law:` specifications run across every implementing structure (`--laws`), and statically linted, deterministic SVG `Figure:` blocks.
- **Shared deterministic VM across multiple front ends.** Four additional front ends written in Standard ML &mdash; `rhc` (Haskell 2010 and Haskell 98), `rprolog` (ISO Prolog with opt-in SWI extensions), `rscheme` (R7RS-small through R4RS/IEEE Scheme), and `rlisp` (ANSI Common Lisp with opt-in extensions) &mdash; compile to the same bytecode VM, exercising the runtime, garbage collector, and tiered JIT across diverse language semantics.
- **Sequenced path to effect types and dependent types.** Neither feature ships in the compiler today. Effect types wait on `runespec`, a formal specification language intended to keep a formal proof of Rune's type-system soundness ("well-typed programs do not go wrong") intact as the language grows, because small extensions to ML-style type systems can break soundness. Dependent types wait on a Rocq and Lean 4 front end (`rtt`, developed on the repository's `rtt` branch) as a first experiment before designing dependent types for Rune itself.

## Maturity.

Rune ships as a CC0-1.0 self-hosting compiler written in Standard ML with a C virtual machine (register and stack bytecode engines, a two-tier JIT for x86-64 and AArch64, selectable throughput or low-pause incremental marking generational GC, and ahead-of-time native executables via `rune --native`). The compiler builds itself and builds unchanged under MLton and Poly/ML, and the repository's corpus suite compiles large external Standard ML codebases including HOL4 and MLton.

Where it strains: effect types (waiting on `runespec` to retain a formal proof of type soundness) and dependent types (waiting on a Rocq and Lean 4 front-end experiment) remain unshipped, so Rune does not yet offer compile-time effect tracking or solver-backed refinement proofs of the kind shipped by Vera, Aver, AILANG, or Blood.

There is no user-facing `SKILL.md`, no first-party MCP server, and no package registry yet. Instead, the repository ships a large collection of in-tree libraries written in pure Standard ML behind strict `.build` export headers (covering data formats, networking, cryptography, databases, graphics, solvers, and mathematics), keeping library implementations directly inspectable, typecheckable, and fixable by agents rather than hidden behind opaque native bindings.

On raw execution throughput, the project's own performance documentation (`docs/performance.md`) reports that across MLton's 49-program benchmark suite Rune's native code executes 2.58 times the user-mode instructions of whole-program-optimising MLton (3.75 times on the tiered JIT), trading peak runtime speed for fast cold and incremental builds, determinism, and a portable VM.

## Agent tooling.

The repository ships `AGENTS.md` with contributor rules for coding agents working on the compiler itself, rather than a user-facing language `SKILL.md`. For programmatic and agent-driven use of the toolchain, `rune` exposes `--diagnostics-json` (structured diagnostics with byte offsets and UTF-16 ranges), `--typecheck-only` (static checking without code generation), and `CompilerApi.Analysis` for embedded snapshot analysis. Interactive and editor-protocol surfaces include `runelsp` (a stdio language server with supervised workers and a VS Code extension), `rune-dap` (Debug Adapter Protocol), `rune-repl --engine` (a JSON-RPC 2.0 session protocol supporting `eval`, `check`, `typeAt`, `inspect`, `complete`, and debugger requests, which also backs the Jupyter kernel), and `runedoc`, which enforces full signature documentation coverage, generates reference pages and Mermaid module-dependency diagrams, and compiles doc-comment examples, counterexamples, and property-tested algebraic laws into runnable checks.
