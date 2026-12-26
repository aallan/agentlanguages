---
name: AICore
camp: verification
spans_camps: [syntactic]
one_liner: "Rust-inspired language whose canonical form is a JSON IR, with text as a deterministic view. Explicit effect and capability sets, requires/ensures/invariant contracts with a restricted static verifier, and machine-readable diagnostics. Compiles to native code via LLVM."
url: https://github.com/keaz/aicore
repo: keaz/aicore
paper: null
author: Kasun Ranasinghe
implementation_language: Rust (reference compiler); a frozen self-hosted compiler subset in AICore
compilation_target: Native (LLVM IR via clang)
license: MIT OR Apache-2.0 (dual LICENSE files)
maturity: working_compiler
date_appeared: 2026-02
agent_tooling:
  - AGENTS.md
  - JSON diagnostics with stable codes, spans and suggested fixes
  - SARIF diagnostics export
  - "aic explain for diagnostic codes"
  - "versioned CLI contract (aic contract --json) and JSON-RPC daemon protocol with published schemas"
  - "agent commands: aic context, aic query, aic patch, aic testgen, aic suggest-contracts"
  - language server
  - agent playbooks and recipes in docs/agent-tooling and docs/agent-recipes
key_idea: |
  The canonical source of truth is a structured IR (`aic ir --emit json`) with
  deterministic IDs; the text syntax is a view that `aic fmt` prints back
  identically every time. On that base sit a Rust-like type system (no null,
  no implicit coercions, borrow discipline), mandatory effect and capability
  declarations checked transitively across the call graph, and
  requires/ensures/invariant contracts that a restricted integer verifier
  either discharges, rejects, or leaves as runtime checks. The README states
  the language was written mainly with ChatGPT Codex under human review.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same contract vocabulary, different discharge machinery. Vera sends obligations to Z3 and falls back to runtime checks; AICore's verifier is a restricted in-house pass over integer logic that proves, refutes or leaves an obligation as a runtime assert. Vera removes parameter names; AICore keeps a conventional Rust-shaped surface."
  - slug: x07
    name: X07
    camp: syntactic
    relation: "Both make a structured representation canonical and treat text as secondary. X07 drops text syntax and has agents edit the JSON AST with RFC 6902 patches; AICore keeps a human-readable syntax as a deterministic view of its IR and offers symbol-level patching through <code>aic patch</code>."
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Both gate side effects with named capabilities. AILANG grants or refuses capabilities per run at the command line and includes an AI effect; AICore threads a fixed set of effects and matching capability tokens through every function signature and has no model-call effect."
  - slug: magpie
    name: Magpie
    camp: syntactic
    relation: "Both target native code through LLVM and push towards one canonical form per program. Magpie makes SSA the surface syntax; AICore keeps a familiar Rust-like surface and locates canonicity in the IR and formatter instead."
history:
  - when: "Feb 2026"
    what: "Initial MVP compiler toolchain committed on 19 February, with effects, contracts and the LLVM backend landing the same day; the static contract verifier's residual-obligation diagnostics follow on 22 February."
  - when: "Apr 2026"
    what: "Work begins on a self-hosted compiler written in AICore, later frozen as a bootstrap demonstrator with a fixed feature subset."
  - when: "Nov 2026"
    what: "A production-readiness roadmap, worked by agents against an execution plan in the repository, completes its first two waves."
---

## The thesis.

AICore starts from the claim that languages built for human ergonomics bolt toolability on afterwards, and that agents working in large repositories need the reverse. The README lists four requirements: structured compiler output instead of free-form text, deterministic formatting and builds so retries reproduce, explicit side-effect boundaries so refactors stay safe, and versioned tool contracts so automation survives toolchain updates. The language answers each one inside the compiler rather than in a wrapper.

The central structural decision: the canonical program is an IR, emitted as JSON by `aic ir --emit json`, with `SymbolId`, `TypeId` and `NodeId` allocated by a documented deterministic traversal. Source text is a view of that IR; `aic fmt` regenerates it idempotently and keeps comments. Around this sits a deliberately conventional surface. The README describes the language as "inspired by Rust": `Option[T]` and `Result[T, E]` with no null, `?` propagation without implicit error conversion, exhaustive `match`, traits with explicit `impl`, `let mut` and lexically scoped borrows.

<p class="pullquote">The canonical source of truth is IR, while text syntax is a deterministic view.</p>

The README says that AICore "was written mainly using ChatGPT Codex, with human review and validation", and the repository keeps the original specification prompt (`OriginalPrompt.md`) alongside the code.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">module</span> verify.range_proofs;
<span class="kw">import</span> std.io;
<!-- -->
<span class="kw">fn</span> abs(x: <span class="ty">Int</span>) -&gt; <span class="ty">Int</span> <span class="ct">ensures</span> result &gt;= <span class="num">0</span> {
    <span class="kw">if</span> x &gt;= <span class="num">0</span> {
        x
    } <span class="kw">else</span> {
        <span class="num">0</span> - x
    }
}
<!-- -->
<span class="kw">fn</span> choose(x: <span class="ty">Int</span>, y: <span class="ty">Int</span>) -&gt; <span class="ty">Int</span> <span class="ct">ensures</span> result &gt;= y {
    x
}
<!-- -->
<span class="kw">fn</span> main() -&gt; <span class="ty">Int</span> <span class="ct">effects</span> { io } <span class="ct">capabilities</span> { io } {
    print_int(abs(-<span class="num">7</span>));
    print_int(choose(<span class="num">9</span>, <span class="num">4</span>));
    <span class="num">0</span>
}</pre>
  </div>
  <p class="caption">From <code>examples/verify/range_proofs.aic</code>. The project's CLI tests expect <code>aic check --json</code> on this file to report both an <code>E4005</code> note (obligation discharged statically) and an <code>E4003</code> note (residual obligation kept as a runtime assert). <code>main</code> must declare the <code>io</code> effect and the matching capability because it calls <code>print_int</code>; <code>abs</code> and <code>choose</code> are pure by default.</p>
</div>

## Distinctive moves.

- **IR as the source of truth.** Text round-trips through the IR, and the project reports that formatting churn never reaches a diff. `aic ir-migrate` and `aic migrate` handle schema changes, and `aic diff --semantic` reports API-level change between two versions as JSON.
- **Effects plus capabilities.** Every function carries an effect set drawn from a fixed taxonomy (`io`, `fs`, `net`, `time`, `rand`, `env`, `proc`, `concurrency`) and, separately, a capability set granting authority for those effects. Two control effects, `panic` and `diverge`, need no capability. Both are canonicalised and checked transitively; a pure function that reaches `io` three calls down fails with a call-path diagnostic (`E2001`, `E2005`), and missing authority reports `E2009`. `await` does not erase either obligation.
- **Three-outcome contracts.** `requires`, `ensures` and struct `invariant` clauses are type-checked as `Bool` and passed to a restricted verifier over integer logic. A clause proved false is a compile error (`E4001`, `E4002`, `E4004`); a clause proved true is discharged with a note (`E4005`); anything else stays a runtime assert and is reported as a residual (`E4003`). There is no SMT solver in the pipeline, and the docs scope the verifier to "some integer obligations".
- **Resource protocols.** The checker tracks handle lifecycles for files, sockets, channels and mutexes, so use-after-close and double-close are compile-time errors (`E2006`).
- **Contracts as test input.** `aic testgen` is meant to derive test fixtures from contracts, types and effects; the README reports that it currently emits placeholder `assert(true)` tests. `aic suggest-contracts` proposes clauses for existing code.

## Maturity.

A working compiler. The Rust reference implementation lowers to LLVM IR and links native executables through clang, with a C runtime shim; it builds on Linux and macOS, and the README reports that the Windows runtime build is not yet green. The repository ships a standard library spanning filesystem, networking, HTTP server and router, TLS, JSON, regex and collections, plus a VS Code extension, a package lockfile and offline cache, SBOM and provenance generation, and sandboxed run profiles. The crate is still versioned 0.1.0 and no GitHub releases have been published. The README states that AICore is not production-ready. Its status matrix marks most areas as partial and memory management as not yet started, because heap data is never freed.

A self-hosted compiler written in AICore exists under `compiler/aic/`, but a recorded scope decision freezes it as a bootstrap demonstrator with a fixed feature subset; language changes land in the Rust compiler only. Development has been carried out by agents against GitHub issues, with `AGENTS.md` setting a Definition of Done and the repository holding a wave-ordered production-readiness plan. Commit activity was dense from February to April 2026, paused over the summer, and resumed in October.

## Agent tooling.

Diagnostics are machine-readable by default: `aic check --json` emits an array of objects with a stable `code`, severity, byte and line/column spans, `help` text and `suggested_fixes`, validated against a published schema, with an optional versioned `reasoning` field; `--sarif` exports the same findings for code-scanning tools, and `aic explain <code>` documents any code. `aic diag apply-fixes` applies capability insertions deterministically. `aic contract --json` publishes the CLI contract so an agent can negotiate versions, and an incremental daemon speaks a versioned JSON-RPC protocol whose response schemas live in `docs/agent-tooling/schemas/`. Agent-specific commands include `aic context` (a ranked dependency and caller window around one symbol, sized for a context budget), `aic query` (semantic symbol search by kind, effects or contracts) and `aic patch` (symbol-addressed edits with preview and conflict reporting). `AGENTS.md` sets workflow rules for agents contributing to the compiler itself rather than for agents writing AICore; agent playbooks for writing the language sit in `docs/agent-tooling/` and `docs/agent-recipes/`. There is no SKILL.md, llms.txt or MCP server.
