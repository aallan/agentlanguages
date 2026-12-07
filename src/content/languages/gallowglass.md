---
name: Gallowglass
camp: syntactic
spans_camps: [verification]
one_liner: "Statically typed functional language for the PLAN graph-reduction VM, with effect rows in signatures, naming classes enforced by the lexer, contract clauses that carry a declared proof status, and Glass IR, a re-parseable view of the elaborated program."
url: https://github.com/sigilante/gallowglass
repo: sigilante/gallowglass
paper: null
author: Sigilante
implementation_language: Python (bootstrap compiler); Gallowglass (self-hosting compiler)
compilation_target: PLAN, emitted as Plan Assembler text and run on the Reaver runtime
license: MIT
maturity: working_compiler
date_appeared: 2026-03
agent_tooling:
  - CLAUDE.md
  - LLM-context phrasebook (doc/phrasebook.md)
  - MCP server (compile, type inference, effect-row explanation, token-budgeted Glass IR context)
  - Glass IR (round-trip-verified elaborated output)
  - Jupyter kernel
  - file:line:col diagnostics with source locations
key_idea: |
  Gallowglass weights two goals equally: a model should write it correctly,
  and a model should reason accurately about what it wrote. For the first, it
  constrains each token locally: the lexer enforces naming classes, every
  operator has one canonical Unicode form, and effects appear in signatures.
  For the second, it provides Glass IR, a textual view of the program after
  elaboration that makes typeclass dictionaries explicit arguments, shows
  compiler-introduced pins with their content hashes, and must re-parse to the
  same PLAN output.
crossrefs:
  - slug: tacit
    name: Tacit
    camp: syntactic
    relation: "Both content-address with BLAKE3 and both put effects in signatures, but they hash different things. Tacit hashes the canonical text of a definition's AST; Gallowglass hashes the compiled PLAN pin, so identity follows the reduced code rather than the source. Tacit makes the AST the source of truth; Gallowglass keeps conventional source and adds Glass IR as a second, elaborated view."
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Both use row-polymorphic effect types. AILANG treats effects as capabilities granted or refused per run at the CLI; Gallowglass treats them as algebraic effects discharged by <code>handle</code> blocks in the program, with <code>Abort</code> kept out of every row as unhandleable by design."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same instinct about contracts, different stage of delivery. Vera discharges every obligation with Z3 or a compiled runtime check; Gallowglass contract clauses carry a declared status (<code>Proven</code>, <code>Deferred(NoSolver)</code>) that is parsed and carried into Glass IR but not yet checked by any solver. Both treat a contract as something statable from the specification alone."
history:
  - when: "Mar 2026"
    what: "Repository opens with the specification and design rationale. The Python bootstrap compiler, Glass IR emission and the first self-hosting compiler source follow within the week."
  - when: "Apr 2026"
    what: "Migration from the xocore PLAN VM to the canonical three-opcode ABI and the Reaver runtime, with a differential test harness against Reaver in CI."
  - when: "May 2026"
    what: "MCP server (1 May), Jupyter kernel (7 May) and the LLM-context phrasebook (8 May) ship. Four release candidates lead to the v1.0.0 release on 18 May. The project reports that the self-hosting compiler, run under Reaver, compiles its own source byte-identically to the Python bootstrap."
  - when: "Jun 2026"
    what: "The roadmap marks 1.0 complete, with every self-host test passing."
---

## The thesis.

Gallowglass starts from the claim that a language for models has two jobs. A model must be able to *write* the language correctly, which favours high local constraint: at any token there should be few legal continuations, and those few should be obvious. A model must also be able to *reason* about the code it reads, which favours purity by default, effects stated in the type, and a way to see what the compiler did with the source rather than guess at it.

<p class="pullquote">A contract is suspicious if it could only be written by someone who had already read the implementation.</p>

That sentence is the first of the project's design principles, which its documentation calls "gospel". Contracts are meant to be statements derived from the mathematical specification, and tests are derived from contracts, never the reverse. A related rule separates representation by audience: `Show` is for users, `Debug` for developers and `Serialize` for machines. `Show` and `Debug` are distinct prelude typeclasses; `Serialize` is specified but not yet in the prelude.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">eff</span> <span class="ty">Counter</span> { tick : <span class="ty">Nat</span> <span class="op">→</span> <span class="ty">Nat</span> }
<span class="cm">-- effects appear in the signature as an open row</span>
<span class="kw">let</span> bump_twice : <span class="ty">Nat</span> <span class="op">→</span> {<span class="ty">Counter</span> | r} <span class="ty">Nat</span>
  | <span class="ct">post</span> <span class="ct">Deferred(NoSolver)</span> (result <span class="op">≥</span> nn)
  = <span class="kw">λ</span> nn <span class="op">→</span> mm <span class="op">←</span> tick nn <span class="kw">in</span> tick mm
<span class="cm">-- the handler discharges Counter; the result is pure</span>
<span class="kw">let</span> answer = <span class="kw">handle</span> (bump_twice <span class="num">40</span>) {
  | <span class="kw">return</span> xx  <span class="op">→</span> xx
  | tick vv kk <span class="op">→</span> kk (vv + <span class="num">1</span>)
}</pre>
  </div>
  <p class="caption">The specification sits above <code>=</code> and the implementation below it. The <code>post</code> clause records its status, <code>Deferred(NoSolver)</code>, rather than claiming a proof; the bootstrap compiler parses it and carries it into Glass IR as a comment but does not check it. The handler resumes each <code>tick</code> with its argument plus one, so <code>answer</code> evaluates to 42. Binders are two letters by the project's convention, since the lexer reads a single lowercase letter as a type or row variable.</p>
</div>

## Distinctive moves.

- **Naming classes enforced at the lexer.** `snake_case` for values, `PascalCase` for types and effects, `a`–`q` for type variables, `r`–`z` for row variables. A single lowercase letter cannot name a top-level `let`, a `where` binding or a `do` binder, so `let p = 5` is a parse error and `let pp = 5` is the idiom. Lambda parameters, pattern binders and `let … in` locals accept single letters.
- **One canonical form per operator.** ASCII spellings (`->`, `\`) are accepted and normalised to Unicode (`→`, `λ`) at the lexer, so nothing downstream, Glass IR included, sees two spellings of one operator.
- **Glass IR.** A textual rendering of the elaborated program, with dictionary arguments, pin hashes and contract statuses made explicit. A Glass IR fragment must re-parse to the same PLAN output, and the test suite checks that round trip.
- **Content-addressed pins.** PLAN's `Pin` constructor marks a node of the code DAG, and Gallowglass identifies pins by their BLAKE3-256 hash; without the `blake3` package installed the bootstrap falls back to SHA-256 with a warning, and the identities are then not spec-compliant. Modules load by pin. Programmers can introduce pins directly (`@result = …`) for values computed once and shared. Mutually recursive definitions (strongly connected components of the call graph) are ordered lexicographically by name, so the same source yields the same pin identities.
- **Abort outside the effect system.** `Abort` is specified as unhandleable: it never appears in an effect row and propagates to the VM's supervisor. `External` marks calls that cross the VM boundary and is specified as mandatory in the row of any function that makes one. Neither rule is enforced yet; see Maturity.
- **A small, type-erased target.** PLAN has four constructors (Pin, Law, App, Nat) and three opcodes. All Gallowglass types are erased; type errors are purely a compile-time concern.

## Maturity.

The project released v1.0.0 in May 2026, but the label describes the pipeline more than the type discipline, and the gap matters for an agent author. The Python bootstrap compiles a *restricted dialect*. It provides Hindley–Milner inference, single-parameter typeclasses with constrained instances, exhaustiveness and redundancy checking for pattern matches, row unification for annotated effect rows, and `handle` blocks with continuations.

Closed effect rows are enforced, so a function annotated `Nat → {} Nat` cannot perform an effect, but an annotation without a row is not treated as pure: a function annotated `Nat → Nat` that calls an effect operation is accepted. The `Abort` and `External` rules above are specified but unenforced. The project keeps a strict expected-failure test for each, so the suite fails when enforcement lands, until someone removes the marker. Contract clauses are parsed and rendered but not checked. Refinement types are parsed, but the type checker keeps only the base type and discards the predicate.

The self-hosting compiler is a single Gallowglass source of about 10,500 lines. It does no type checking and trusts well-typed input. The project reports that, run on Reaver, it compiles its own source to output byte-identical to the Python bootstrap's. The check is a fixed-point test that takes 45 to 65 minutes under Reaver. It runs in its own CI workflow, weekly, on demand, and whenever the compiler's inputs change, while the main CI checks byte-identity on a smaller set of self-host fixtures.

The core prelude holds 112 definitions across eight modules. Reaver, the canonical PLAN runtime, is a Haskell implementation that the project pins in `vendor.lock` and fetches into a gitignored `vendor/`; the Reaver test tier skips when the runtime is not installed. A Python evaluator serves ordinary development but reaches Python's recursion limit on deep recursion. The project defers the fix, native jets, to a release after 1.0.

## Agent tooling.

`CLAUDE.md` gives an agent the design principles, the invariants that must never be violated and a log of recurring code-generation pitfalls with their regression tests. `doc/phrasebook.md` is a dense reference written to be pasted into a model's context: the smallest example of each feature, its inferred type, and the pitfall that goes with it. An MCP server exposes six tools over stdio (`compile_snippet`, `infer_type`, `explain_effect_row`, `render_fragment`, `lookup_fragment` and `get_context`). `get_context` bundles Glass IR for a set of names within a token budget. A REPL offers a `:glass` command for the same view. The project requires every user-facing diagnostic to carry a source location and print as `file:line:col: error: <message>`. Diagnostics are plain text only. A Jupyter kernel evaluates cells in-process and renders values by type, recovering constructor names from compile-time tables.
