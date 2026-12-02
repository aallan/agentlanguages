---
name: ll-lang
camp: syntactic
spans_camps: [verification]
one_liner: "Statically typed functional language with Hindley-Milner inference, fifteen keywords and no braces or semicolons. Tagged types and unit algebra are checked at compile time; one-line error codes and an MCP server face the agent. Emits F#, TypeScript, Python, Java and C#."
url: https://neftedollar.com/ll-lang/
repo: Neftedollar/ll-lang
paper: null
author: Roman Melnikov (Neftedollar)
implementation_language: ll-lang (self-hosted); archived stage0 compiler in F#
compilation_target: F#, TypeScript, Python, Java 21 and C# source (stable); LLVM IR (experimental subset)
license: Apache-2.0
maturity: working_compiler
date_appeared: 2026-04
agent_tooling:
  - MCP server (`lllc mcp`, 30 tools including check, diagnose, fix_suggest, lookup_error, typed_ast)
  - Compact one-line error codes (`EXXX line:col ErrorKind details`)
  - docs/llm-best-practices.md and a minimal prompt pack (docs/prompt-packs/v2-minimal.md)
  - CLAUDE.md
key_idea: |
  ll-lang spends its token budget on removing ceremony rather than adding
  annotation: declarations are distinguished by an uppercase/lowercase
  convention instead of `fn` or `type` keywords, blocks are indentation, and
  Hindley-Milner inference fills in most types. What remains of the type
  system is aimed at the mistakes the project says models make at call sites,
  with zero-cost `tag` wrappers and unit algebra (`Float[m] / Float[s]`)
  rejected at compile time with short, regex-parseable error codes. One source
  file emits F#, TypeScript, Python, Java or C#.
crossrefs:
  - slug: nerd
    name: NERD
    camp: syntactic
    relation: "Same camp, same diagnosis that syntax eats context, opposite lever. NERD replaces operators with English keywords on the bet that words tokenise cheaper than symbols; ll-lang keeps symbolic operators and strips keywords instead, letting the case of a name say whether it declares a type or a value."
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Both put Hindley-Milner inference at the centre so the model writes few annotations. AILANG extends it with row-polymorphic capability effects and files under verification; ll-lang spends the type system on phantom tags and units of measure and files under syntax."
  - slug: lom
    name: Lom
    camp: verification
    relation: "Shared bet on stable diagnostic codes as the agent's repair signal. Lom is dynamic and makes a confidence-graded fix engine the reason the language exists; ll-lang is statically typed and pushes the same codes earlier, so the repair loop runs on compile errors rather than runtime ones."
history:
  - when: "Apr 2026"
    what: "Repository initialised (first commit 7 April)."
  - when: "Apr 2026"
    what: "First tagged GitHub release on 16 April, followed by a run of 1.1.x and 1.2.x releases over the next three days."
  - when: "Apr 2026"
    what: "Author's announcement post, \"Why We Built ll-lang\", published on dev.to (26 April)."
---

## The thesis.

ll-lang frames the problem of AI-written code as a feedback-loop problem. The announcement post describes the usual cycle as "write -> run -> inspect prose error -> regenerate -> run again" and sets out to replace it with "write -> check -> fix one precise error code -> continue". The README reduces the design to four properties: token-efficient syntax, static types with inference, "compiled = works", and errors formatted for an LLM to read directly.

<p class="pullquote">ll-lang is not a general-purpose language. It is optimized for one use case: LLM agents writing correct code on the first attempt.</p>

The syntactic-camp move sits in what the language leaves out. There are no braces, no semicolons and, the README states, only fifteen keywords; `fn`, `type`, `in`, `then` and `with` are absent from most declarations because an uppercase name introduces a type and a lowercase name introduces a value. Hindley-Milner inference means annotations appear at boundaries rather than on every binding. The type system that survives is then pointed at a specific class of mistake: mixing a raw string with a tagged identifier, or adding metres to seconds.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">module</span> <span class="ty">Examples.Tags</span>
<!-- -->
<span class="cm">-- declare tags (zero-cost type wrappers)</span>
<span class="kw">tag</span> <span class="ty">UserId</span>
<span class="kw">tag</span> <span class="ty">Email</span>
<!-- -->
<span class="cm">-- tagged value</span>
uid = <span class="str">"user-42"</span>[<span class="ty">UserId</span>]
<!-- -->
<span class="cm">-- functions reject wrong tags at compile time</span>
getUser(id <span class="ty">Str</span>[<span class="ty">UserId</span>]) <span class="ty">Maybe</span>[<span class="ty">Str</span>] = <span class="ty">Some</span> <span class="str">"alice"</span>
sendEmail(to <span class="ty">Str</span>[<span class="ty">Email</span>]) = to
<!-- -->
<span class="cm">-- unit algebra: inferred return type Float[m/s]</span>
<span class="kw">tag</span> <span class="ty">m</span>
<span class="kw">tag</span> <span class="ty">s</span>
<!-- -->
speed(d <span class="ty">Float</span>[<span class="ty">m</span>])(t <span class="ty">Float</span>[<span class="ty">s</span>]) = d <span class="op">/</span> t</pre>
  </div>
  <p class="caption">From the README. No <code>fn</code> keyword and no return annotation on <code>speed</code>; inference derives <code>Float[m/s]</code>. Passing a bare <code>Str</code> to <code>getUser</code> produces <code>E005 TagViolation</code>, and adding <code>d + t</code> produces <code>E004 UnitMismatch</code>.</p>
</div>

## Distinctive moves.

- **Case as declaration syntax.** `Shape = Circle Float | Rect Float Float | Empty` declares a sum type because `Shape` is capitalised; `area(s Shape) Float = …` declares a function because `area` is not. Curried parameters are written as separate parenthesised groups, `add(a Int)(b Int)`.
- **Tags and units in the type system.** `tag` declares a zero-cost wrapper usable as a phantom type (`Str[Email]`) or a unit of measure (`Float[m]`), with unit algebra preserved through inference. This is a type-level check rather than a contract: there are no pre- or postconditions and no solver.
- **One-line diagnostics.** Every error follows `EXXX line:col ErrorKind details`, e.g. `E003 15:1 NonExhaustiveMatch Shape missing:Empty`. The README describes them as "parseable by regex", with no stack traces or paragraphs.
- **Multi-target codegen from one source.** `lllc build --target fs|ts|py|java|cs` emits F# discriminated unions, TypeScript, Python `@dataclass` unions, Java 21 sealed interfaces or C# records; `lll.toml` can list several platforms so one build emits to each. LLVM IR is labelled experimental.
- **Self-hosting as evidence.** The README reports a bootstrap fixpoint (`compiler₁.fs == compiler₂.fs`) and a stdlib written in ll-lang that includes its own lexer, parser, elaborator and per-target emitters.
- **Self-reported compactness.** The README reports ll-lang as 8–17% more compact than F# on real code and 1.3–5.9× more compact than TypeScript, Python and Java on type definitions; these are the project's own measurements, with a token-benchmark script in the repository.

## Maturity.

Working compiler. The README's 1.0 release contract marks the core compiler, the `lllc` build/run/check/mcp commands and the F#, TypeScript, Python, Java and C# targets as stable, and `lllc reverse` and the LLVM backend as experimental. Tagged releases began on 16 April 2026, nine days after the first commit, and a one-line installer fetches a pinned, checksum-verified binary; a browser playground is also published. The project is chiefly the work of one author. Where the documents strain: the README states the bootstrap is complete, while a separate v2 release-gates document lists the byte-identical fixpoint for the newer self-hosted line as blocked, so the two claims apply to different compiler generations. The repository's `CLAUDE.md` still describes the archived .NET compiler layout. The README states MIT as the licence, but the `LICENSE` file carries Apache 2.0.

## Agent tooling.

`lllc mcp` starts a stdio MCP server, implemented in ll-lang (`lllcself/src/Mcp.lll`), exposing 30 tools grouped into compile/check, diagnostics and repair (`diagnose_source`, `explain_error`, `fix_suggest`, `apply_fix_preview`), formatting and typed-AST inspection, project graph and build, symbol navigation, dependency management, test running, FFI inspection, and catalogue lookups (`stdlib_search`, `list_errors`, `lookup_error`). The README states that a check returns structured JSON with error codes, positions and fix hints. A `.mcp.json` at the repository root wires the server for local clients. `docs/llm-best-practices.md` and `docs/prompt-packs/v2-minimal.md` are written for pasting into a model's context, and the repository carries a `CLAUDE.md`.
