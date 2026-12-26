---
name: Lion
camp: verification
spans_camps: [syntactic]
one_liner: "JSON-based Lisp unifying Scheme-like evaluation, a Datalog logic database, Lean-style kernel-checked proofs, and TLA+ temporal and refinement checking inside one in-memory runtime."
url: https://lionlang.dev
repo: andrueandersoncs/lion
paper: null
author: Andrue Anderson
implementation_language: TypeScript (Effect v4)
compilation_target: In-memory tree-walking evaluator (Node.js, Bun, and browser Web Workers)
license: MIT
maturity: working_compiler
date_appeared: 2025-12
agent_tooling:
  - AGENTS.md
  - CLAUDE.md
  - SKILL.md (skills/lion-research, skills/lion-reasoning)
  - llms.txt / llms-full.txt on lionlang.dev
  - Draft 2020-12 JSON Schema export for constrained decoding (lion schema)
  - Static checker with JSON-pointer diagnostics, Lion-written lints, and RFC 6902 autofixes (lion check)
  - MCP server over stdio (lion mcp) and Streamable HTTP (lion serve)
  - Browser Web Worker bundle (lion worker) and standalone HTML artefact export (lion artifact)
key_idea: |
  Follow the de Bruijn criterion inside a homoiconic JSON Lisp: treat every
  search procedure — DPLL(T) SMT, LRAT-hinted CDCL SAT, IC3/PDR invariant
  strengthening, Generalised Büchi LTL, symbolic refinement, and MILP
  optimisation — as untrusted, and replay its self-contained JSON proof
  certificates in a small zero-solver kernel (`proof/valid?`). Because code,
  Datalog facts, schemas, database snapshots, and proof certificates share
  valid JSON and exact rational arithmetic, agents can generate programs under
  JSON Schema constrained decoding, repair them with RFC 6902 patches, and
  verify properties in memory or a browser Web Worker without external solver
  binaries.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same camp, different solver architecture. Vera delegates mandatory function contracts to external Z3 at compile time and compiles to WebAssembly; Lion embeds its own exact-rational arithmetic, DPLL(T) SMT, LRAT SAT, IC3/PDR, and temporal/refinement solvers inside a JavaScript/Web Worker evaluator and replays every certificate through a small zero-solver kernel (<code>proof/valid?</code>)."
  - slug: thermite
    name: Thermite
    camp: verification
    relation: "Shared commitment to checked proof certificates rather than unchecked solver verdicts. Thermite reconstructs obligations in Lean 4 on an x86-64 Linux toolchain; Lion brings Lean-inspired <code>simp</code>/<code>calc</code>/LRAT/congruence tactics and TLA+ temporal/refinement checking into a self-contained JSON kernel (<code>proof/valid?</code>), trading Lean's meta-theoretic foundation for zero external binaries."
  - slug: aver
    name: Aver
    camp: verification
    relation: "Both keep architectural decisions and verification artefacts beside executable code. Aver exports colocated <code>verify</code> blocks to Lean 4 and Dafny; Lion keeps its solvers, proof checker, Datalog database, documentation (<code>docs-model/</code>), and decision record (<code>history/</code>) inside one JSON Lisp with no external prover toolchain."
  - slug: x07
    name: X07
    camp: syntactic
    relation: "Cross-camp syntactic relative. Both drop text syntax in favour of valid JSON as canonical source, use RFC 6902 JSON Patch for deterministic edits, and ship MCP tooling. X07 compiles a versioned systems AST to native code with capability worlds; Lion uses homoiconic JSON so programs, Datalog facts, schemas, snapshots, and proof certificates share one data format."
history:
  - when: "Dec 2025"
    what: "Initial commits (3 Dec) establish the JSON-based Lisp evaluator in TypeScript, refactored onto Effect in mid-December."
  - when: "Apr 2026"
    what: "First npm release of <code>@lionlang/core</code> (6 Apr), shipping the core evaluator, special forms, and standard library."
  - when: "Nov 2026"
    what: "Expansion across <code>@lionlang/core</code>, <code>@lionlang/cli</code>, and <code>@lionlang/ui</code>: bottom-up Datalog with maintained invariants and <code>why</code> provenance, exact arbitrary-precision rational arithmetic, <code>lionlang.dev</code> with live Web Worker docs and <code>llms.txt</code>, the <code>lion-research</code> and <code>lion-reasoning</code> agent skills, durable storage with MCP servers (<code>lion mcp</code> / <code>lion serve</code>), constrained-decoding JSON Schema export (<code>lion schema</code>), and the in-memory Lean- and TLA+-inspired verification engine (LRAT SAT, DPLL(T) SMT with bit-vectors/ADTs/arrays/<code>forall</code> E-matching, IC3/PDR, Büchi LTL, symbolic ranking liveness, stuttering refinement, <code>proof/calc</code>, <code>proof/trace</code>, and <code>proof/valid?</code>), alongside Diátaxis documentation authored as Lion programs."
---

## The thesis.

The project argues that formal verification tools usually force a split: either trust a large external SMT solver or model checker whose verdicts cannot be independently replayed, or author interactive proofs in a separate proof assistant far removed from application logic and state. Lion (Lisp Object Notation) puts the **de Bruijn criterion** inside a single JSON-based Lisp. Untrusted in-memory search procedures &mdash; spanning Lean-style automated tactics, TLA+-style state-machine and temporal verification, and Datalog reasoning &mdash; search for either a concrete counterexample or a compact JSON proof certificate; only a small trusted kernel (`proof/valid?`) is trusted to replay that certificate.

<p class="pullquote">Every program, fact, schema, snapshot, and proof certificate is valid JSON.</p>

The syntactic move supports the verification move. Because every Lion program is valid JSON (arrays are calls or special forms, objects evaluate their values, declared strings resolve lexically while `"?name"` denotes a logic variable, and `["quote", ...]` escapes literal data), there is no separate parser, and proof certificates, database snapshots, schemas, and RFC 6902 quick-fix patches are ordinary Lion values. Numbers are exact arbitrary-precision integers and rationals throughout, so what the solver proves holds of the arithmetic plain code actually computes, avoiding the floating-point gap at `0.1` or past 2<sup>53</sup>.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre>[<span class="kw">"begin"</span>,
  [<span class="kw">"relation"</span>, <span class="str">"epoch"</span>, [<span class="str">"node"</span>, <span class="str">"n"</span>], {<span class="str">"key"</span>: <span class="str">"node"</span>}],
  [<span class="kw">"fact"</span>, [<span class="str">"epoch"</span>, <span class="str">"n1"</span>, <span class="num">5</span>]],
  [<span class="ct">"invariant"</span>, [<span class="kw">"and"</span>,
    [<span class="kw">"was"</span>, [<span class="str">"epoch"</span>, <span class="sl">"?k"</span>, <span class="sl">"?old"</span>]],
    [<span class="str">"epoch"</span>, <span class="sl">"?k"</span>, <span class="sl">"?new"</span>],
    [<span class="op">"number/lessThan"</span>, <span class="sl">"?new"</span>, <span class="sl">"?old"</span>]], {<span class="str">"assert"</span>: <span class="str">"none"</span>}],
  [<span class="kw">"define"</span>, <span class="str">"safety"</span>,
    [<span class="ct">"proof/invariant"</span>, {
      <span class="str">"vars"</span>: {<span class="str">"x"</span>: <span class="ty">"value/integer?"</span>, <span class="str">"y"</span>: <span class="ty">"value/integer?"</span>},
      <span class="str">"init"</span>: [<span class="kw">"lambda"</span>, [<span class="str">"s"</span>], [<span class="kw">"and"</span>, [<span class="op">"="</span>, [<span class="op">"object/get"</span>, <span class="str">"s"</span>, <span class="str">"x"</span>], <span class="num">0</span>], [<span class="op">"="</span>, [<span class="op">"object/get"</span>, <span class="str">"s"</span>, <span class="str">"y"</span>], <span class="num">0</span>]]],
      <span class="str">"next"</span>: [<span class="kw">"lambda"</span>, [<span class="str">"s"</span>, <span class="str">"s2"</span>], [<span class="kw">"and"</span>,
        [<span class="op">"="</span>, [<span class="op">"object/get"</span>, <span class="str">"s2"</span>, <span class="str">"x"</span>], [<span class="op">"number/add"</span>, [<span class="op">"object/get"</span>, <span class="str">"s"</span>, <span class="str">"x"</span>], <span class="num">1</span>]],
        [<span class="op">"="</span>, [<span class="op">"object/get"</span>, <span class="str">"s2"</span>, <span class="str">"y"</span>], [<span class="op">"number/add"</span>, [<span class="op">"object/get"</span>, <span class="str">"s"</span>, <span class="str">"y"</span>], [<span class="op">"object/get"</span>, <span class="str">"s"</span>, <span class="str">"x"</span>]]]]],
      <span class="str">"invariant"</span>: [<span class="kw">"lambda"</span>, [<span class="str">"s"</span>], [<span class="op">"number/greaterThanOrEqualTo"</span>, [<span class="op">"object/get"</span>, <span class="str">"s"</span>, <span class="str">"y"</span>], <span class="num">0</span>]],
      <span class="str">"strengthen"</span>: <span class="kw">true</span>}]],
  {<span class="str">"proved"</span>: [<span class="op">"object/get"</span>, <span class="str">"safety"</span>, <span class="str">"proved"</span>],
   <span class="str">"lemmas"</span>: [<span class="op">"object/get"</span>, <span class="str">"safety"</span>, <span class="str">"strengthened"</span>],
   <span class="str">"kernel"</span>: [<span class="ct">"proof/valid?"</span>, [<span class="op">"object/get"</span>, <span class="str">"safety"</span>, <span class="str">"proof"</span>]]}]</pre>
  </div>
  <p class="caption">Valid JSON throughout: a keyed Datalog relation guarded by a TLA+-style two-state <code>was</code> action invariant (preventing epoch regressions), followed by an unbounded state-machine safety proof over ordinary Lion lambdas where IC3/PDR synthesises the strengthening lemma <code>x &gt;= 0</code> and <code>proof/valid?</code> replays the certificate without re-running the solver. Evaluates to <code>{"proved": true, "lemmas": ["x &gt;= 0"], "kernel": true}</code>.</p>
</div>

## Distinctive moves.

- **Lean-inspired tactics and a de Bruijn proof kernel.** `proof/sat` runs 1-UIP CDCL (two-watched-literals, VSIDS, phase saving, Luby restarts) emitting LRAT-hinted RUP certificates; `proof/smt` runs lazy DPLL(T) over exact LIA/LRA, polynomial sum-of-squares, EUF congruence closure, McCarthy arrays with extensionality, fixed-width bit-vectors, ADTs, Skolemisation, and E-graph-modulo `forall` E-matching. `proof/simp` handles conditional term rewriting, `proof/calc` verifies Lean-style transitive calculational chains, `proof/bounds` and `proof/optimize` compute exact linear/fractional/bilinear intervals and duality-certified MILP optima, and `proof/rules` performs rule and snoc-fold list induction. `proof/valid?` checks every certificate and `why` tree independently, and Ed25519 `ProofEnvelope` signs them.
- **TLA+-inspired temporal, refinement, and trace checking.** Two-state `was` action invariants (`[][A]_v`) work both inside live Datalog databases and inside symbolic state machines. `proof/invariant` supports `k`-induction, frame-based IC3/PDR with Farkas Craig interpolants, named action/conjunct failure attribution, and deadlock checks; `proof/bmc` performs symbolic bounded model checking; `proof/liveness` combines Generalised Büchi Automaton LTL (`<>[]`, `[]<>`, `U`, `W`, leads-to, `X`) under weak/strong fairness, symbolic ranking-variant liveness, and TLC-style safety-only symmetry reduction (explicitly forbidding symmetry on liveness); `proof/refines` checks finite and symbolic unbounded stuttering refinement; and `proof/trace` validates concrete and WAL execution traces with action reconstruction.
- **Unified Lisp, Datalog, and provenance.** Relations, goals, logic variables, and schemas are first-class values in a Scheme/Racket-influenced Lisp (tail calls, delimited continuations, caller/callee blame contracts, exact rationals, and physical units of measure). The Datalog engine provides semi-naive evaluation, magic-sets goal-directed queries, worst-case optimal joins, three-valued well-founded negation, lattice aggregates, existential rules with equality chase, incremental change maintenance, `why` derivation trees, `assuming` counterfactuals, CALM monotonicity analysis with solver-certified ACI merge lambdas, and executable `["snapshot"]` serialisation.
- **Self-hosted checks and models.** `lion check` checks reachability, exhaustiveness, and ontology join-fanout issues using lint rules written in Lion itself, emitting JSON-pointer locations and RFC 6902 autofixes. The repository also authors its own Diátaxis documentation (`docs-model/`), research comparisons (`research/`), and changelog/ADR record (`history/`) as checked Lion programs.

## Maturity.

Lion is an active TypeScript monorepo built on Effect v4, MIT-licensed, with `@lionlang/core`, `@lionlang/cli`, `@lionlang/ui`, and `@lionlang/typesafe-ai` published on npm. Alongside the evaluator and CLI, the workspace ships a local-first graph editor (`@lionlang/repl`), durable storage backends (`file://`, `sqlite://`, `s3://`) with Prolly-tree Merkle diff/sync and Raft-style quorum WAL support, an internal capability corpus and mutation-testing harness (`@lionlang/metrics`), and browser-runnable proof apps on `lionlang.dev`. Most of the verification surface is recent: the proof kernel (`proof/valid?`) landed in the second half of November 2026, and the IC3, LRAT, MCP and constrained-decoding work after 25 November.

The design makes deliberate trade-offs that show up under real use. Lion is an in-memory tree-walking evaluator in JavaScript rather than a native or WebAssembly compiler, so it targets verification, rules, data models, and host orchestration rather than raw compute throughput. JSON-as-Lisp removes parser friction for agents at a cost in human readability and quoting discipline &mdash; bare arrays are always calls, so literal lists require `quote` or `array/make`, and undeclared strings evaluate to themselves unless they look like a misspelled `"module/name"` or a `"?var"`. Implementing SAT, SMT, PDR, LTL, and rewriting engines in TypeScript eliminates external binaries and allows proofs to run inside a browser Web Worker, but trades away the decades of heuristics, theory breadth, and independent meta-theoretic kernel pedigree of established tools such as Z3, TLC/Apalache, and Lean 4.

## Agent tooling.

The repository ships `AGENTS.md` and `CLAUDE.md` for agents working on Lion itself, and two agent skills (`skills/lion-research/SKILL.md` and `skills/lion-reasoning/SKILL.md`) that use a persistent Lion database as an agent's externalised working memory for source-quoted research and hypothesis tracking during debugging. `lionlang.dev` publishes `llms.txt` and `llms-full.txt` alongside live Web Worker documentation.

The agent authoring loop centres on `lion schema` (Draft 2020-12 JSON Schema export for constrained decoding), `lion check` (static analysis with JSON-pointer diagnostics, Lion-written lints, and RFC 6902 JSON Patch quick-fixes), `lion inspect`, `lion diff --derived`, and `lion artifact` (packaging live models, `why` trees, and proof inspectors into standalone HTML pages). For live tool integration, `lion mcp` exposes a stdio Model Context Protocol server (`lion_check`, `lion_eval`, `lion_commit`, `lion_schema`, `lion_inspect`, `lion_branch`, `lion_calm`, `lion_sync`, `lion_search`, `lion_answerable`, `lion_compact`), and `lion serve` serves the same database over HTTP, SSE, and Streamable MCP.
