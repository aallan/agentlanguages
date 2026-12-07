---
name: Clank
camp: syntactic
spans_camps: [verification]
one_liner: "Terse, strongly typed functional scripting language for agents. Every signature carries an effect row, refinement predicates are checked at compile time by a built-in solver, and affine types track resources on top of a GC. The spec is sized to fit one context window."
url: https://github.com/dalurness/clank
repo: dalurness/clank
paper: null
author: Dallin Urness
implementation_language: Go
compilation_target: Bytecode for a custom stack VM (WASM backend planned, not implemented)
license: MIT
maturity: working_compiler
date_appeared: 2026-03
agent_tooling:
  - "SKILL.md (Agent Skills format), printed or installed to .agents/skills/clank/ by `clank skill install`"
  - "`clank spec` prints the full language spec (~3,500 tokens, project's estimate) for cold-start loading"
  - "`--json` structured output on every CLI command, including diagnostics from `clank check`"
  - "`clank terse` / `clank pretty` lossless conversion between terse canonical and verbose human-review forms"
key_idea: |
  Clank treats token count and spec size as hard design constraints and spends the budget it saves on contracts. Short keywords and 2–6 character stdlib names (`str.len`, `fs.read`, `rx.find`) keep programs dense; a lexical expansion table lets `clank pretty` and `clank terse` convert losslessly between that canonical form and a verbose form for human review. The type system combines three orthogonal mechanisms: Koka-style effect rows on every signature, refinement predicates on numeric types discharged by a built-in QF_LIA micro-solver, and affine types for resources layered over garbage collection rather than a borrow checker.
crossrefs:
  - slug: ilo
    name: ilo
    camp: syntactic
    relation: "Same diagnosis, different budget. Both shorten builtin names to cut token cost; ilo argues each design change against measured token totals, while Clank spends part of the saving on effect rows, refinements and affine types, and keeps a reversible verbose form for human review."
  - slug: mog
    name: Mog
    camp: syntactic
    relation: "Both treat spec size as a design constraint, Mog at 3,200 tokens and Clank at roughly 3,500. Mog is embedded-only with host-granted capabilities and compiles to native via QBE; Clank is a standalone scripting language with a large import-free stdlib, running on its own bytecode VM."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Shared ingredients, different weighting. Both put an effect row on every function and check value contracts statically. Vera makes requires/ensures contracts mandatory and discharges them with Z3 or a runtime fallback; Clank makes refinements optional, restricts them to numeric predicates handled by an in-house linear-arithmetic solver, and leads with density instead."
history:
  - when: "March 2026"
    what: "Initial commit of the reference implementation, originally written in TypeScript."
  - when: "March–April 2026"
    what: "Go rewrite begun on 30 March and made the sole implementation in April, with a VM-only architecture; tagged releases v0.1.0 to v0.2.1 published with prebuilt binaries on 6–7 April."
  - when: "July 2026"
    what: "`clank skill` agent skill, `clank eval --type`, and uniform `--json` envelopes across the CLI added on main."
---

## The thesis.

Clank's README frames the language around the bottlenecks it says agents actually face: "context window pressure, token cost, generation reliability, and cold-start learning", rather than the human readability concerns behind earlier languages. The project's RATIONALE.md works through each decision against those constraints and states the target as a pairing of two things that usually pull apart.

<p class="pullquote">Concatenative-level density with dependent-type-level contracts and a toolchain small enough for an agent to hold in working memory.</p>

The density half places Clank in the syntactic camp: short keywords (`fn`, `let`, `mod`, `pub`), stdlib names of two to six characters, no semicolons, every operator desugared to a function call, and a spec the project estimates at about 3,500 tokens so an agent can read the whole language in one pass. The rationale records that a pure concatenative design was the early favourite and was dropped because, in the project's account, models lose track of implicit stack state; named, typed `let` bindings serve as checkpoints, and `|>` pipelines recover the left-to-right terseness. The contract half pulls toward verification, which is why the entry spans both camps.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="cm"># refinement on a parameter, combined with a branch condition</span>
bounded-pos : (x: <span class="ty">Int</span>{<span class="ct">v &gt; 0 &amp;&amp; v &lt;= 10</span>}) <span class="op">-&gt;</span> <span class="ct">&lt;&gt;</span> <span class="ty">Int</span> = x
<!-- -->
narrow : (x: <span class="ty">Int</span>{<span class="ct">v &gt; 0</span>}) <span class="op">-&gt;</span> <span class="ct">&lt;&gt;</span> <span class="ty">Int</span>
  = <span class="kw">if</span> lte(x, <span class="num">10</span>) <span class="kw">then</span> bounded-pos(x) <span class="kw">else</span> <span class="num">1</span>
<!-- -->
<span class="cm"># a user-defined effect and a handler that resumes it</span>
<span class="kw">effect</span> ask {
  get-value : () <span class="op">-&gt;</span> <span class="ty">Int</span>
}
<!-- -->
compute : () <span class="op">-&gt;</span> <span class="ct">&lt;ask&gt;</span> <span class="ty">Int</span> =
  <span class="kw">let</span> x = get-value()
  x <span class="op">+</span> <span class="num">42</span>
<!-- -->
main : () <span class="op">-&gt;</span> <span class="ct">&lt;io&gt;</span> () =
  <span class="kw">let</span> result = <span class="kw">handle</span> compute() {
    <span class="kw">return</span> x <span class="op">-&gt;</span> x,
    get-value _ <span class="kw">resume</span> k <span class="op">-&gt;</span> k(<span class="num">100</span>)
  }
  print(show(result))</pre>
  </div>
  <p class="caption">Two programs from the repository's test suite (<code>test/phase6/43-refined-param-plus-path-condition.clk</code> and <code>test/phase3/08-handle-resume.clk</code>), shown together. The solver accepts the call to <code>bounded-pos</code> because the parameter refinement and the <code>lte(x, 10)</code> branch condition together imply the callee's predicate. <code>&lt;&gt;</code> marks a pure function; <code>&lt;ask&gt;</code> and <code>&lt;io&gt;</code> are effect rows.</p>
</div>

## Distinctive moves.

- **Three orthogonal contract mechanisms.** RATIONALE.md assigns each a separate job: refinements for value invariants (`Int{> 0}`), effect rows for behaviour (`<>`, `<io>`, `<exn[E]>`, `<async>`, plus user-defined effects with handlers and resumptions), and affine types for resource protocols (`affine type File = File(Int)`). The stated aim is coverage of common contracts while staying decidable and inferable.
- **Refinements without proof terms.** The rationale argues against full dependent types on the grounds that current models are unreliable proof generators. Predicates are restricted to decidable linear arithmetic and checked by a solver written into the type checker (`internal/checker/solver.go`), not an external SMT binary. The SPEC scopes this to numeric types; RATIONALE.md describes a broader QF_UFLIRA target with examples such as `[Rat]{len > 0}`, so the implemented fragment is narrower than the design document.
- **GC plus affine types instead of a borrow checker.** Memory is garbage-collected; only resources are tracked by move semantics. Borrows are scoped to a single call and cannot be stored or returned, which removes lifetime annotations entirely. The rationale cites lifetime syntax and borrow-checker errors as a token cost it wanted to avoid.
- **Two surface forms, one AST.** `clank terse` and `clank pretty` apply a static expansion table (`str.len` ↔ `string.length`, `cat` ↔ `concatenate`) in both directions. The canonical terse form is what agents read and write; the verbose form exists for human review, a split the project credits to K/Q.
- **Stdlib in place of package choice.** `fs`, `json`, `env`, `proc`, `http`, `rx`, `math`, `str`, plus collection, iterator, CSV, date-time, logging, CLI and HTTP-server modules, are available without imports. A package manager with manifest and lockfile exists for GitHub and path dependencies, but the rationale treats the stdlib as the default answer.
- **Density targets stated as targets.** RATIONALE.md aims for 40–60% fewer tokens than Python or TypeScript for equivalent programs. The repository does not publish a benchmark measuring this; it reads as a design goal rather than a result.

## Maturity.

Working compiler. The Go implementation runs a full lexer, parser, desugarer, type checker (Hindley–Milner with affine, refinement, interface and effect checking), bytecode compiler and stack VM, with a phase-by-phase `.clk` test suite alongside Go tests. The first commit landed in March 2026 as a TypeScript reference implementation; a rewrite to Go, begun at the end of March and the sole codebase from April, removed the tree-walking evaluator and FFI. Tagged releases with prebuilt binaries ran from v0.1.0 to v0.2.1 in April 2026, and development on main continued through July 2026. MIT-licensed, almost entirely a single-author project. The ROADMAP lists a WASM backend (pending the WASM GC proposal), package search and publishing, workspace orchestration and self-hosting as not yet implemented.

## Agent tooling.

`clank skill` prints, and `clank skill install` writes, a compact `SKILL.md` in the Agent Skills format to `.agents/skills/clank/` (or `~/.agents/` with `--user`), covering the cold-start commands, the check/run/test loop and syntax essentials. `clank spec` emits the whole specification for loading into context. Every command takes `--json` and returns a single envelope (`{"ok", "diagnostics": [...]}` for `check`), and `clank eval --type` reports a function's inferred type and effects without running it. There is no MCP server, AGENTS.md or CLAUDE.md in the repository. `spec` and `--json` shipped in the April releases; the skill, `eval --type` and the uniform JSON envelopes landed on main in July 2026, after the most recent tagged release, so they currently require a build from source.
