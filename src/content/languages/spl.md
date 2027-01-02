---
name: SPL
camp: verification
spans_camps: [syntactic]
one_liner: "Algebraic-subtyping language targeting ESM JavaScript, TypeScript declarations, and WasmGC, with flat binary operators, inferred mockable effects, and optional deductive or bounded SMT verification."
url: https://www.spl-lang.io/
repo: dgawlik/semantic-prompt-language
paper: null
author: Dominik Gawlik
implementation_language: TypeScript
compilation_target: "ESM JavaScript, TypeScript (.d.ts), and native WebAssembly (WasmGC)"
license: Apache-2.0
maturity: working_compiler
date_appeared: "2026-10"
agent_tooling:
  - skills/spl-lang/SKILL.md
  - AGENTS.md
  - grammar/spl_v6.ebnf
  - spl context (live grammar, stdlib, and dependency signatures; --json)
  - spl check (typecheck and offline test loop)
  - spl verify (deductive and bounded SMT verification; --json, --emit-test)
  - spl audit (transitive effect tree and lockfile diff; --json)
  - spl inspect (inferred types and effects; --json)
  - VS Code extension (syntax, snippets, hover, effect completions)
key_idea: |
  SPL v6 combines Algebraic Subtyping (Simple-sub/MLsub biunification),
  strictly finite numbers, safe Option-returning array indexing, explicit
  conversions, and flat binary operators to address common JS and LLM failure
  modes through static checks and runtime guards. Side effects and async lowering
  are inferred transitively and locally mockable in tests, while optional contextual
  contracts, deeply immutable value types, and explicit heap framing are
  discharged by deductive or bounded SMT verification and enforced at module
  and FFI boundaries.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both pair SMT contract verification with runtime enforcement and compile to WebAssembly. Vera makes contracts and effect rows mandatory on every function and removes parameter names via typed De Bruijn slots; SPL v6 keeps named parameters, treats contracts as optional contextual clauses, infers effects automatically, and also compiles to ESM JavaScript with auto-synthesised JS/TS FFI bindings."
  - slug: thermite
    name: Thermite
    camp: verification
    relation: "Both combine deductive proving, bounded checking, and runtime contract enforcement. Thermite makes req, ens, and fx mandatory and records a per-obligation assurance ladder terminating in Lean-checked reconstruction; SPL v6 keeps contracts optional, pairs mutable Burstall-Bornat heap framing with deeply immutable readonly structs, and targets JavaScript and WasmGC rather than native Linux via Rust."
  - slug: sigil
    name: Sigil
    camp: verification
    relation: "Opposite treatment of effects and review artefacts. Sigil requires every function to declare an exact effect set matching the inferred one so humans review the compiler-generated spec; SPL v6 infers effects transitively (including automatic async lowering), denies unmocked effects inside tests unless scoped with with_effects, and exposes transitive effect trees and lockfile diffs through spl audit."
history:
  - when: "Oct 2026"
    what: "First public commits of Semantic Prompt Language (v1), translating natural-language workflows via Lark grammar masking and a TOML capability catalogue."
  - when: "Nov 2026"
    what: "Iterations through v2&ndash;v5 add a playground, debugger, trace editor, and transpilation targets."
  - when: "Jan 2027"
    what: "Clean-slate SPL v6 redesign in TypeScript introducing Algebraic Subtyping, flat binary operators, inferred mockable effects, native WasmGC compilation, pure-SPL standard libraries (yaml, openapi, openai), and hybrid deductive/bounded SMT verification."
---

## The thesis.

SPL began as a workflow translator that mapped natural-language prompts into guarded code, then underwent a clean-slate redesign in v6 as a statically typed language for AI agents and JavaScript/WebAssembly hosts. Its premise centres on removing the ambiguities and runtime traps that trip up both LLMs and JavaScript tooling: implicit coercions, operator-precedence surprises, `undefined`, `NaN`/`Infinity`, unchecked out-of-bounds reads, and ambient side effects.

Rather than forcing every function into a theorem-proving syntax, SPL v6 layers verification onto a sound algebraic-subtyping core. Programs typecheck immediately through `spl check` with zero solver latency; authors and agents can then attach optional contextual contracts (`requires`, `ensures`, `modifies`, `invariant`, `decreases`) and prove them statically via `spl verify` while retaining runtime enforcement at `pub fn`, `extern fn`, `effect`, and reflection boundaries.

## What it looks like.

`examples/12_verified_ledger_app.spl` pairs a deeply immutable `readonly struct` with a mutable `struct` carrying an encapsulated `invariant`, explicit aliasing guards, heap framing, and flat parenthesised binary expressions.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">module</span> verified_ledger_app;
<!-- -->
<span class="kw">pub</span> <span class="kw">readonly</span> <span class="kw">struct</span> <span class="ty">Receipt</span> {
  from_id: <span class="ty">string</span>,
  to_id: <span class="ty">string</span>,
  amount: <span class="ty">bigint</span>,
  fee: <span class="ty">bigint</span>,
  <span class="ct">invariant</span> (self.amount <span class="op">&gt;</span> <span class="num">0n</span>) <span class="kw">and</span> (self.fee <span class="op">&gt;=</span> <span class="num">0n</span>),
}
<!-- -->
<span class="kw">pub</span> <span class="kw">struct</span> <span class="ty">Account</span> {
  id: <span class="ty">string</span>,
  balance: <span class="ty">bigint</span>,
  <span class="ct">invariant</span> self.balance <span class="op">&gt;=</span> <span class="num">0n</span>,
}
<!-- -->
<span class="kw">pub</span> <span class="kw">fn</span> transfer(from: <span class="ty">Account</span>, to: <span class="ty">Account</span>, amt: <span class="ty">bigint</span>) <span class="op">-&gt;</span> <span class="ty">Receipt</span>
  <span class="ct">requires</span> (amt <span class="op">&gt;</span> <span class="num">0n</span>) <span class="kw">and</span> (from.balance <span class="op">&gt;=</span> amt) <span class="kw">and</span> (<span class="op">!</span>ref_eq(from, to))
  <span class="ct">modifies</span> from, to
  <span class="ct">ensures</span> from.balance <span class="op">==</span> (<span class="ct">old</span>(from.balance) <span class="op">-</span> amt)
  <span class="ct">ensures</span> to.balance <span class="op">==</span> (<span class="ct">old</span>(to.balance) <span class="op">+</span> amt)
  <span class="ct">ensures</span> (from.balance <span class="op">+</span> to.balance) <span class="op">==</span> (<span class="ct">old</span>(from.balance) <span class="op">+</span> <span class="ct">old</span>(to.balance))
  <span class="ct">ensures</span> result.amount <span class="op">==</span> amt
{
  from.debit(amt);
  to.credit(amt);
  <span class="ty">Receipt</span> { from_id: from.id, to_id: to.id, amount: amt, fee: <span class="num">0n</span> }
}</pre>
  </div>
  <p class="caption">Excerpt from <code>examples/12_verified_ledger_app.spl</code> (with <code>Account::debit</code> and <code>Account::credit</code> defined in an <code>impl Account</code> block). Mixing distinct binary operators without parentheses fails at parse time, <code>Account.balance</code> becomes read-only outside <code>impl Account</code> because of its <code>invariant</code>, and <code>!ref_eq(from, to)</code> rules out self-transfer aliasing during <code>spl verify</code>.</p>
</div>

## Distinctive moves.

- **Algebraic subtyping with closed runtime invariants.** Type inference uses Simple-sub/MLsub biunification over a lattice bounded by `Object` and `Never`, combining nominal `struct`s, structural row-polymorphic records (covariant `readonly` reads, invariant `mut` writes), invariant `Array[T]`, covariant `ReadonlyArray[T]`, nominal ADTs (`enum`) with exhaustive `match`, and uniform trait-dictionary dispatch. Values cannot leak JS `undefined`; `number` rejects `NaN` and `±Infinity`, normalises `-0` to `0`, and traps on division by zero unless `.checked_*` helpers are used; `arr[i]` returns `Option[T]`; all type conversions go explicitly through `From`/`To` or `TryFrom`/`TryTo`.
- **Flat binary operators (Pony/Pyret rule).** Mixing two distinct binary operators (`1 + 2 * 3`, `a + b == c`, `x < 10 and y > 0`) or chaining comparisons (`a < b < c`) without explicit parentheses triggers a compile-time error (`E_FLAT_OP`). Repeated associative operators (`a + b + c`, `x |> f() |> g()`) chain left-to-right.
- **Inferred mockable effects and auto-async.** Core effects (`fs`, `net`, `proc`, `env`, `clock`, `rand`, `io`, `ffi`, `ffi_async`) and custom `[async] effect` traits propagate transitively up the call graph, with automatic `async` lowering and dual sync/`$async` higher-order function companions. Inside `test` blocks, all effects are denied by default and must be locally mocked via `with_effects { ... } { ... }`. `spl audit` inspects transitive effects across packages and diffs them against `spl.lock`.
- **Hybrid deductive and bounded SMT verification.** Contextual clauses (`requires`, `ensures`, `modifies`, `invariant`, `decreases`, `old()`, bounded `forall`/`exists`) carry no reserved-keyword breakage. Deeply immutable `readonly struct` and `ReadonlyArray[T]` values map to pure algebraic SMT datatypes, while mutable structs use an explicit Burstall-Bornat heap model with `ref_eq` aliasing checks and two-tier numerics (Safe-Int plus bit-precise IEEE-754 `QF_FP`). `spl verify` supports deductive proofs and `--mode bounded` counterexample search (`--emit-test` generates regression tests) over external `z3`/`cvc5` or a zero-dependency built-in fallback solver, and runtime checks guard module and FFI boundaries on both JS and WasmGC.
- **JS/TS interop and native WasmGC parity.** The compiler has zero runtime npm dependencies and emits ESM JavaScript, `.d.ts` declarations, and `.effects.json` manifests by default, or native unflagged WebAssembly 3.0 + WasmGC binaries (`--target wasm-gc`) via a typed WasmIR and custom binary encoder. Packages configured in `spl.toml` resolve local directories, GitHub repositories, or hardened `.zip` archives (with zip-slip, symlink, and zip-bomb checks), and auto-synthesise `FromJs`/`ToJs` FFI bindings for JS/TS dependencies directly from `.d.ts`/`.ts`/`.js` exports.

## Maturity.

As of January 2027, SPL v6 (`6.0.0` in `package.json`, with no git tags yet) ships a working TypeScript compiler, package linker, effect auditor, ESM JS backend, native WasmGC backend, and SMT verification pipeline with zero runtime npm dependencies. The test suite runs 124 automated tests covering the lexer, parser, algebraic-subtyping checker, soundness stress cases, JS/TS FFI binding, hardened zip packaging, reflection and `materialize[T]()`, SMT contracts and verification stress cases, VS Code packaging, and bit-for-bit JS/WasmGC parity across all 13 core examples and the procedural `examples/lunar` shader.

Three pure-SPL standard library packages ship in-tree (`std/yaml`, `std/openapi`, and `std/openai`), alongside 13 progressive `.spl` examples — including a passing verified ledger (`12_verified_ledger_app.spl`) and a deliberately buggy ledger (`13_unverified_buggy_ledger.spl`) that yields four SMT counterexamples covering self-transfer aliasing, division by zero, frame violations, and IEEE-754 `0.1 + 0.2 != 0.3` — plus three multi-module applications (`examples/wasm-game`, `examples/lunar`, and `examples/agent`). A Next.js documentation site with a browser playground lives under `docs/`, and a `.vsix`-packaged VS Code extension lives under `vscode-spl/`. Full deductive and floating-point proofs beyond the built-in solver's decidable fragment require an external `z3` or `cvc5` binary on `PATH`, and `assume()` hypotheses remain audited rather than proved.

## Agent tooling.

SPL v6 bundles an agent authoring skill (`skills/spl-lang/SKILL.md`), repository-level specification workflow instructions (`AGENTS.md`), and an ISO/IEC 14977-style grammar (`grammar/spl_v6.ebnf`). Before writing code in a package, an agent runs `spl context [path]` (`--deps-only`, `--json`, `--max-bytes`) to collect the grammar, typing invariants, standard library summary, and live resolved SPL and auto-bound JS/TS dependency signatures in one step.

After editing, the verification loop splits across three CLI gates: `spl check` links dependencies, typechecks, and runs offline unit tests under denied-by-default effects; `spl verify` discharges formal contracts or emits concrete counterexamples and generated tests (`--json`, `--emit-smt`, `--emit-test`, `--strict`); and `spl audit --diff` (`--json`, `--deny <effect>`) reports transitive effects and assumptions against `spl.lock`. `spl inspect --json` exposes inferred types and effect sets directly, and `vscode-spl/` provides TextMate highlighting, snippets, hover hints, and dot-triggered effect completions.
