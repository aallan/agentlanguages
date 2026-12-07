---
name: Astra
camp: verification
spans_camps: []
one_liner: "Mandatory effect declarations (Net, Fs, Clock, Rand) rejected by the checker when missing, JSON diagnostics with stable codes and edit-located fix suggestions, and test blocks that run only against mocked or seeded capabilities."
url: https://github.com/jaimeam/astra
repo: jaimeam/astra
paper: null
author: Jaime Adroher
implementation_language: Rust
compilation_target: None (tree-walking interpreter)
license: MIT OR Apache-2.0 (stated in README and Cargo.toml; no LICENSE file in the repository)
maturity: working_compiler
date_appeared: 2026-01
agent_tooling:
  - "Structured JSON diagnostics (--json) with stable error codes and suggestions carrying exact edit locations"
  - "astra fix (auto-applies diagnostic suggestions, with --dry-run) and astra explain <code>"
  - ".claude/CLAUDE.md in the repository, plus a generated .claude/CLAUDE.md in every project scaffolded by astra init"
  - "LSP server with diagnostics, hover, completion and quick-fix code actions"
key_idea: |
  Astra builds its repair loop around three properties the README says no
  single mainstream language provides together: every function declares its
  capabilities in an effects(...) clause and the checker rejects undeclared
  ones; every diagnostic is emitted as JSON with a stable code and suggested
  edits at exact locations; and tests receive only mocked or seeded
  capabilities, so a test cannot reach the real clock, network or filesystem.
  Contracts (requires, ensures, type invariants) are part of the syntax but
  are checked at runtime rather than proved.
crossrefs:
  - slug: lom
    name: Lom
    camp: verification
    relation: "Same diagnosis about the repair loop, different weighting. Lom makes confidence-graded repair and a written auto-apply safety axiom the centre of the language; Astra pairs JSON fix suggestions with a mandatory effect system and deterministic tests, and its astra fix applies suggestions without a confidence tier."
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Both carve authority into named capabilities (Net, Fs, Clock among them). AILANG grants capabilities at the CLI and carries them in a row-polymorphic effect type; Astra declares them per function in an effects(...) clause and swaps them for mocks inside test blocks."
  - slug: sigil
    name: Sigil
    camp: verification
    relation: "Both put requires, ensures and effects in the function header. Sigil holds the code to the declared effect set exactly and makes the declaration the unit of human review; Astra rejects undeclared effects and checks its contracts at runtime."
  - slug: codong
    name: Codong
    camp: syntactic
    relation: "Both return structured JSON errors that tell the agent how to repair the code. Codong's distinctive move is collapsing the standard library to one function per task; Astra's is making side effects visible in every signature and controllable in every test."
history:
  - when: "January 2026"
    what: "Repository created; the initial commit lays out the parser, diagnostics scaffolding, agent documentation and ADRs."
  - when: "March 2026"
    what: "CHANGELOG records v1.0.0 (5 March) as the first stable release, with a published stability guarantee covering syntax, error codes, effect names and the JSON output schema."
  - when: "June 2026"
    what: "ADR-008 gives effect namespaces their own runtime value variant after method calls on strings beginning with an effect name were misrouted to that effect."
  - when: "December 2026"
    what: "ADR-009 makes type checking sound: `astra run` now refuses programs that fail `astra check`, and every built-in has a real signature. The change is on `main` and not yet in a release."
---

## The thesis.

Astra starts from the generate–check–fix loop an agent runs against any compiler, and asks which parts of that loop mainstream languages leave to discipline. The README names three: side effects that do not appear in signatures, diagnostics written for humans first, and test determinism that depends on the author remembering to stub the clock. Its answer is to move all three into the language. Functions declare `effects(Net, Fs, Clock, ...)`; `astra check` emits JSON with stable codes and suggested edits; `astra test` runs each test block against capabilities that are either mocked or seeded.

<p class="pullquote">Wrong code fails early with precise, machine-actionable errors.</p>

The verification-camp placement rests on that first principle, which the README lists as "Verifiability First". The checking is of the type, exhaustiveness and effect kind rather than proof: `requires`, `ensures` and type `invariant` clauses exist, but the testing guide states they are checked at runtime, producing E3001–E3003 on violation. Readers looking for SMT-backed contracts will find them in Vera or Vow; Astra's verification weight sits on the effect checker and the deterministic test runner.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">fn</span> logged_divide(a: <span class="ty">Int</span>, b: <span class="ty">Int</span>) <span class="op">-&gt;</span> <span class="ty">Int</span>
  <span class="ct">effects</span>(<span class="ty">Console</span>)
  <span class="ct">requires</span> b <span class="op">!=</span> <span class="num">0</span>
  <span class="ct">ensures</span> result <span class="op">==</span> a <span class="op">/</span> b
{
  <span class="ty">Console</span>.println(<span class="str">"Dividing..."</span>)
  a <span class="op">/</span> b
}
<!-- -->
<span class="kw">test</span> <span class="str">"multiple deterministic effects"</span>
  <span class="kw">using</span> <span class="ct">effects</span>(<span class="ty">Clock</span> = <span class="ty">Clock</span>.fixed(<span class="num">999</span>), <span class="ty">Rand</span> = <span class="ty">Rand</span>.seeded(<span class="num">7</span>))
{
  <span class="kw">let</span> time = <span class="ty">Clock</span>.now()
  <span class="kw">let</span> random = <span class="ty">Rand</span>.int(<span class="num">1</span>, <span class="num">10</span>)
  assert_eq(time, <span class="num">999</span>)
  assert_eq(random, <span class="num">8</span>)
}</pre>
  </div>
  <p class="caption">Both halves are taken from the project's effects guide. The header order is fixed (parameters, return type, effects, requires, ensures, body); the test block replaces the real clock and random source through its <code>using effects(...)</code> clause.</p>
</div>

## Distinctive moves.

- **Effects are mandatory and transitive.** A function that calls `Net.get` or a callee declaring `Console` must list the effect itself, or `astra check` reports E2001 and the documented fix is to add it to the signature. The built-in set is Console, Fs, Net, Clock, Rand and Env, and the changelog lists user-defined effects as well.
- **Tests cannot reach the outside world.** The test runner builds each test's capabilities from its `using` clause: Console is always a mock, `Clock.fixed(n)` and `Rand.seeded(n)` substitute deterministic sources, and binding `Fs` or `Net` installs mocks that return fixed strings. A capability that is not bound is not provided. Property tests run on seeded randomness with an overridable `--seed`.
- **Diagnostics carry edits.** The project's JSON example shows a `suggestions` array with titled edits at line and column positions; `astra fix` applies them and the LSP surfaces them as quick-fix code actions. The README states every error is designed to include a suggestion; the diagnostic structure itself treats suggestions as optional fields, so coverage is a design goal the project reports rather than a property of the schema.
- **Stability as an agent contract.** `docs/stability.md` promises that error codes, effect names and the `--json` schema will not change in breaking ways across v1.x, which matters to an agent that matches on codes rather than prose.
- **Comparison with other languages.** `docs/why-astra.md` measures Astra against Python, TypeScript, Go and Rust feature by feature, and concedes that Rust's JSON diagnostics are "mature and battle-tested" where Astra's are new.

## Maturity.

A working toolchain written in Rust, run as a tree-walking interpreter; there is no compiled output, and the README lists that as a known limitation for compute-heavy work. The CHANGELOG records a v1.0.0 release on 5 March 2026 with fifteen standard-library modules, a formatter, REPL, doc generator and LSP; no GitHub release or tag accompanies it. Async/await syntax is reserved and the `astra pkg` package manager does not yet resolve dependencies; both are deferred to v1.1 in ADR-007. Trait method calls are dispatched at runtime. Development continues on `main`. Since 4 December `astra run` refuses programs that fail type checking, which can reject programs v1.0.0 accepted (ADR-009). Commit trailers credit Claude as co-author on recent work, and the repository carries its own `.claude/` agent guide.

## Agent tooling.

The agent surface is the toolchain itself: `astra check --json` for structured diagnostics, `astra fix` (with `--dry-run`) to apply suggestions, `astra explain <code>` for the error-code catalogue, and an LSP server with quick-fix code actions. `astra init` writes a `.claude/CLAUDE.md` into every new project so that Claude Code and other agents start with the language's conventions. The repository's own `.claude/` directory adds contract documents (AST, diagnostics, effects) and pattern notes used by agents working on the compiler. No MCP server, SKILL.md or AGENTS.md was found.
