---
name: NTNT
camp: verification
spans_camps: []
one_liner: "Web application language that keeps requirements in plain-language .intent files and runs them as tests against the code. Optional requires/ensures contracts are checked at runtime. HTTP, databases, authentication and background jobs ship in one binary."
url: https://ntnt-lang.org
repo: ntntlang/ntnt
paper: null
author: Josh Cramer
implementation_language: Rust
compilation_target: None (tree-walking interpreter)
license: MIT OR Apache-2.0
maturity: working_compiler
date_appeared: 2026-01
agent_tooling:
  - "Agent rules written into a project by the CLI for Claude Code, Codex, Cursor and Copilot (ntnt learn)"
  - "AI Agent Guide"
  - "JSON output from lint, validate, inspect and intent check"
  - "Built-in documentation lookup (ntnt docs)"
key_idea: |
  A requirement is written as a scenario in an `.intent` file. A glossary in the
  same file maps each phrase to a concrete check, such as an HTTP request, a
  status code or a function call, and `ntnt intent check` runs the result
  against the application. `@implements` comments link functions to the
  requirement they serve. Functions can also carry `requires` and `ensures`
  clauses, which the interpreter checks on each call.
crossrefs:
  - slug: intent
    name: Intent
    camp: verification
    relation: "Similar names and shared vocabulary, unrelated projects. Intent's <code>intent</code> blocks sit in the source and must resolve to named contracts, which Z3 can then discharge. NTNT's <code>.intent</code> files sit beside the source and resolve to executed tests. Intent checks that a goal is backed by a contract; NTNT checks that the running program meets it."
  - slug: pact
    name: Pact
    camp: verification
    relation: "Both are Rust tree-walking interpreters that ship a web stack in one binary. Pact puts a one-line intent string and an effect list in every signature. NTNT makes neither mandatory, has no effect system, and moves intent into a separate file that can be executed."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Same diagnosis, different kind of evidence. Vera makes contracts mandatory and discharges them with Z3 where it can. NTNT's contracts are optional and enforced at runtime, and most of its checking comes from scenarios run against the application, so it samples behaviour where Vera can prove it."
history:
  - when: "Jan 2026"
    what: "First public releases, with contracts, an HTTP server and Intent-Driven Development commands."
  - when: "Mar 2026"
    what: "Language-level background jobs introduced."
  - when: "Oct 2026"
    what: "0.6.0 adds SQL migrations with reviewed plans (<code>ntnt db</code>) and Server-Sent Events. WebSockets follow in November."
---

## The thesis.

NTNT (pronounced "intent") starts from the question of what a language should do differently when an agent writes most of the code. Its answer is to make the requirement executable and keep it next to the program. A person describes what the application should do, the agent writes that down as scenarios in an `.intent` file, and `ntnt intent check` starts the application and runs each scenario against it. The failure output names the scenario, the phrase and the check that did not hold, which gives the agent something specific to fix.

<p class="pullquote">You define constraints and expected behavior. Agents implement. NTNT verifies continuously.</p>

The phrases are not interpreted by a model. The Intent Assertion Language is a term-rewriting engine: a glossary maps "they are asked to fix it" to `status 422`, and `ntnt intent lint` reports a phrase that resolves to nothing. The second layer is design by contract, credited to Eiffel, with `requires` and `ensures` clauses between a function's signature and its body.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="cm">// @implements: feature.signup</span>
<span class="kw">fn</span> signup(req) {
    <span class="kw">let</span> body = parse_json(req) <span class="kw">otherwise</span> {
        <span class="kw">return</span> json(map { <span class="str">"error"</span>: <span class="str">"bad json"</span> }, <span class="num">400</span>)
    }
    <span class="kw">let</span> user = validate(signup_rules, body) <span class="kw">otherwise</span> {
        <span class="kw">return</span> json(map { <span class="str">"errors"</span>: err }, <span class="num">422</span>)
    }
    <span class="kw">return</span> json(map { <span class="str">"welcome"</span>: user[<span class="str">"name"</span>] }, <span class="num">201</span>)
}</pre>
  </div>
  <p class="caption">A request handler. The comment links it to a feature in the intent file, and <code>otherwise</code> handles the error case of a <code>Result</code>.</p>
</div>

<div class="code-sample">
  <div class="code">
<pre>| Term                         | Means                    |
|------------------------------|--------------------------|
| someone signs up with {body} | POST /signup body {body} |
| they are asked to fix it     | status 422               |
<!-- -->
<span class="kw">Feature:</span> Signup
  <span class="ct">id:</span> feature.signup
<!-- -->
  <span class="kw">Scenario:</span> Bad email
    When someone signs up with <span class="str">{"email": "nope", "name": "Ada"}</span>
    <span class="op">→</span> they are asked to fix it</pre>
  </div>
  <p class="caption">The matching intent file, shortened. The glossary turns each phrase into a request or an assertion.</p>
</div>

## Distinctive moves.

- **Requirements as an executed file.** `ntnt intent check` runs scenarios over HTTP or against individual functions. A `Journey:` scenario carries cookies and CSRF tokens through sign-in, a form post and sign-out. `ntnt intent coverage` lists which features have a linked implementation.
- **Contracts at runtime.** A failed `requires` or `ensures` reports the clause and the values involved. The linter also flags calls whose constant arguments can never satisfy a clause.
- **No package manager, by design.** HTTP, PostgreSQL, SQLite, Redis and Valkey, authentication, email, background jobs and concurrency are in the standard library. The project's argument is that each dependency is a place for an agent to go wrong and a supply-chain risk.
- **Reviewed migrations.** `ntnt db` replays SQL migrations on a scratch database, produces a plan, and applies only the plan that was separately approved.
- **Gradual typing.** Annotations are optional. Separate settings control how strictly types are checked by the linter and at runtime.

## Maturity.

The project describes itself as early-stage: it runs production applications, and minor versions can include breaking changes. Those applications come mostly from the people who build the language, and nearly all commits come from its author and his AI engineering agent, so there is little independent evidence yet of how it performs in other hands.

It strains in several places. The contracts are not proofs, and nothing requires a function to have one. An intent file covers only the scenarios somebody wrote, and a common assertion, `body contains`, is a substring match. The tree-walking interpreter runs one request at a time per worker, so handlers that wait on slow services need more workers. There is no language server yet, and editor support is a VS Code syntax extension.

## Agent tooling.

`ntnt learn <platform>` writes language rules into the project for Claude Code, Codex, Cursor or Copilot, and `ntnt learn --check` reports when those rules are out of date with the installed version. The premise is that a model will not have NTNT in its training data. `ntnt docs` looks up any standard library function from the terminal. `ntnt inspect` returns a project's routes, functions and contracts as JSON, and `lint` and `validate` return structured diagnostics with hints.
