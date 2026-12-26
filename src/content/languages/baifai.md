---
name: BAIFAI
camp: verification
spans_camps: [syntactic]
one_liner: "A typed, content-addressed language made for AI agents only. Its strict gate accepts a program once the prover has shown that every pure function ends, cannot trap and keeps its contract; a refusal gives a failing input where one is known."
url: https://baifai.dev/
repo: tommac/baifai
paper: null
author: Tom Maciejewski
implementation_language: BAIFAI (self-hosted); a host in Rust starts the first build
compilation_target: Content-addressed bytecode (.bf) for a VM; native AArch64 and x86-64
license: MIT
maturity: working_compiler
date_appeared: 2026-12
agent_tooling:
  - Language guide as one text file (docs/guide.txt)
  - AGENTS.md section to copy
  - llms.txt
  - MCP server for the documentation
  - JSON diagnostics with counterexamples
  - Edits guarded by content hashes (patch, commit, serve)
key_idea: |
  Readability for people has no weight in the design, so the trust that a reader would give has to come
  from the checker. `build-total` accepts a module only if it can show for every pure function that it
  ends, that it cannot trap and that its contract holds for every input its precondition allows. The agent
  writes contracts and, for a recursion, a measure; there is no proof language. Functions and programs are
  identified by the hash of their content. An edit can name the hashes it was written against, and it is
  refused if the code has changed since.
crossrefs:
  - slug: rattle
    name: Rattle
    camp: verification
    relation: "Both move trust from reading code to checking it. Rattle's contracts and proofs are written out in a proof assistant, a person reviews the contracts, and the proofs reach the bytes of the executable. BAIFAI has no proof language: its prover works alone, proves far less, stops at the bytecode, and refuses a contract it cannot settle."
  - slug: quod
    name: Quodlang
    camp: verification
    relation: "Both answer a failed contract with a counterexample. Quod hands its obligations to Z3 and also rejects a contract that leaves the result open. BAIFAI uses a prover of its own and lets no outside solver decide, but it doesn't check whether a contract says enough."
  - slug: jacquard
    name: Jacquard
    camp: verification
    relation: "Both identify definitions by the hash of their content. Jacquard keeps a surface syntax for the people who review, and the hash names what a reviewer approved. In BAIFAI the hashed graph is the stored program, and the hash is what an agent's edit is checked against."
  - slug: tacit
    name: Tacit
    camp: syntactic
    relation: "Both hold that the text is not the program. Tacit gives each AST one canonical text and hashes that. BAIFAI hashes a binary graph, compiles several source forms to it, and puts a proof gate at the centre of the design."
history:
  - when: "Dec 2026"
    what: "Published on 19 December with a compiler that builds itself. The first ready-made downloads follow on 25 December. The release of 26 December closes two ways to get a wrong program certified, both reported by the project itself. It also adds a command written in BAIFAI for Macs with Apple silicon."
---

## The thesis.

BAIFAI stands for *By AI, For AI*. Its README states one aim, a language for AI agents to code with, and says that whether a person can read it has no weight in the design. That moves all trust to the checker. The strict command, `build-total`, refuses a module unless it can show for every pure function that it ends, that it cannot trap (no overflow, no division by zero) and that its postcondition holds for every input the precondition allows. Functions with effects are checked for traps and contracts whatever the outside world answers. The verdict says nothing about running time or memory.

The agent states what a function takes and gives back, and the prover does the rest or refuses. There is no proof language to fall back on. That spares the agent the proof text. It also limits what can be proven.

<p class="pullquote">Nobody reads the code, so the checker must never be wrong.</p>

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="cm">; Approves a payment only while the total stays at or below the cap.</span>
<span class="kw">fn</span> pay(<span class="ty">I I I</span>)-&gt;<span class="ty">I</span>
  <span class="ct">!</span>(&amp; (&gt;= <span class="sl">$ret</span> <span class="sl">$0</span>) (&lt;= <span class="sl">$ret</span> <span class="sl">$2</span>))
  <span class="ct">?</span>(&amp; (&gt;= <span class="sl">$0</span> <span class="num">0</span>) (&lt;= <span class="sl">$0</span> <span class="sl">$2</span>))
  :(<span class="kw">if</span> (&amp; (&gt; <span class="sl">$1</span> <span class="num">0</span>) (&lt;= <span class="sl">$1</span> (- <span class="sl">$2</span> <span class="sl">$0</span>))) (+ <span class="sl">$0</span> <span class="sl">$1</span>) <span class="sl">$0</span>)
<span class="kw">test</span> over:(do (assert (== (@pay <span class="num">70 50 100</span>) <span class="num">70</span>)))</pre>
  </div>
  <p class="caption"><code>$0</code> is the total so far, <code>$1</code> the payment, <code>$2</code> the cap and <code>$ret</code> the result. <code>?</code> is the precondition and <code>!</code> the postcondition. If the body compared the payment with the cap alone, the build would be refused with three numbers that push the total over the cap.</p>
</div>

The compact form is a prefix notation with positional parameters. The same program can be written and patched as a typed graph in JSON, and both compile to the same bytes. The repository also holds an experimental short form that reads like Python without commas and types. Programs in it are tested, not proven.

## Distinctive moves.

- **The gate is all or nothing.** A module passes only when every pure function in it has been proven. One that doesn't pass can still be built and run with its tests, but no reply calls it proven.
- **No solver has the last word.** The prover is the project's own. An outside SMT solver may propose an input that breaks a function, and the input counts only after the function has failed on it.
- **The prover exists twice.** One is written in Rust and one in BAIFAI. Both are run against a stored set of programs that must be refused or accepted. The second follows the first, so a mistake in an idea could be in both.
- **Edits are transactions.** A patch can name the hash of each function it was written for. Agents can change separate parts of one module at the same time, and a patch whose base has moved is refused.
- **Effects are declared.** A function that prints, reads a file, asks the clock or opens a connection says so in its signature, and so does every function that calls it.

## Maturity.

Working compiler, days old in public, with a single maintainer. The compiler, the command for Macs with Apple silicon and the web server behind the project's site are written in the language. Other systems get a command written in Rust. The first two releases could be made to certify a wrong program, through a fake solver on the path or a forged cache file. The third closes both. The project's [ledger](https://github.com/tommac/baifai/blob/main/evolution/ITERATIONS.md) still lists open faults in the strict gate. It accepts a test that discards the result of a comparison. It also ignores some misplaced source text without an error.

There are no floating-point numbers; fractions are fixed-point. The prover doesn't manage functions that call each other in a circle, and it proves far less than a proof assistant can. The project publishes its own trials, including the ones that BAIFAI lost. They show no clear advantage over Python so far. A typed program takes more than twice the tokens. In the latest trial of the untyped short form, new programs were level with Python and changes to larger ones failed more often. The charter lists a program specified and written by someone outside the project as still missing.

## Agent tooling.

An agent learns the language from one text file. With `--json`, commands answer with stable error codes, the place and, for a refuted function, the failing input. `holes` lists the typed gaps of an unfinished program with the values in scope, and `serve` tries alternative edits in memory. The documentation can be searched over MCP. A library of more than 1,000 checked programs is published separately, under the MIT licence, for models to learn from.
