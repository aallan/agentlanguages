---
name: Pith
camp: verification
spans_camps: []
one_liner: "Self-hosted server language with Python-shaped syntax, result types instead of exceptions, compiler-placed reference counting, and compile-time checks on data shared between tasks. Began as a language 'where any coding agent is immediately productive'."
url: https://pithlang.org
repo: kacy/pith
paper: null
author: Kacy Fortner
implementation_language: Pith (self-hosted frontend) and Rust (Cranelift backend and runtime)
compilation_target: Native binary via Cranelift, linked with the system C compiler
license: MIT
maturity: working_compiler
date_appeared: 2026-03
agent_tooling:
  - "JSON diagnostics (`pith check --json`, `pith lint --json`) with stable, never-reused error codes and fix suggestions where available"
  - "`pith doc --json` and `pith test --json` machine-readable output"
  - "`pith package context` emits an agent-readable Markdown package summary"
  - "`pith new` scaffolds an AGENTS.md with the build-and-test loop and conventions"
  - "Canonical formatter (`pith fmt`) and language server (`pith lsp`)"
key_idea: |
  Pith moves failure modes an agent would otherwise meet at runtime into the
  compiler's diagnostics: no null, no exceptions (`T!` results with `fail`,
  `!` and `catch`), integer overflow traps, and compile errors for shared
  data touched outside its `guard`ed lock or a collection left reachable from
  two tasks. Memory is reference-counted with retain/release pairs placed by
  the compiler, and a CI checker proves those pairs balance. Every diagnostic
  carries a stable code and is available as JSON.
crossrefs:
  - slug: zero
    name: Zero
    camp: verification
    relation: "Same loop, different emphasis. Both ship JSON diagnostics with stable codes for an agent to read and act on; Zero builds a typed repair-plan API on top and stays agent-first in its framing, while Pith puts its weight on compile-time concurrency and memory checks and has since repositioned itself as a server language."
  - slug: codong
    name: Codong
    camp: syntactic
    relation: "Both bundle a server-oriented standard library and treat errors as values propagated with a postfix operator. Codong compiles through Go and keeps its library small and canonical; Pith compiles itself to native code via Cranelift and writes a 134-module stdlib, TLS and HTTP/2 included, in its own language."
  - slug: valea
    name: Valea
    camp: unclassified
    relation: "Same founding pitch in the same month: a systems-flavoured language whose compiler talks JSON to agents. Valea remains a small Rust MVP with a manifesto; Pith grew into a self-hosting compiler and dropped most of the agent framing from its README along the way."
history:
  - when: "Mar 2026"
    what: "First commit on 1 March under the name forge, with a Zig bootstrap and a README pitching 'a programming language where any coding agent is immediately productive'; v0.1.0-self-hosted tagged on 8 March."
  - when: "Apr 2026"
    what: "Language renamed from forge to Pith (PR #192, 28 April)."
  - when: "May 2026"
    what: "`pith package context` added, described in the README of the time as 'a compact package summary for agents'."
  - when: "Jul 2026"
    what: "README repositioned 'around what the language actually is' (PR #289), replacing the agent-first pitch with a server-language one."
---

## The thesis.

Pith's first README, committed on 1 March 2026 under the name forge, opened with a one-line thesis: "a programming language where any coding agent is immediately productive." The design list underneath it stated the mechanism: "no panics, no null, no data races," result types everywhere, and errors "designed so that AI coding agents can read the errors, apply fixes, and iterate." The bet sits in the verification camp's territory without contracts or a solver. Instead of asking the model to prove anything, Pith tries to make the compiler reject the programs an agent is most likely to get wrong, and to say why in a form a program can parse.

<p class="pullquote">A function that cannot fail cannot pretend otherwise.</p>

The project has since changed its own framing. In July 2026 a pull request titled "reposition the readme around what the language actually is" replaced the agent-first opening with "a small language for writing servers," and the current README and the project site no longer lead with agents. The agent-facing tooling stayed: JSON diagnostics, an `AGENTS.md` scaffold, and a package-context command for pasting into a model's window.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">enum</span> <span class="ty">Shape</span>:
    Circle(<span class="ty">Float</span>)
    Rect(<span class="ty">Float</span>, <span class="ty">Float</span>)
<!-- -->
<span class="kw">fn</span> area(s: <span class="ty">Shape</span>) <span class="op">-&gt;</span> <span class="ty">Float</span>:
    <span class="kw">match</span> s:
        <span class="ty">Shape</span>.Circle(r) <span class="op">=&gt;</span> <span class="num">3.14159</span> <span class="op">*</span> r <span class="op">*</span> r
        <span class="ty">Shape</span>.Rect(w, h) <span class="op">=&gt;</span> w <span class="op">*</span> h
<!-- -->
<span class="kw">fn</span> parse_radius(text: <span class="ty">String</span>) <span class="op">-&gt;</span> <span class="ty">Float</span><span class="op">!</span>:
    n := parse_int(text)<span class="op">!</span>
    <span class="kw">if</span> n <span class="op">&lt;=</span> <span class="num">0</span>:
        <span class="kw">fail</span> <span class="str">"radius must be positive"</span>
    <span class="kw">return</span> n.to_float()
<!-- -->
<span class="kw">fn</span> main() <span class="op">-&gt;</span> <span class="ty">Int</span><span class="op">!</span>:
    r := parse_radius(<span class="str">"3"</span>)<span class="op">!</span>
    print(<span class="str">"one more: <span class="sl">{area(Shape.Circle(r)):.2}</span>"</span>)
    fallback := parse_radius(<span class="str">""</span>) <span class="kw">catch</span> <span class="num">1.0</span>
    print(<span class="str">"fallback radius: <span class="sl">{fallback}</span>"</span>)
    <span class="kw">return</span> <span class="num">0</span></pre>
  </div>
  <p class="caption">Adapted from the README's "language in one file" sample. <code>T!</code> marks a result, <code>fail</code> makes an error, postfix <code>!</code> propagates it, and <code>catch</code> supplies a fallback; payload-carrying enums are taken apart with <code>match</code>.</p>
</div>

## Distinctive moves.

- **Errors are values, and the signature says so.** `T!` is a result type and `T!E` carries a typed payload. There is no null and there are no exceptions; an out-of-range index or a missing map key propagates as an error inside a `T!` function and stops the process elsewhere. `defer` and `errdefer` run cleanup on every exit or only on the failing one.
- **Arithmetic that traps.** The README states that integer arithmetic traps on overflow at every width, as do integer conversions, `abs`, `Float.to_int` and out-of-range shift counts; `wrapping_*` methods opt out.
- **Locks the compiler can see.** A `guard` block ties a mutex to the data it protects, and touching that data outside a `locked` block is a compile error. In a program that spawns, an unguarded mutable global is a compile error, as is a spawn or channel send that would leave a collection reachable from two tasks. `pith lint` reports lock-order inversions and calls that park while holding a mutex.
- **Reference counting placed by the compiler, then audited.** Retain and release pairs are emitted under a borrowed-by-default discipline, with `weak` fields for breaking cycles. A CI checker follows every emitted pair; the project reports that it proves over 99.9% of functions in its test corpus balanced and leaves the rest undecided. The early "compile-time cycle prevention" claim has not held: the current limitations page states that a strong cycle with no `weak` edge leaks.
- **Self-hosted, standard library included.** The lexer, parser, checker, formatter, linter, language server and IR emitter are written in Pith, and the build reaches a fixed point that CI checks. The 134-module standard library, TLS 1.3, HTTP/2, gRPC and the Postgres and MySQL wire protocols among it, is also Pith, with cryptographic primitives taken from the Rust `ring` crate.

## Maturity.

Working compiler, MIT-licensed, single author (Kacy Fortner). The first commit landed on 1 March 2026 with a Zig bootstrap; the active path now runs a Pith-written frontend that emits a text IR, lowered to native code by a Rust/Cranelift backend and linked with the system C compiler. Tagged releases began on 8 March 2026 and prebuilt toolchains cover Linux and macOS on x86_64 and arm64. The repository carries runnable examples checked against expected output in CI, real programs under `tools/` (including a curl-compatible HTTP client), and a nightly sanitiser and fuzzing regime. The README publishes Go and Rust comparison benchmarks measured by the project on one machine. The limitations page is candid: no package registry, no debugger, no stack traces on runtime errors, and TLS 1.2 only as a restricted fallback.

## Agent tooling.

`pith check`, `pith lint`, `pith doc` and `pith test` all take `--json`. The error-code reference states that codes are grouped by compiler phase and never reused, and that the JSON output includes code, location, message and a fix suggestion where one exists. `pith new` scaffolds an `AGENTS.md` describing the check-lint-test loop and the language's conventions, and `pith package context` prints a Markdown summary of a package (commands, dependencies, files, public API) intended, in the source's words, "for pasting into an agent's context". `pith fmt` enforces one canonical style and `pith lsp` serves editors. There is no SKILL.md, MCP server or llms.txt.
