---
name: Truss
camp: verification
spans_camps: []
one_liner: "Systems language built around contracts and providers. Each provider publishes a replayable proof of conformance beside its source, so callers check against the contract rather than re-proving the implementation."
url: https://github.com/finiteloop/truss
repo: finiteloop/truss
paper: null
author: Bret Taylor
implementation_language: Rust (bootstrap compiler) and Truss (self-hosted compiler)
compilation_target: Native executables (ARM64 macOS, ARM64 Linux, Linux amd64)
license: Apache-2.0
maturity: working_compiler
date_appeared: 2026-11
agent_tooling:
  - AGENTS.md
  - SKILL.md (truss-package-author)
  - JSON diagnostics (--diagnostic-format=json, with failed goal and affine premises)
key_idea: |
  The unit of a package is a contract: functions with requires, ensures,
  effects and termination clauses. Providers implement contracts and ship a
  package.proof that any consumer replays offline, so the cost of proving
  sits with the package author and callers reason only against the contract.
  Proof search and certificate checking live inside the compiler, with no
  external solver; Lean models and independent Rust checks audit the
  checker, the lowering and selected linked native code.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same diagnosis, different discharge. Vera hands each obligation to Z3 and compiles what Z3 cannot settle into a runtime check; Truss runs its own proof search and records the resulting certificates in a published file that consumers replay rather than re-solve."
  - slug: thermite
    name: Thermite
    camp: verification
    relation: "Both bring Lean into the trust story, at different layers. Thermite uses Lean among several engines that discharge user obligations and reports an assurance level per obligation; Truss keeps user proofs in its own checker and points Lean at that checker and at named compiler rules."
  - slug: aver
    name: Aver
    camp: verification
    relation: "Both attach verification artefacts to code, but Aver exports its verify blocks outward to Lean 4 and Dafny, while Truss keeps evidence in-house as a package file pinned by the consumer's lock and checked by both of its compilers."
history:
  - when: "Nov 2026"
    what: "Repository published by Bret Taylor (initial commit 29 November), with a Rust bootstrap, a self-hosted compiler, a standard library of contract and provider packages, and a 17-chapter language manual."
---

## The thesis.

Truss starts from the premise that code is no longer typed by people, and asks what a language should optimise for once that holds. The README answers with a three-row table: optimise for human verification rather than human editing, for correctness rather than convenience, and spend tokens at authoring time in exchange for "enduring correctness and performance". The author, Bret Taylor, presents Rust's borrow checker as a small step in this direction and Truss as several steps further, with formal verification extended to return values, memory access, state change and termination.

<p class="pullquote">Truss, in contrast, assumes code is no longer written by hand, but instead written by AI agents.</p>

The organising idea concerns where proof effort lands. A package exposes a contract; one or more providers implement it, and each provider ships a `package.proof` alongside its source. A consumer binds a contract to a specific provider release in its manifest, and the compiler replays the published evidence instead of reconstructing the proof. The README frames this as the route to scaling verification across large codebases: package authors spend tokens on proofs once, and dependent programs do not repeat the work.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">contract</span> ReplaceElement {
    <span class="kw">function</span> replace(words: &amp;<span class="kw">mutable</span> <span class="ty">Slice</span>&lt;<span class="ty">UInt64</span>&gt;, index: <span class="ty">UInt64</span>, value: <span class="ty">UInt64</span>) -&gt; <span class="ty">UInt64</span>
        <span class="ct">requires</span> index &lt; words.len
        <span class="ct">ensures</span> result == <span class="ct">old</span>(words[index])
            <span class="kw">and</span> <span class="ct">snapshot</span>(words) == update(<span class="ct">old</span>(<span class="ct">snapshot</span>(words)), index, value)
        <span class="ct">terminates</span>
        <span class="ct">effects</span> { read(words), write(words) }
}
<!-- -->
<span class="kw">implementation</span> InlineReplaceElement <span class="kw">of</span> ReplaceElement {
    <span class="kw">function</span> replace(words: &amp;<span class="kw">mutable</span> <span class="ty">Slice</span>&lt;<span class="ty">UInt64</span>&gt;, index: <span class="ty">UInt64</span>, value: <span class="ty">UInt64</span>) -&gt; <span class="ty">UInt64</span> {
        <span class="kw">let</span> previous = words[index]
        words[index] = value
        previous
    }
}</pre>
  </div>
  <p class="caption">The worked example from the README. The contract states the bounds precondition, the exact postcondition over the slice contents, termination and the read/write frame; the provider carries only the body. Running <code>truss proof update</code> in the provider directory writes the <code>package.proof</code> that consumers replay.</p>
</div>

## Distinctive moves.

- **Contracts and providers as the package boundary.** A program `requires` a contract and `bind`s it to a named provider release. Callers are checked against the contract's claims only; in the README's `Map` example, a program's proof relies on the `Map` contract rather than on whichever of `InlineMap` or `SortedMap` it binds.
- **Published, replayable evidence.** `package.proof` is a text file of claims and witness steps, checked in with the source and pinned by the consumer's lock. The README reports that checking supplied evidence "can be an order of magnitude faster than constructing the proof itself"; a missing or altered pinned proof fails the build.
- **No external solver.** The bootstrap crate declares no dependencies. Proof search, affine-arithmetic certificate replay and a portable proof interchange format are implemented in both compilers, and the two stages read the same proofs.
- **Verification carried into code generation.** The compiler documentation describes a self-hosted fixed point (C2 and C3 compared byte for byte), Lean models of named checker and compiler rules, and a Rust verifier that independently checks selected linked native code against the pinned package. The docs state the premises these checks leave open, including trust in the host and in uncovered lowering.
- **Loop proofs in source.** Loops carry `invariant` and `decreases` clauses, and `proof { assert ... }` states intermediate facts that are erased before execution.

## Maturity.

The author describes Truss as "just a prototype" intended to start a conversation. The repository nonetheless contains a working toolchain: a Rust bootstrap compiler, a self-hosted compiler written in Truss, an offline installer that builds both, and native code generation for Apple Silicon macOS, ARM64 Linux and Linux amd64. The contributor guide notes that the recorded amd64 runs used x86 translation on ARM64 and that qualification on physical amd64 hardware remains open. The standard library ships contract and provider packages for collections, sorting, SHA-256, CRC-32, JSON, HTTP, sockets, archives and SQLite bindings, each with its own proof, and the manual runs through to a capstone HTTP web-database service. The public history is short: the repository appeared at the end of November 2026.

## Agent tooling.

`AGENTS.md` sets working rules for agents: prove behaviour in Truss, keep proofs replayable offline on both compiler stages, record unfinished obligations beside the source, and reserve Lean and Rust audits for the compiler and checker. A `skills/truss-package-author/SKILL.md` covers authoring contracts, providers and applications, target variants, and the lock, prove and replay workflow. Both compilers accept `--diagnostic-format=json` on `check` and `build`, emitting a JSON object with a `code`, `message`, `primary` and `related` spans, and the source text of the failed `goal`; localised call failures can also report the affine integer premises available on that path. `truss test --affected` narrows a run to cases touched since the last complete passing suite.
