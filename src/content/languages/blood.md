---
name: Blood
camp: verification
spans_camps: []
one_liner: "A general-purpose compiled language from Anomaly, the company behind the OpenCode coding agent. Functions list the services they use and the errors they raise. Property tests and model checking run as ordinary tests, and refinement types limit the values a type accepts."
url: https://blood-lang.org
repo: anomalyco/blood
paper: null
author: Kit Langton / Anomaly
implementation_language: Blood (self-hosting)
compilation_target: Native code through LLVM (macOS and Linux, with experimental Windows support), WebAssembly
license: MIT
maturity: working_compiler
date_appeared: 2026-12
agent_tooling:
  - SKILL.md, shipped with each compiler release
  - AGENTS.md, written into new projects by `blood new`
  - llms.txt
  - "`blood guide` for syntax and standard library signatures, offline"
  - "`blood map` and `blood show` for signatures, source, and callers"
  - plain, compact output when a coding agent is detected
  - JSON output (`--json`)
  - language server (`blood lsp`)
key_idea: |
  Agents write code quickly, so Blood is designed to shorten the time from an
  edit to a verdict on types, ownership, and tests. A function's signature
  lists the services it needs and the ways it can fail. A test can replace any
  of those services. The compiler reuses earlier results and reruns only the
  tests that a change can affect.
benchmark:
  label: blood-benchmarks
  url: https://github.com/anomalyco/blood-benchmarks
crossrefs:
  - slug: stebe
    name: Stebe
    camp: verification
    relation: "Stebe's compiler is written in Blood, and Stebe takes <code>needs</code>, <code>provide</code>, and <code>fails</code> from it. Blood is a general-purpose language. Stebe applies the same clauses to SwiftUI apps, where its compiler also model-checks the navigation."
  - slug: jacquard
    name: Jacquard
    camp: verification
    relation: "Both put effects in the signature and let a test swap the implementation. Jacquard's handlers can resume a computation many times, and its runtime refuses any effect that the person running the program hasn't granted. Blood resolves service calls at compile time and grants host access package by package."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both have <code>requires</code> and <code>ensures</code>, with different guarantees. Vera requires contracts on every function and sends them to Z3, with a runtime check where Z3 can't decide. Blood's contracts are optional and it checks them at runtime. Its other checks include refinement types, property tests, and model checking."
  - slug: zero
    name: Zero
    camp: verification
    relation: "Both are systems languages from companies that build developer tools. Zero emits its binaries directly and gives an agent typed repair plans. Blood compiles through LLVM and concentrates on reusing check and test results between edits."
history:
  - when: "Nov 2026"
    what: "Kit Langton describes the design in an interview with Joel Hooks, published on 25 November."
  - when: "Dec 2026"
    what: "v0.0.19 on 22 December is the first public release. v0.0.24 follows on 26 December."
---

## The thesis.

Blood is a general-purpose language that compiles to native code and WebAssembly. It comes from [Anomaly](https://anoma.ly), the company behind the OpenCode coding agent. Kit Langton, who created it, [told Joel Hooks](https://www.youtube.com/watch?v=QOGvNOcbE5U&t=1401s) what agents change for a language designer: "we don't read the code. We don't write the code, give or take". Langton argues that people don't have to learn a language that agents write. A new language can then be less familiar.

The project's [stated goal](https://github.com/anomalyco/blood/blob/dev/AGENTS.md) is a complete verdict on types, ownership, and the tests that an edit reaches, within seconds of the edit. Langton [credits](https://www.youtube.com/watch?v=QOGvNOcbE5U&t=1111s) most of Blood's ideas to [Unison](https://www.unison-lang.org). Unison identifies a function by a hash of its structure. In Blood a test result stays valid until something the test depends on changes. The [README](https://github.com/anomalyco/blood#readme) reports that checking a one-line change to a compiler function took about 0.2 seconds in Blood's own 3.6 million lines.

## What it looks like.

A function lists the services it uses in `needs`. A test supplies its own versions with `provide`.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">fn</span> page_size() -&gt; <span class="ty">u64</span> <span class="ct">needs</span> { std.sys.Fs } {
    <span class="kw">let</span> text = std.sys.Fs.read_text(<span class="str">"page_size.txt"</span>) ?? <span class="str">""</span>
    std.num.parse_u64(text.trim()) ?? <span class="num">25</span>
}
<!-- -->
<span class="kw">test</span> <span class="str">"read the page size from a file"</span> {
    <span class="ct">provide</span> { std.sys.MemFs } {
        std.sys.write_text(<span class="str">"page_size.txt"</span>, <span class="str">"50\n"</span>)?
        <span class="kw">assert</span> page_size() == <span class="num">50</span>
    }
}</pre>
  </div>
  <p class="caption">From the <a href="https://github.com/anomalyco/blood#replace-a-service-in-a-test">README</a>. The test gives <code>page_size</code> an in-memory file system. The <code>??</code> operator supplies a default when the read or the parse fails.</p>
</div>

A test that takes a `std.Tape` draws random input from it. When an assertion fails, the runner looks for a smaller input that also fails.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">fn</span> page_count(rows: <span class="ty">u64</span>) -&gt; <span class="ty">u64</span> { rows / <span class="num">25</span> }
<!-- -->
<span class="kw">test</span> <span class="str">"all rows fit on the pages"</span> (seed: <span class="ty">u64</span>, <span class="kw">mut</span> random: <span class="ty">std.Tape</span>) {
    <span class="kw">let</span> rows = random.pick(<span class="num">1000</span>)
    <span class="kw">assert</span> page_count(rows) * <span class="num">25</span> &gt;= rows
}</pre>
  </div>
  <p class="caption">This test from the <a href="https://github.com/anomalyco/blood#find-a-pagination-error">README</a> fails because <code>page_count</code> rounds down. The README reports that <code>blood test</code> reduces the failing input from 535 rows to 1 and prints a command that replays it.</p>
</div>

A `where` clause limits the values a type accepts.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">type</span> <span class="ty">Month</span> = <span class="ty">u8</span> <span class="ct">where</span> self &gt;= <span class="num">1</span> &amp;&amp; self &lt;= <span class="num">12</span>
<!-- -->
<span class="kw">fn</span> quarter(m: <span class="ty">Month</span>) -&gt; <span class="ty">str</span> {
    <span class="kw">match</span> m {
        <span class="num">1</span> | <span class="num">2</span> | <span class="num">3</span> =&gt; <span class="str">"Q1"</span>
        <span class="num">4</span> | <span class="num">5</span> | <span class="num">6</span> =&gt; <span class="str">"Q2"</span>
        <span class="num">7</span> | <span class="num">8</span> | <span class="num">9</span> =&gt; <span class="str">"Q3"</span>
        <span class="num">10</span> | <span class="num">11</span> | <span class="num">12</span> =&gt; <span class="str">"Q4"</span>
    }
}</pre>
  </div>
  <p class="caption">From the <a href="https://blood-lang.org/refinements.blood.txt">website's examples</a>. The <code>match</code> needs no fallback arm because it covers every <code>Month</code>. The compiler rejects <code>quarter(13)</code>. <code>Month.check</code> validates input at runtime.</p>
</div>

## Distinctive moves.

**Syntax tested on agents.** The repository's [AGENTS.md](https://github.com/anomalyco/blood/blob/dev/AGENTS.md) requires changes to syntax, formatting, and diagnostics to be tested on agent evals. The compiler can reject an unwanted form, or warn and normalise it. The project chooses between them by weighing the trouble the form causes in the evals against the cost to the compiler. The public repository doesn't include the evals or their results.

**Failures in the signature.** A function lists the errors it can raise in `fails`. The compiler [rejects](https://github.com/anomalyco/blood/blob/dev/docs/guide/effects.md) a function that raises an error missing from that list. A `catch` has to cover every failure.

**Host access by package.** `blood check` refuses a downloaded package that needs files, the network, or another host service until the project [grants that access](https://github.com/anomalyco/blood/blob/dev/docs/guide/packages.md). A package allowed to run native code has all of the program's privileges.

**Model checking as a library.** The [`verify`](https://github.com/anomalyco/blood/tree/dev/pkg/verify) package explores the reachable states of a finite model inside an ordinary test. It reports `Proved` only when it has covered every state. A search that stops early is `Bounded`. Random trials that pass are `Sampled`.

**Contracts at runtime.** Free functions can have `requires` and `ensures` clauses. Blood checks them while the program runs. Its [security policy](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md) says that they aren't proofs.

**Code that only tests reach.** In a package that builds a program, `blood lint` flags public functions that only tests reach. The [rule](https://github.com/anomalyco/blood/blob/dev/compiler/lint/rules/unwired.blood) is there to catch a replacement that was written and tested but never connected. The tests pass and the old code still runs.

## Maturity.

The first public release, v0.0.19, came out on 22 December 2026. Five more had followed by 26 December. The project calls Blood early pre-alpha and promises no backward compatibility before 1.0.

The compiler and standard library are written in Blood. The repository also has packages for native user interfaces, SQL, HTTP, compression, and cryptography. Releases support macOS on Apple silicon and Linux on x86-64 and arm64. Windows support is experimental.

Where it strains: the ownership checker still accepts some unsafe programs, according to the security policy. The cryptography and TLS code is unaudited. The project says not to use either in production. The performance figures on the website are the project's own. Anomaly reports that a regular expression search through a 50 MB log ran 2.37 times as fast as ripgrep 14. [Bitdoze's test](https://www.bitdoze.com/blood-programming-language/) on Ubuntu found ripgrep 15.1.0 faster by 1.9 times on a 50 MB log and Blood's `bgrep` faster by 2.0 times on a 472 MB log. Anomaly takes bug reports but not outside pull requests.

## Agent tooling.

Each compiler release includes a [SKILL.md](https://github.com/anomalyco/blood/blob/dev/skills/blood/SKILL.md) for that version. It has a table of forms to write beside the forms to avoid, such as `let i: u64 = 0` in place of `let mut`. `blood guide` prints the syntax and the standard library's signatures from the compiler itself. `blood new` adds an `AGENTS.md` to the project that directs an agent to `blood guide`, `blood check`, and `blood test`.

The command line [detects](https://github.com/anomalyco/blood/blob/dev/compiler/drive/scalpel_cli.blood) Claude Code, OpenCode, Codex, Cursor, and other agents from their environment variables. It then prints plain, compact output. `blood map` outlines a directory. `blood show` prints one definition, its signature, or its callers. An agent can look up a function without reading the whole file.
