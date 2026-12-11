---
name: Agentica
camp: syntactic
spans_camps: [orchestration]
one_liner: "Statically typed language with Ruby-shaped syntax and one way to write each thing. Diagnostics carry stable stage-prefixed codes and spans, with JSON and compact agent output. Self-hosted front end; programs run on a C bytecode VM shipped as one binary."
url: https://www.agentica-lang.com
repo: agentica-lang/agentica
paper: null
author: Agentica contributors
implementation_language: C (VM) and Agentica (self-hosted front end)
compilation_target: Bytecode for its own C VM (one binary carries the VM, the front end and std/)
license: Apache-2.0
maturity: working_compiler
date_appeared: 2026-10
agent_tooling:
  - AGENTS.md and agent skills in the repository (.agents/skills/, including a programming skill for writing .agc code)
  - Structured diagnostics with stable codes (LEX-, PARSE-, CHECK-, RUNTIME-, PKG-) and source spans, as JSON (--json) or compact text for agents (--ai)
  - agentica help, doc and outline commands with --json output for builtins, std/ modules and files
  - A language server (agc-lsp), formatter, linter and a test runner with BDD .feature specs
  - Capability flags (--deny-run, --deny-net, --deny-fs, --deny-env, --sandbox) for running untrusted programs
key_idea: |
  Agentica bets that a model writes correct code most often in a syntax it
  has seen the most of, provided the language removes the choices. It keeps
  Ruby's surface (def/end, blocks, string interpolation, method names) but
  adds static types, generics, Result[T] with try, and exhaustive case, and
  allows one form per operation: a non-Ruby name exists only as an alias,
  and every user-facing message shows the Ruby form. Every front-end stage
  stops at its first error and returns one diagnostic with a stable code
  and span, so an agent can repair a program in a loop without parsing
  prose.
crossrefs:
  - slug: codong
    name: Codong
    camp: syntactic
    relation: "Same diagnosis (choice costs tokens and produces unpredictable output), different source of the one way. Codong designs a new surface and collapses its standard library to one canonical function per task; Agentica borrows Ruby's surface, which models have seen at scale, and makes the Ruby form the only accepted one."
  - slug: zero
    name: Zero
    camp: verification
    relation: "Both ship structured JSON diagnostics with stable codes as the agent's main interface. Zero adds typed repair plans and compiles to small native binaries; Agentica gives a 'did you mean' help field and runs everything on one bytecode VM, trading native output for one binary that carries the front end and the standard library."
---

## The thesis.

Agentica starts from what models already write well. Ruby is dense, readable and heavily represented in training data, but it offers many ways to say the same thing and finds most mistakes only at run time. Agentica keeps the surface and removes both problems: a static type checker with generics, `Result[T]` and `try` for errors, exhaustive `case` over enums, and a rule that each operation has exactly one spelling, the Ruby one. The repository's own agent instructions state it as "One way per thing, and it is the Ruby form."

<p class="pullquote">One way per thing, and it is the Ruby form.</p>

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">struct</span> <span class="ty">Order</span>
  id: <span class="ty">Int</span>
  total: <span class="ty">Float</span>
<span class="kw">end</span>
<!-- -->
<span class="kw">def</span> parse_order(text: <span class="ty">String</span>) -&gt; <span class="ty">Result</span>[<span class="ty">Order</span>]
  fields = text.split(<span class="str">","</span>)
  <span class="kw">return</span> error(<span class="str">"expected id,total"</span>) <span class="kw">if</span> fields.size != <span class="num">2</span>
  id = <span class="kw">try</span> fields[<span class="num">0</span>].to_i
  total = <span class="kw">try</span> fields[<span class="num">1</span>].to_f
  ok(<span class="ty">Order</span>(id: id, total: total))
<span class="kw">end</span>
<!-- -->
<span class="kw">def</span> main() -&gt; <span class="ty">Void</span>
  <span class="kw">case</span> parse_order(<span class="str">"7,19.5"</span>)
    ok(order) -&gt; puts(<span class="str">"order <span class="sl">#{order.id}</span>: <span class="sl">#{order.total}</span>"</span>)
    error(e) -&gt; puts(<span class="str">"bad input: <span class="sl">#{e.message}</span>"</span>)
  <span class="kw">end</span>
<span class="kw">end</span></pre>
  </div>
  <p class="caption">Ruby surface with static types: <code>try</code> returns early with the error of a failed conversion, and <code>case</code> must cover both arms of the <code>Result</code>.</p>
</div>

A typo in a field name is caught before the program runs. `agentica check --json` reports it as one object, `{"code":"CHECK-UNKNOWN-FIELD", ..., "help":"did you mean \"total\"? fields: id, total"}`, with the file, the line and column range, and the enclosing function; `--ai` prints the same fields as compact text.

## Distinctive moves.

- **One spelling per operation.** Internal or non-Ruby names survive only as aliases; messages, docs and the formatter show the Ruby form, so an agent never sees two ways to write the same call.
- **Diagnostics as an interface.** Codes are stable and prefixed by stage or area, every diagnostic carries a span, and tests in the project assert codes and spans, never message text. Each stage returns at most one diagnostic, which keeps a repair loop short.
- **Self-hosted, one binary.** The front end is written in Agentica and compiled to bytecode; a single C VM binary carries it together with the `std/` sources and runs every program, with a bootstrap seed checked into the repository.
- **Concurrency and capabilities in the runtime.** Tasks, channels and timers are built in, and `--deny-*` flags or `--sandbox` refuse process, network, filesystem or native access before an untrusted program runs.

## Maturity.

Agentica has shipped versioned releases since October 2026 with archives for Linux, macOS and Windows, and is still in the 0.x series with beta releases while some VM features land on Linux first. The core language is deliberately small (enums, structs, functions and type aliases, all optionally generic, file modules with explicit imports and exports); planned syntax lives in GitHub issues until it lands. Where it strains: the Ruby surface invites Ruby idioms the language does not have, such as classes, mixins or reopening a type, so a model's first draft can need a round of diagnostics before it type-checks.

## Agent tooling.

The repository carries an `AGENTS.md` and a set of agent skills, among them a programming skill meant to be loaded by an agent writing `.agc` code. The CLI exposes `check`, `help`, `doc` and `outline` with `--json` output, a formatter and a linter (a separate language server, agc-lsp, covers editors), and `agentica test` runs unit tests and BDD `.feature` specs.
