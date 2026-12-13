---
name: Term
camp: verification
spans_camps: [syntactic]
one_liner: "A self-hosted indentation-tree language compiling to TypeScript, Rust, Swift, and Kotlin, pairing minimal human-and-agent syntax with optional build-time proofs and speculative edit previews."
url: https://term.surf
repo: cluesurf/term
paper: null
author: "Lance Pollard / ClueSurf"
implementation_language: "Term (self-hosted, with TypeScript bootstrap tooling)"
compilation_target: "TypeScript, Rust, Swift, and Kotlin"
license: Apache-2.0
maturity: working_compiler
date_appeared: "2026-06"
agent_tooling: ["AGENTS.md", "term teach --print", "JSON diagnostics", "MCP server", "term show grammar"]
key_idea: |
  Term uses a uniform indentation tree (closer to readable tree-assembly than C-family punctuation) across general code, declarative dialects, and proof annotations. Projects can add build-time assertions and theorems selectively without annotating every function. Verified assertions and theorems erase before code generation, while an interval and relational analysis removes proven runtime overflow, bounds, and bounded division checks across four target languages. On top of that base, the toolchain ships agent-facing tools including a single-file authoring spec, grammar export, capability sandboxing, and speculative edit previews.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both combine explicit assertions with compiler-inferred obligations for indexing and division, and both expose speculative edit previews (Vera via LSP proof-delta methods such as vera/speculativeEdit, Term via stdio MCP term_speculate). Vera requires specification blocks on every function and uses typed slot references instead of variable names. Term keeps assertions optional, keeps variable names, compiles to four target languages, and adds SHA-256 hash-guarded declaration patches."
  - slug: lom
    name: Lom
    camp: verification
    relation: "Both expose structured feedback and grade possible repairs. Lom centers its benchmark on error recovery. Term also reports what a proposed edit does to a declaration's signature and compile-time proof obligations."
  - slug: axis
    name: Axis
    camp: syntactic
    relation: "Both use indentation-based syntax and expose grammar information for constrained generation. Axis targets small models writing backend APIs with a 12-construct LL(1) grammar and per-state logit masks. Term is a general-purpose multi-target language whose tree syntax spans multiple dialects and pairs code-dialect grammar export with speculative edit previews and declaration-level patching."
---

## The thesis.

Term started from a human-first goal: keep syntax as close to readable tree-assembly as possible, with minimal punctuation so code is practical to write by hand and approachable to people who do not write code daily, without giving up expressive power.

Its uniform indentation-tree syntax and concise defaults were then extended alongside opt-in verification, read-only specification locks, capability sandboxing, and toolchain-backed MCP editing tools so coding agents and humans can author and verify one shared source without a separate machine-only notation.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">task</span> safe-divide
  <span class="kw">take</span> numerator, <span class="kw">like</span> <span class="ty">number</span>
  <span class="kw">take</span> denominator, <span class="kw">like</span> <span class="ty">number</span>
  <span class="ct">have</span> is-above(denominator, <span class="num">0</span>)
  <span class="kw">like</span> <span class="ty">number</span>
  <span class="kw">back</span> divide(numerator, denominator)</pre>
  </div>
  <p class="caption">A caller must establish a positive denominator. A negative denominator avoids division by zero, yet still violates this precondition.</p>
</div>

Nesting occurs through 2-space indentation, with spaces nesting terms inline and commas separating sibling items on a single line. A dialect interprets the resulting tree. The minimal syntax avoids nested brackets and punctuation noise, though models still have to learn where a closed call stops nesting and when to use a comma versus indentation.

## Distinctive moves.

One minimal tree syntax covers general-purpose code, indented unquoted text blocks, inline and block math literals with tree-sitter syntax highlighting, and built-in declarative dialects for CLIs, HTTP routes, UI views, typed CSS styles, and templates. Projects can also define custom declarative grammars to parse arbitrary text formats or custom tree DSLs, while compiling to TypeScript, Rust, Swift, and Kotlin rather than locking into a custom runtime.

The type system draws on Quantitative Type Theory to track how often a value can be used at runtime across all four targets before code generation: zero uses for proof-only values (erased at build time and checked so they never leak into runtime code), single-use ownership (at-most-once or opt-in must-use-once, propagating through non-shared generic containers and one-shot closures), and unrestricted reuse for normal values by default.

Verification is opt-in rather than mandatory on every function. Preconditions, postconditions, loop invariants, termination measures, and theorems (with optional Lean 4 export) erase before code generation. Separately, a backend-agnostic pass uses preconditions, loop invariants, inline assertions, and intraprocedural control-flow interval and relational bounds within `±(2^53 - 1)` to remove runtime overflow, bounds, and bounded-quotient zero-divisor checks across all four targets.

Term's verification example separates executable specifications, laws, and proposed proofs into three files so a project can assign the proof file to an agent while keeping specifications and laws under a read-only specification lock. Effects and capabilities are declared explicitly for sandboxed, replayable runs.

## Maturity.

Term is self-hosted (with TypeScript bootstrap tooling) and compiles to four source languages currently: TypeScript, Rust, Swift, and Kotlin. Its own command-line executable is built through the Rust target.

The target matters for arithmetic. The TypeScript backend has a smaller exact integer range (`±(2^53 - 1)`) than the native 64-bit integer targets, which affects portable boundary tests. Proofs reason over unbounded mathematical integers, while runtime arithmetic halts on overflow at those target bounds.

## Agent tooling.

The toolchain prints a single-file authoring guide with `term teach --print` and topic slices for focused lookups, and `term show grammar` exports the `code` dialect grammar (with GBNF approximating indentation nesting). `term check --fix --format json` emits structured JSON diagnostics and applies static `sure` fixes, while MCP `term_fix` grades candidate repairs across safety tiers and by default restricts automatic application to compiler-rechecked `sure` fixes (refusing behavioral rewrites by default and proof waivers unconditionally).

The stdio MCP server exposes `term_context`, `term_speculate`, and `term_patch` alongside checking, proving, formatting, and testing tools. A speculation preview compiles the edited file and its imports on the Node target without modifying project source files, reporting changes to diagnostics, compile-time proof obligations (excluding external Lean 4 export and spec-lock checks, and marked unknown or uncomputed if compilation fails), signatures, and single-file capabilities, while reporting reverse dependents as uncomputed and other targets as unknown.

`term_patch` scopes replacement to a single top-level declaration using a SHA-256 hash of the read slice, checks that neighboring declarations stay untouched, and refuses disk writes when type checking the patched file against its imports on the Node target fails. The caller still has to decide whether the proposed behavior was intended and run project-wide checks and tests.
