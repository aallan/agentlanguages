---
name: Raptor
camp: verification
spans_camps: [syntactic]
one_liner: "A Perl5 and Raku shaped dynamic language with refinement types, predicate dispatch and runtime behavioural contracts checked on every read and write. Also supports Raku-style grammars, property-based fuzzing, defensive programming, inline TAP tests and literate programming."
url: https://xyzzyapps.github.io/raptor/
repo: xyzzyapps/raptor
paper: https://users.cs.northwestern.edu/~robby/pubs/papers/behavioral-software-contracts.pdf
author: Xyzzy
implementation_language: Go
compilation_target: Native (C11 + AVX2), go, MoarVM bytecode (CompUnit v7), WebAssembly
license: Artistic-2.0
maturity: working_compiler
date_appeared: 2026-08
agent_tooling:
  - "SKILL.md (raptor-language-guide, moarvm-language-development, podlit-literate-programming)"
  - "PodLit manuals (`raptor doc`, `raptor weave` / `tangle` / `stitch`)"
key_idea: |
  Raptor keeps Perl 5's sigils, topic variable, and dense operator set,
  then attaches predicates to values. A `subset` is a refinement type whose
  `where` expression is re-evaluated on every assignment, and the same
  expression language serves `PRE`/`POST`/`INVARIANT` clauses, `PROPERTY`
  fuzzing, and `where`-driven multiple dispatch. There are no classes;
  records are C-ABI `struct`s and methods are UFCS subroutines. The design
  bet is that a dynamic check on every assignment catches state drift that
  a one-time compile-time check misses.
benchmark:
  label: "Raptor benchmarks (C / Perl 5 / Raku)"
  url: https://github.com/xyzzyapps/raptor/blob/main/BENCH.md
history:
  - when: "Aug 2026"
    what: "First commit: the core runtime and the MoarVM-Go engine, with FFI and build support."
  - when: "Oct 2026"
    what: "NQP/QRegex grammar constructs, formal grammar specifications, and documentation land."
  - when: "Nov 2026"
    what: "Goose-style C11 + AVX2 (`--cc`) and superinstruction backends, cookbook/algorithms/todo examples, and macOS arm64/x86_64 zig builds."
---

## The thesis.

Raptor's diagnosis is state drift. An agent writes a guard clause, then mutates the value three lines later; the guard is true when it is checked and false when it matters. Attach the predicate to the variable rather than to a control-flow point. `subset Positive where { $_ > 0 }` is a refinement type, and every assignment to a `Positive` re-evaluates the predicate. The same expression language guards function entry and exit (`PRE`, `POST`, `INVARIANT`), drives `where`-based multiple dispatch, and generates randomised `PROPERTY` cases.

Raptor does not send those predicates to an SMT solver, although it could. It evaluates them continuously in the interpreter and in the native backend, which is a different bet from Vera or Intent: the claim is not that the compiler can prove the predicate, but that the runtime can refuse a value the moment it stops satisfying it. The project traces the idea to Findler's [*Behavioral Software Contracts*](https://users.cs.northwestern.edu/~robby/pubs/papers/behavioral-software-contracts.pdf) and to manifest contracts, where a refinement that cannot be discharged statically becomes a runtime check. The surface is deliberately Perl 5-shaped &mdash; sigils, `$_`, `//`, UFCS &mdash; so the contract machinery sits on a familiar surface. Perl5 was chosen because of its pioneering approaches to testing with TAP and grammar parsing. 

The future of any program should also make the agent output readable, hence POD syntax has been extended to support literate programming. 

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">subset</span> <span class="ty">Positive</span> <span class="kw">where</span> { <span class="sl">$_</span> <span class="op">&gt;</span> <span class="num">0</span> };
<!-- -->
<span class="kw">sub</span> safe_divide(<span class="sl">$a</span>, <span class="sl">$b</span>) {
    <span class="ct">PRE</span>  { <span class="sl">$b</span> <span class="op">!=</span> <span class="num">0</span> }
    <span class="ct">POST</span> { <span class="sl">$_</span> <span class="op">&gt;=</span> <span class="num">0</span> }
    <span class="kw">return</span> <span class="sl">$a</span> <span class="kw">div</span> <span class="sl">$b</span>;
}
<!-- -->
<span class="kw">my</span> <span class="ty">Positive</span> <span class="sl">$n</span> = <span class="num">10</span>;
<span class="sl">$n</span> = <span class="op">-</span><span class="num">1</span>;   <span class="cm"># rejected: the subset predicate runs on assignment</span>
<!-- -->
<span class="ct">PROPERTY</span> <span class="str">"addition commutativity"</span> (<span class="sl">$x</span>, <span class="sl">$y</span>) {
    <span class="kw">return</span> (<span class="sl">$x</span> <span class="op">+</span> <span class="sl">$y</span>) <span class="op">==</span> (<span class="sl">$y</span> <span class="op">+</span> <span class="sl">$x</span>);
}</pre>
  </div>
  <p class="caption">A subset refines a dynamic type, and the predicate is re-evaluated on every assignment: the second assignment is rejected where it happens, not at the next assertion. <code>PRE</code> and <code>POST</code> are function-level contracts, and <code>PROPERTY</code> generates randomised cases against the same expression language.</p>
</div>

## Distinctive moves.

- **Refinement types that run.** `subset Port where { 1 <= $_ <= 65535 }` is a type, not a comment. The interpreter and the native backend check the predicate on every assignment to a variable of that subset, so an invalid value cannot survive a later mutation.
- **Contracts on any variable.** `PRE` and `POST` cover function boundaries; `INVARIANT` and per-variable `where` predicates cover state between calls. There is no separate assertion library and no opt-in macro layer.
- **Predicate dispatch.** `multi sub fib($n where { $n <= 1 })` selects a clause with the same boolean expressions used for refinement and contracts, which keeps one mental model for dispatch and checking.
- **Tests in the source file.** `TEST`, `SUBTEST`, and `PROPERTY` blocks live beside the code, and `raptor test` runs them like `prove`. TAP `plan`/`ok`/`is` are built in.
- **Perl 5 surface, Raku spelling.** Sigils, `$_`, `//`, junctions, `gather`/`take`, heredocs, and UFCS. No `class`, `has`, `bless`, `@ISA`, `wantarray`, or mutating `s///`; records are C-ABI `struct`s and methods are ordinary subroutines called with dot syntax.
- **One grammar, four backends.** gcre loads a single NQP/QRegex grammar; the Go Pratt parser is reached only through `<HOST_stmt>` and `<HOST_expr>` hooks. The same AST runs on a Go superinstruction VM, a native C11 + AVX2 backend, MoarVM CompUnit v7 bytecode, or WebAssembly.
- **Raku-style grammars.** `grammar Point { rule TOP { ... } }` and `Point.parse($s)` are part of the language, not a library, so parsing and writing parsers share a syntax.
- **Literate programming.** PodLit supports weaving, tangling, and reverse-stitching (`raptor weave`/`tangle`/`stitch`), so a specification and its executable source can be the same document.

## Maturity.

Working compiler, Artistic-2.0, first commit 13 August 2026. The tree contains test suites, cookbook/algorithms/todo examples, and `BENCH.md`; November 2026 added macOS arm64/x86_64 builds through `zig cc`. The two entry points are the Go VM and the native C11 backend, with MoarVM and WebAssembly as the other targets. 

## Agent tooling.

Three `SKILL.md` documents ship under `.agents/skills/`: `raptor-language-guide` (language, FFI, WASM, RaptorHP, PodLit), `moarvm-language-development`, and `podlit-literate-programming`. The compiler also ships PodLit manuals (`raptor doc`, `raptor doc 01`) and a `raptor test` harness for inline `TEST`/`PROPERTY` blocks. There is no JSON diagnostic mode, language server, or MCP server in the tree yet.
