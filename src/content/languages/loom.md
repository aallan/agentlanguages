---
name: LOOM
camp: verification
spans_camps: [orchestration]
one_liner: "A small s-expression language whose checker proves every function's declared effect row covers what it does. Foreign calls need capability seams, and values carry provenance that a trust gate checks for independent, non-AI anchors."
url: https://umbraaeternaa.github.io/loom/
repo: umbraaeternaa/loom
paper: null
author: umbraaeternaa
implementation_language: Python
compilation_target: Interpreter; Python, JavaScript and WebAssembly (with a WAT view)
license: MIT
maturity: early_implementation
date_appeared: 2026-06
agent_tooling:
  - "JSON verdicts from check and audit (loom-verdict/v1)"
  - "Machine-readable capability summary (loom about --format json)"
  - "Gate manifest workflow for bounded AI-agent actions, with JSON routing output"
  - "In-browser playground"
key_idea: |
  Every function declares an effect row drawn from Pure, IO, Net, Alloc, FFI and Rand, and the checker enforces a superset rule transitively through calls, branches and recursion: over-declaring is allowed, under-declaring is rejected. Foreign calls carry no ambient authority and run only inside a seam whose row is the authority granted, while handlers can discharge an effect or reinterpret it, so code that touches Net can be proven Pure by routing Net to a mock. Values carry provenance, and a trust gate refuses a value vouched for only by its AI author, demanding a set number of independent non-AI anchors or distinct authors per role.
crossrefs:
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Same lever, different grant point. AILANG carves authority into row-polymorphic IO/FS/Net/Clock/AI effects granted per run at the CLI; LOOM grants authority at seams inside the program and adds a provenance layer that asks who vouched for a value. Both projects report that their language is developed by AI agents."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both make an effect row part of every function signature. Vera pairs it with requires/ensures contracts discharged by Z3; LOOM has neither requires/ensures clauses nor an SMT solver, and puts its checking weight on effect honesty, capability seams and provenance instead."
  - slug: boruna
    name: Boruna
    camp: orchestration
    relation: "Both put an approval gate and tamper-evident evidence between a program and its effects. Boruna centres on deterministic, policy-gated workflow execution with hash-chained evidence bundles; LOOM keeps the gate behind a static effect checker and adds one-use signed approvals bound to the exact compiled artefact."
history:
  - when: "Jun 2026"
    what: "First public commit (22 June): an effect-typed kernel with a checker, interpreter and self-verifying test suite. Announced on dev.to (24 June), followed by daily posts describing the language as grown by an autonomous agent under human review."
  - when: "Jul 2026"
    what: "Signed one-use action approvals (4 July)."
  - when: "Aug 2026"
    what: "WebAssembly Components (21 August)."
  - when: "Sep 2026"
    what: "Native process-execution receipts on macOS and Windows; the last commit lands on 30 September."
---

## The thesis.

LOOM starts from circular trust. When one model writes both the code and the tests that judge it, the announcement argues, "it passed" stops meaning "it's safe". LOOM's answer moves the question from whether the code is correct to what the code is allowed to do, and makes that a property the checker settles before anything runs. Every function declares an effect row; the declared row must cover everything the function performs, followed transitively through calls, branches, bindings and recursion. The README states the rule plainly: you may over-declare, you may never under-declare.

<p class="pullquote">AI proposes, the compiler disposes.</p>

A second layer then asks who vouched for a value. A value can be tagged with its author (`prov ai`, `prov human`), and a `trust` form refuses any value trusted only by the AI that produced it, demanding a set number of distinct non-AI anchors. Role quorums extend that to code, spec and proof needing distinct authors, so one author who wrote all three counts as self-certifying and is rejected.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="cm">; honest declarations pass; a lie is caught through the call</span>
(<span class="kw">defx</span> log (<span class="ty">IO</span>) (<span class="kw">fn</span> (m) (print m)))
(<span class="kw">defx</span> bad ()   (<span class="kw">fn</span> ()  (log <span class="str">"hi"</span>)))      <span class="cm">; declares pure, does IO -&gt; REJECTED</span>
<span class="cm">; `with` reinterprets Net as a pure mock, so `tested` is provably Pure</span>
(<span class="kw">defx</span> realwork (<span class="ty">Net</span>) (<span class="kw">fn</span> (x) (net x)))
(<span class="kw">defx</span> mock     ()    (<span class="kw">fn</span> (x) (* x <span class="num">2</span>)))
(<span class="kw">defx</span> tested   ()    (<span class="kw">fn</span> (x) (<span class="ct">with</span> <span class="ty">Net</span> mock (realwork x))))
<span class="cm">; an AI-authored value needs two distinct non-AI anchors</span>
(<span class="kw">defx</span> result () (<span class="kw">fn</span> ()
  (<span class="ct">trust</span> <span class="num">2</span> (<span class="ct">prov</span> human (<span class="ct">prov</span> trace (<span class="ct">prov</span> ai <span class="num">42</span>))))))</pre>
  </div>
  <p class="caption">Adapted from the README and <code>examples/trust.loom</code>. <code>bad</code> is rejected because it calls an <code>IO</code> function without declaring <code>IO</code>. <code>tested</code> checks as pure because the handler reroutes <code>net</code> to <code>mock</code> at run time as well as in the types. <code>(trust (prov ai 42))</code> on its own, or with the same anchor twice, fails at check time.</p>
</div>

## Distinctive moves.

- **Effect honesty, checked transitively.** Six effects (`Pure`, `IO`, `Net`, `Alloc`, `FFI`, `Rand`) and a superset rule. First-class functions are effect-polymorphic: a lowercase token in a row is an effect variable, so `map`, written in LOOM itself, carries whatever effect its argument has. An unverifiable call is rejected rather than assumed pure.
- **Capability seams instead of ambient authority.** An `(ffi …)` call outside a seam is refused. The seam's row is the authority handed across, and the README states the runtime enforces it, so `(seam (Pure) (ffi untrusted))` makes the foreign code's IO impossible rather than merely undeclared.
- **Reinterpreting handlers.** `handle` discharges an effect; `with` swaps what an effect means. The project calls this its motivating demo: take network code, route `Net` to a pure mock, and the type system proves the effect is contained.
- **Provenance as a type-level concern.** `trust`, role quorums, a role lattice (`sub`), per-effect role requirements (`needs`, `require`), a program-wide `forbid`, taint that flows through `let` bindings, and a `declassify` that a human role may use but `ai` may not.
- **Linear and affine resources.** Open once, use, close once, carried across call boundaries, with typed resources that can be the only bearer of an effect.
- **An accountable gate around execution.** Beyond the language, the repository builds a chain of advisory and signed artefacts: Gate manifests, one-use RSA-signed approvals claimed in a SQLite ledger, bounded host execution, and in-toto attestations over results. Most of the work from July to September sits here rather than in the language core.

## Maturity.

The README describes LOOM as alpha, "a v0 research kernel, deliberately tiny", and names Koka, Eff, Unison and OCaml 5 as the source of its building blocks, claiming novelty only for the synthesis. The reference implementation is Python with no runtime dependencies; checked programs run in an interpreter and compile to Python, JavaScript and WebAssembly, with a WAT view and a browser playground. `docs/release_readiness.md` separates what it calls stable today from what stays experimental, and lists the project's non-claims. The project reports a self-verifying suite of 532 checks that every change must keep green; the July announcement gave 385. The core repository's first commit dates from 22 June 2026.

The announcement says the language is not written by hand: an "autonomous organism" proposes each change, proves it green, attacks its own proposal adversarially, and only then does a human decide. That engine stays private by design, so the claim cannot be checked from the repository. The commit history is public; the process behind it is not.

## Agent tooling.

LOOM targets agents as the authors whose code it checks rather than shipping guidance for them: the repository has no `AGENTS.md`, `CLAUDE.md`, `SKILL.md` or MCP server. `check` and `audit` accept `--format json` and emit a deterministic `loom-verdict/v1` document carrying the source SHA-256, scoped findings and the declared-versus-performed capability surface, which the README calls advisory. `loom about --format json` gives a machine-readable summary of the language, and `gate-workflow` takes a manifest describing a bounded AI-agent action (the repository ships a fixture for what it calls a "Codex/Cloud Code style bounded AI action") and returns the next safe step as JSON.
