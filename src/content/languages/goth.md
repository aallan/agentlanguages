---
name: Goth
camp: syntactic
spans_camps: [verification]
one_liner: "Dense Unicode operator syntax with De Bruijn indices in place of variable names. Box-drawn function declarations carry runtime-checked pre- and postconditions. Shape-indexed tensor types, first-class uncertainty values, and a JSON AST that round-trips with the text form."
url: https://github.com/sigilante/goth
repo: sigilante/goth
paper: null
author: Sigilante
implementation_language: Rust
compilation_target: Tree-walking interpreter (canonical); LLVM and MLIR backends present in the tree but shelved
license: MIT
maturity: early_implementation
date_appeared: 2026-01
agent_tooling:
  - LLM_SPEC.md (compact reference for code generation)
  - CLAUDE-SKILLS.md
  - JSON AST input and output (--to-json, --from-json, --render)
  - ASCII spellings for most operators
  - HTTP evaluation server (REST API)
  - Jupyter kernel
key_idea: |
  Treats token density and binding structure as the levers for model accuracy.
  Common operations are single Unicode glyphs (↦ map, ▸ filter, ⌿ fold, Σ sum,
  ⊗ zip), variables are De Bruijn indices (₀, ₁, ₂) rather than names, and
  each function is a box-drawn declaration whose signature, preconditions (⊢)
  and postconditions (⊨) sit on the lines above the body. The design notes
  treat the AST as the canonical program and the text as one serialisation of
  it, so the interpreter reads and writes either form.
crossrefs:
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same binding decision, different weight on proof. Both drop parameter names for De Bruijn indices, Goth from January 2026 and Vera from February; Vera types its slots (<code>@Int.0</code>) where Goth uses bare subscripts (<code>₀</code>). Vera makes contracts mandatory and discharges them with Z3, while Goth's contracts are optional and checked only at run time."
  - slug: tacit
    name: Tacit
    camp: syntactic
    relation: "Both make the AST the source of truth and the text a rendering of it. Tacit pins the text down byte-exactly and content-addresses definitions by hash; Goth offers JSON as an alternative authoring format and leaves the text form free. In Goth's own benchmark, Grok Expert wrote the JSON form less reliably than the text."
  - slug: llmlang
    name: LLMLang
    camp: syntactic
    relation: "Same camp, opposite alphabet. Both pair De Bruijn indices with single-character operators, but LLMLang keeps to ASCII and a prefix-arity AST, while Goth uses Unicode glyphs from APL and mathematics and supplies ASCII spellings as a fallback."
history:
  - when: "Jan 2026"
    what: "Language, tree-walking interpreter and first type checker written 16&ndash;18 Jan; LLVM compiler work followed over the next two days."
  - when: "Jan 2026"
    what: "The changelog records the first public release and a type-checker and safety release, both dated 31 Jan, adding uncertainty propagation and a module system with a standard library."
  - when: "Feb 2026"
    what: "Complex numbers, quaternions, linear algebra and a JSON module joined the standard library; the last commit to date is 2 Feb."
benchmark:
  label: Goth LLM benchmark
  url: https://github.com/sigilante/goth/tree/master/benchmark
---

## The thesis.

Goth starts from a list of what costs a language model accuracy: boilerplate that spends tokens, implicit state that has to be simulated, delimiters that match across hundreds of lines, inconsistent naming, and specifications kept apart from implementations. Its answer is a small functional language that designs out several of these. Operators are single glyphs, names give way to De Bruijn indices, and a function's signature, contracts and body share one visual block. The design notes acknowledge APL and Plankalkül as ancestors, and credit a working session with Claude for much of the design.

<p class="pullquote">There are not separate test files. The contracts are the function.</p>

The binding decision is the most distinctive one. Inside a function, `₀` is the most recent binding and `₁` the one before it, and every `let` or lambda shifts the outer indices by one. A parameter has no name to forget or confuse. In exchange, the model has to track depth. The benchmark diagnostics give a section to index confusion in nested lambdas, although the project's assessment puts index errors at under a tenth of failures.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">╭─</span> factContract : <span class="ty">I64</span> <span class="op">→</span> <span class="ty">I64</span>
<span class="kw">│</span>  <span class="ct">⊢</span> <span class="sl">₀</span> <span class="op">&gt;=</span> <span class="num">0</span>
<span class="kw">│</span>  <span class="ct">⊨</span> <span class="sl">₀</span> <span class="op">&gt;=</span> <span class="num">1</span>
<span class="kw">╰─</span> <span class="kw">if</span> <span class="sl">₀</span> <span class="op">&lt;</span> <span class="num">2</span> <span class="kw">then</span> <span class="num">1</span> <span class="kw">else</span> <span class="sl">₀</span> <span class="op">×</span> factContract (<span class="sl">₀</span> <span class="op">-</span> <span class="num">1</span>)</pre>
  </div>
  <p class="caption">From the repository's <code>examples/contracts/</code>. The box's top line is the signature, the middle lines are the precondition (<code>⊢</code>) and postcondition (<code>⊨</code>), and the bottom line is the body. In the precondition <code>₀</code> is the argument; in the postcondition it is the result, and the argument moves to <code>₁</code>. A call with <code>-1</code> stops with <code>Precondition violated</code> before the body runs.</p>
</div>

Other constructs are equally short. `Σ [1, 2, 3]` sums a vector, `xs ↦ λ→ ₀ × 2` maps over one, and a type such as `[n]F64 → [n]F64 → F64` records tensor shape in the signature. Measured values are first-class: `(3.0 ± 0.1) + (4.0 ± 0.2)` evaluates to `7±0.2236…`, and the uncertainty propagates through arithmetic and the standard maths functions.

## Distinctive moves.

- **ASCII spellings.** Most glyphs have an ASCII form: `\->` for `λ→`, `-:` for `↦`, `|>_` for `▸`, `*:` for `⊗`, and the box itself as `/-`, `|_` and `_/`. This makes the language writable on an ASCII keyboard, at some cost to the density argument. Some spellings in the reference documents do not match the lexer; the documented `|>` for filter, for instance, parses as a different operator.
- **Shape-indexed tensor types and uncertainty values.** Array types carry their dimensions (`[m n]F64`), and `±` values carry their error through arithmetic and the standard maths functions. All integer types are 128-bit at run time.
- **Contracts in the declaration, checked at run time.** Pre- and postconditions are optional, and the interpreter checks them on every call. A violation reports which numbered condition failed but not its text, and a postcondition disables tail-call optimisation for that function.
- **AST as the canonical form.** `goth --to-json` serialises a program's AST and `goth --from-json … --render` turns JSON back into Goth text, contracts included, so a model can write either. The agent guide promotes the JSON route; the project's benchmark, below, found it the weaker of the two for the one model tested both ways.

## Maturity.

Goth is a small experiment, written mostly in the second half of January 2026, with the last commit on 2 February. The changelog's two releases are both dated 31 January. February added complex numbers, quaternions, linear algebra and a JSON module to the standard library.

The canonical implementation is a tree-walking interpreter. A type checker exists but runs only when asked (`goth -c`). Refinement predicates are parsed and only partly checked, and effect annotations (`◇io`, `◇rand`) are parsed and stored but not enforced; the effect-system roadmap calls enforcement aspirational. Contracts are checked at run time, and static proof through Z3 is planned but not started. The design notes describe a statically typed language whose contracts generate tests automatically; the implementation does not yet do either. The LLVM and MLIR compiler crates remain in the tree, but the CLI's `Cargo.toml` comments them out, with the `gothic` compiler binary, as shelved. The README and an older status document still describe a working compiler.

The project publishes a benchmark of generation tasks in categories such as recursion, higher-order functions, contracts and uncertainty, with a blind-test protocol in which the model sees only the language documentation. The runs date from late January, against an earlier build. Grok Expert passed 31 of 48 programs written as Goth text (64%) and 24 of the same 48 written as JSON ASTs (50%). Two Devstral versions, writing text, passed 0 of 8 and 8 of 17. A pass means the program parsed and ran under the harness, and several passes returned unapplied functions rather than checked results. The project's assessment document attributes most failures to operator and builtin spelling, such as `mod` for `%` or `==` for `=`, and both of those spellings work in the current build.

## Agent tooling.

`LLM_SPEC.md` at the repository root is a compact reference for code generation, covering De Bruijn rules, types, operators, uncertainty propagation and a list of common mistakes. `docs/CLAUDE-SKILLS.md` is a longer guide to the AST-first workflow, with installation commands for prebuilt binaries. The CLI accepts and emits JSON ASTs (`--to-json`, `--from-json`, `--render`, `--compact`). A separate `goth-server` crate exposes parsing, evaluation and type checking over an HTTP REST API, and a Jupyter kernel and a VS Code extension ship in the repository. The benchmark directory carries per-model diagnostic write-ups alongside the blind-test protocol.
