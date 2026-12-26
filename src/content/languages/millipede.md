---
name: Millipede
camp: verification
spans_camps: []
one_liner: "A small, heavily restricted low-level language embedded in Lean 4, with contracts, cost bounds and linear types, compiled by a Lean function whose correctness is proved down to executable bytes. Written by LLM agents under one person's direction."
url: https://github.com/graydon/millipede
repo: graydon/millipede
paper: null
author: Graydon Hoare (with LLM agents)
implementation_language: Lean 4
compilation_target: "Static native executables written directly by the compiler (no LLVM, assembler or linker): x64, arm64 and RV64 Linux ELF; x64 Windows PE; arm64 macOS Mach-O"
license: MIT
maturity: working_compiler
date_appeared: 2026-11
agent_tooling:
  - CLAUDE.md (working rules for agents developing the compiler and proofs)
  - ".mcp.json configuring the third-party lean-lsp-mcp server"
  - "scripts/agent/leanq: Lean language-server queries (goal, try, diag, hover) from the shell"
  - "assumption ledger written next to each compiled image"
key_idea: |
  Each `mp def` is elaborated into both a Core term and an ordinary Lean
  function, and the denotation of the one is proved equal to the other, so
  specifications and proofs are written in Lean while the Core term is
  compiled. The language forbids heap, recursion, closures, globals,
  exceptions and undefined behaviour; partial operations carry obligations
  that must be proved before the driver compiles a program. The compiler is
  itself a Lean function to object-file bytes, with a soundness theorem
  covering the Linux targets and arm64 macOS. The project's premise: LLMs as
  authors, as attackers and as implementers make proof cheaper and more
  urgent at the same time.
crossrefs:
  - slug: codex
    name: Codex
    camp: verification
    relation: "Both are agent-authored systems languages that emit native code with no external toolchain and enforce execution bounds at compile time. Codex trusts its own byte-identical self-hosting fixed point as the acceptance gate; Millipede compiles from inside Lean and proves the compiler correct instead of bootstrapping it."
  - slug: muro
    name: Muro
    camp: verification
    relation: "Same bet that the agent, not the human, pays for formal proof. Muro is its own dependent type theory with every proof step written out and no tactics; Millipede borrows Lean wholesale as its logic and leans on Lean's tactics and vcgen to discharge obligations."
  - slug: nanolang
    name: NanoLang
    camp: verification
    relation: "Both attach machine-checked proof to the language implementation. NanoLang proves a core subset of its language in Coq; Millipede's theorem targets the compiler, carrying a program's trace, fault freedom and step bounds through to the bytes of the executable."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Shared requires/ensures surface, different discharge. Vera sends contracts to Z3 and falls back to runtime checks; Millipede refuses to compile until every obligation has a Lean proof, and adds time and space bounds to what a contract can state."
history:
  - when: "Nov 2026"
    what: "Repository created (16 Nov). NEWS.md's first-week summary (21 Nov) lists the embedding, linearity, cost models, information flow control, x64 and arm64 instruction selection, and a first whole-program compiler soundness theorem."
  - when: "Nov 2026"
    what: "NEWS.md's second-week summary (29 Nov): modules with a soundness theorem preserved across the split, an optimiser, an RV64 backend, Windows and macOS object formats, and a stdio HTTP server example."
  - when: "Dec 2026"
    what: "NEWS.md's third-week entry (5 Dec) reports an \"LLM stagnation loop\" and a loss of coherence, and terminates the development line. The README says development is restarting."
---

## The thesis.

Millipede starts from a question its author, Graydon Hoare, states as one he keeps being asked: what should programming languages look like when LLMs are "the target program-writing audience, and also the threat model, and also the language implementers"? The design document turns that into three hypotheses. A heavily restricted language can rule out classes of bugs statically and still express useful programs; a verified compiler can guarantee that a program compiles as written, down to the bytes; and embedding the language in a proof assistant makes functional-correctness proofs practical. A second question runs through all three: how much of the work an LLM implementer can do. The README states that most of the repository, including the theorems and proofs, was written by LLM agents, and the README itself by a human.

<p class="pullquote">Humans aren't the target audience for writing Millipede programs anyways.</p>

The restrictions carry the design. A Millipede program has no heap, no recursion, no unbounded loop besides the reactor's, no stored references, no closures, no global variables, no exceptions, no undefined behaviour and no concurrency. Linear values are used exactly once, a borrow checker governs references, and every partial operation (an array index, an addition that must not overflow) produces an obligation that has to be proved when the function is defined.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">mp def</span> ByteBuf.readFrom (b : <span class="op">&amp;mut</span> <span class="ty">ByteBuf</span> cap) (fd : <span class="ty">UInt64</span>) <span class="ct">requires</span> ByteBuf.Inv cap b
    <span class="ct">ensures</span> ByteBuf.Inv cap b' : <span class="ty">UInt64</span> := <span class="kw">do</span>
  <span class="kw">let</span> n := b.len
  <span class="kw">let</span> r := ByteBuf.sysRead fd (<span class="op">&amp;mut</span> b.bytes[n...&lt;cap])
  <span class="kw">let</span> free : <span class="ty">usize</span> := cap - n
  <span class="kw">if</span> r &lt;= free.toUInt64 <span class="kw">then</span>
    b.len := n + r.toUsize
    r
  <span class="kw">else</span> r
<!-- -->
<span class="kw">mp def</span> decLen (v : <span class="ty">UInt64</span>) <span class="ct">ensures</span> <span class="num">1</span> ≤ result ∧ result ≤ <span class="num">20</span> : <span class="ty">UInt64</span> := <span class="kw">do</span>
  <span class="kw">let mut</span> x := v
  <span class="kw">let mut</span> c : <span class="ty">UInt64</span> := <span class="num">0</span>
  <span class="kw">for</span> _ <span class="kw">in</span> <span class="num">0</span>...&lt;<span class="num">20</span> <span class="kw">do</span>
    x := x / <span class="num">10</span>
    c := c +% <span class="num">1</span>
    <span class="kw">if</span> x == <span class="num">0</span> <span class="kw">then</span> <span class="kw">break</span>
  <span class="kw">if</span> c == <span class="num">0</span> <span class="kw">then</span> <span class="num">1</span> <span class="kw">else</span> c
<!-- -->
<span class="kw">mp prove</span> decLen.spec := <span class="kw">by</span>
  intro v
  mp_auto invariants
  · <span class="kw">fun</span> done _ (c, _, _) =&gt; c ≤ done.length</pre>
  </div>
  <p class="caption">From the project's library (<code>Examples/Lib/ByteBuf.lean</code>) and HTTP server example (<code>Examples/Httpd/Decimal.lean</code>). A mutable borrow of a slice of a fixed-capacity buffer, an invariant preserved across the call (<code>b'</code> names the buffer afterwards), a loop with a literal bound, wrapping addition (<code>+%</code>), and a postcondition proved in Lean with the project's tactic.</p>
</div>

The README describes the surface as reading "mostly like Lean do-notation with some Rust-isms thrown in", and says the language matters for its restrictions rather than its expressivity.

## Distinctive moves.

**A deep embedding with two denotations.** Each `mp def` elaborates to a Core term and to a Lean function, and the Core term's denotation is proved extensionally equal to the Lean function. Specifications and anything higher-order or polymorphic live in Lean; the monomorphic inner program lives in Core, and proofs about space, time and linearity are made against Core.

**The compiler is a Lean function to object-file bytes.** No LLVM, assembler, linker or runtime library sits between source and executable. The project's status document lists `compile_sound` theorems, without hypotheses, for x64, arm64 and RV64 Linux: a program whose obligations are proved loads under the loader model, never gets stuck on the processor model, makes exactly the source's system calls, stays within a stack bound and runs each reactor step within an instruction bound.

**Errors sorted into three kinds.** Each class of error is ruled out by construction, excluded by a theorem, or named as an assumption in an *assumption ledger*, a text file the driver writes beside each compiled image. Units of measure, capability tokens in signatures, information flow control, typestates and session types round out the typing disciplines the README lists.

## Maturity.

The repository was created in November 2026, with human-written weekly summaries in `NEWS.md`. The third summary (5 December) ends that development line, and the README says development is restarting. The driver compiles for five platform targets, the examples include a stdio HTTP server with proved per-step cost bounds, and the project reports the generated code as 2 to 13 times larger than `gcc -O1`. The README sets its own limits plainly: the author "cannot say with high confidence how close to reality any of the above characteristics are", describes it as "slow" and says it "generates bad code", and offers it as "a sketch, perhaps a provocation" rather than something to adopt. QA so far, per the README, consists of differential testing, mutation testing at each lowering stage, adversarial self-review by the agents, and the author's own reading. The code is MIT-licensed.

## Agent tooling.

The agent-facing material in the repository serves the agents *building* Millipede rather than agents writing Millipede programs. A `CLAUDE.md` sets working rules (no `sorry`, no new axioms, never weaken a theorem to get it through), a `.mcp.json` wires in the third-party `lean-lsp-mcp` server, and `scripts/agent/leanq` exposes Lean's language server from the shell for inspecting goals and trying tactics. Because programs are Lean code, the same proof-state tooling applies to anyone, or any model, writing `mp def`s and their proofs.
