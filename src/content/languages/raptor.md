---
name: Raptor
camp: verification
spans_camps: [syntactic]
one_liner: "A Perl 5-shaped subset of Raku built for code written by LLMs, with refinement types, predicate dispatch, and runtime contracts checked on every assignment and mutation. Also ships Raku-style grammars, property-based fuzzing, inline TAP tests, and literate programming."
url: https://xyzzyapps.github.io/raptor/
repo: xyzzyapps/raptor
paper: null
author: Xyzzy
implementation_language: Go
compilation_target: "Go superinstruction VM (default); native C11 + AVX2 via gcc, clang or zig cc; MoarVM CompUnit v7 bytecode; interpreter builds to WebAssembly"
license: Artistic-2.0
maturity: working_compiler
date_appeared: "2026-08"
agent_tooling:
  - "SKILL.md (raptor-language-guide, podlit-literate-programming)"
  - "PodLit manuals (`raptor doc`, `raptor weave` / `tangle` / `stitch`)"
key_idea: |
  Raptor is a Perl 5-shaped subset of Raku that its README says is engineered
  for code written by LLMs. It keeps Perl 5's sigils, topic variable, and dense operator set,
  then attaches predicates to values. A `subset` is a refinement type whose
  `where` expression is re-evaluated on every assignment, and the same
  expression language serves `PRE`/`POST`/`INVARIANT` clauses, `PROPERTY`
  fuzzing, and `where`-driven multiple dispatch. There are no classes;
  records are C-ABI `struct`s and methods are UFCS subroutines. The design
  rests on the claim that a dynamic check on every assignment catches state drift that
  a one-time compile-time check misses.
benchmark:
  label: "Raptor benchmarks (C / Perl 5 / Raku)"
  url: https://github.com/xyzzyapps/raptor/blob/master/BENCH.md
history:
  - when: "Aug 2026"
    what: "First commit: the core runtime and the MoarVM-Go engine, with FFI and build support."
  - when: "Oct 2026"
    what: "NQP/QRegex grammar constructs, formal grammar specifications, and documentation land."
  - when: "Nov 2026"
    what: "Goose-style C11 + AVX2 (`--cc`) and superinstruction backends, cookbook/algorithms/todo examples, and macOS arm64/x86_64 zig builds."
---

## The thesis.

Raptor is a Perl 5-shaped subset of Raku that its README describes as [engineered for the Post-LLM paradigm](https://github.com/xyzzyapps/raptor#readme). The argument has two parts. Perl's sigils and dense operators keep programs short in a model's context window, and code that an LLM generates quickly needs checks that run where a value changes.

The diagnosis is state drift. An agent writes a guard clause, then mutates the value three lines later; the guard is true when it is checked and false when it matters. Raptor attaches the predicate to the variable rather than to a control-flow point. `subset Positive where { $_ > 0 }` is a refinement type, and every assignment to a `Positive` re-evaluates the predicate. The same expression language guards function entry and exit (`PRE`, `POST`, `INVARIANT`), drives `where`-based multiple dispatch, and generates randomised `PROPERTY` cases.

Raptor does not send those predicates to an SMT solver. It evaluates them at runtime in the interpreter and in the native backend, which is a different approach from Vera or Intent: the claim is not that the compiler can prove the predicate, but that the runtime can refuse a value the moment it stops satisfying it. The README cites Robert Bruce Findler's 2002 thesis, [*Behavioral Software Contracts*](https://users.cs.northwestern.edu/~robby/pubs/papers/behavioral-software-contracts.pdf), and work on refinement and liquid types as the foundations of the idea.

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
- **One grammar, three backends.** gcre loads a single NQP/QRegex grammar; the Go Pratt parser is reached only through `<HOST_stmt>` and `<HOST_expr>` hooks. The same AST runs on a Go superinstruction VM, a native C11 + AVX2 backend, or MoarVM CompUnit v7 bytecode, and the interpreter also builds to WebAssembly for the browser.
- **Raku-style grammars.** `grammar Point { rule TOP { ... } }` and `Point.parse($s)` are part of the language, not a library, so parsing and writing parsers share a syntax.
- **Literate programming.** PodLit supports weaving, tangling, and reverse-stitching (`raptor weave`/`tangle`/`stitch`), so a specification and its executable source can be the same document. The README presents this as a way for LLMs to keep a readable specification beside the code they write.

## Maturity.

Working compiler, Artistic-2.0, first commit 13 August 2026. The tree contains test suites, cookbook, algorithms, and todo examples, and `BENCH.md`; November 2026 added macOS arm64 and x86_64 builds through `zig cc`. The Go VM is the default backend. The C11 backend compiles through an external gcc, clang, or zig cc, and the MoarVM backend needs an external `moar.dll`. The project README says it was built on Windows and tells users to "expect bugs, memory leaks, and some wrong semantics." It credits the first prototype and most of the language to Gemini, and later changes to Grok.

## Agent tooling.

Three `SKILL.md` documents ship under `.agents/skills/`. `raptor-language-guide` covers the language, FFI, WASM, RaptorHP, and PodLit, and `podlit-literate-programming` covers the literate-programming tools. The third, `moarvm-language-development`, covers building other languages on MoarVM rather than writing Raptor. The compiler also ships PodLit manuals (`raptor doc`, `raptor doc 01`) and a `raptor test` harness for inline `TEST`/`PROPERTY` blocks. There is no JSON diagnostic mode, language server, or MCP server in the tree.
