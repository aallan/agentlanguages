---
name: Surud
camp: syntactic
spans_camps: []
one_liner: "Experimental language for LLMs to write and maintain. A program is a list of named integer equations run once per event, with per-key history read through prev and no loops, recursion or user-defined functions."
url: https://surud.org
repo: Surud-Lang/surud
paper: null
author: Surud contributors
implementation_language: Python, with a Node.js wrapper
compilation_target: None yet; source is translated to a small typed core and interpreted
license: Apache-2.0
maturity: early_implementation
date_appeared: 2026-12
agent_tooling:
  - REFERENCE.md (the complete language on one page, addressed to a model, with every example run by a test)
  - llms.txt on surud.org
key_idea: |
  Surud asks how much state a model should manage by hand. A program declares its
  input columns, an optional key, and a list of equations. The language keeps a
  separate history for each key, `prev` reads the last saved value, and the
  translator allocates the memory and writes the loops. The project treats its
  notation as an open question, to be judged by whether a second model can change
  a program that a first model wrote.
crossrefs:
  - slug: ilo
    name: ilo
    camp: syntactic
    relation: "ilo counts tokens across generation, retries and context loading. Surud asks whether a different notation can reduce that total when a second model edits the program."
  - slug: llmlang
    name: LLMLang
    camp: syntactic
    relation: "Opposite treatment of names. LLMLang stores variables as De Bruijn indices and leaves ownership marks for the model to write; Surud keeps names in the source, <code>prev(total)</code> included, and leaves the memory cells to the translator."
  - slug: millipede
    name: Millipede
    camp: verification
    relation: "Cross-camp foil on restriction. Both remove recursion and unbounded loops from what an author can write. Millipede proves time and space bounds in Lean; Surud proves nothing, and stops a stream that passes a fixed step limit."
history:
  - when: "Dec 2026"
    what: "Repository, PyPI and npm packages, and the one-page language reference published on 18 December."
  - when: "Dec 2026"
    what: "On 27 December the project published a four-task study of two experimental notations and an offline replay of the Arena edits."
---

## The thesis.

Surud starts from a question in its README: what would a programming language look like if it were designed around how models learn, generate and revise code? People and AI are meant to specify behaviour through diagrams, flows and tests, and LLMs to write and maintain the implementation. The name means *song* in Tajik, and the README uses it for the test it cares about: whether a new model can change a program without losing the behaviour people rely on.

That puts the weight on the second edit rather than the first draft. The project says even the order of operations and operands is open to study.

<p class="pullquote">The best notation for a first draft might make a later edit harder.</p>

The first release takes one narrow slice of the question, programs over event streams, and asks how much state the model should manage explicitly.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">on</span> sensor value
<span class="kw">by</span> sensor <span class="num">2</span>
total <span class="op">=</span> add(<span class="ct">prev</span>(total),value)
<span class="kw">emit</span> total</pre>
  </div>
  <p class="caption">A running total for each of two sensors. The events <code>[1,5] [2,7] [1,3] [2,4]</code> produce <code>5 7 8 11</code>. Without the <code>by</code> line both sensors share one history, and the same events produce <code>5 12 15 19</code>.</p>
</div>

<div class="code-sample">
  <div class="code">
<pre><span class="kw">on</span> tank level
<span class="kw">by</span> tank <span class="num">4</span>
fuller <span class="op">=</span> <span class="ct">count</span>(less(level,<span class="ct">prev</span>(last)))
last <span class="op">=</span> level
<span class="kw">emit</span> fuller</pre>
  </div>
  <p class="caption">From the language reference. <code>count</code> tests its condition once for each key, so this emits the number of tanks whose last level is above the new one. <code>prev(last)</code> reads an equation from a later line.</p>
</div>

## Distinctive moves.

- **History belongs to the language.** `prev(name)` returns the value an equation had at the end of the previous event for the same key, and starts at zero. The program never declares, initialises or indexes the memory behind it.
- **One line changes the scope of state.** Adding `by sensor 2` gives each sensor its own history, and the equations stay as they were.
- **A closed vocabulary.** The language has twelve operations and one way to call them, as `name(…)`. There are no infix operators and so no precedence.
- **Every program ends.** The grammar has no loop, recursion or user-defined function. `count` is the only scan, and it covers the declared keys.
- **A small core underneath.** The translator turns equations into a typed tree of stores, reads and bounded loops, and a separate interpreter validates and runs it. Overflow of a signed 64-bit integer and division by zero are faults that fail the whole stream.

## Maturity.

Early implementation. The interpreter runs on Linux with Python 3.11 or later, from PyPI or through an npm package that starts a local Python process. The README lists a native compiler, a diagram editor, and Python and Flutter integrations as goals that do not exist yet.

Where it strains: this is a prototype for studying notation, not a general-purpose language. Values are integers only, each event has at most four fields and emits exactly one integer, and a stream stops at 32 events, 64 memory cells and 100,000 steps. There are no strings, records or modules, and no file or network access.

Diagnostics are thin for a language aimed at models. A misspelt equation name, a missing argument and a repeated assignment all return the single word `malformed`, with no line number, so a repair loop has little to work from.

In a [four-task study](https://surud.org/blog/2026-12-27-arena), the project tried two experimental notations. Flat notation names intermediate results. Nested notation lets one expression appear inside another. Neither runs in the released interpreter.

The project reports that Qwen2.5-Coder 7B Instruct built none of the four programs in either notation. Given working programs in separate sessions, it made two correct edits in nested notation and one in flat notation. Only on Arena did one edit pass and the other fail. The [offline replay](https://github.com/Surud-Lang/surud/tree/main/results/arena) checks the recorded Arena edits, including both failed attempts in flat notation. It also shows that flat notation can express the successful edit.

The project [withdrew two earlier conclusions about Python](https://github.com/Surud-Lang/surud#we-retract-both-python-updates). Neither study compared Python with the released interpreter. Whether Surud reduces errors or total cost across model handoffs remains open.

## Agent tooling.

`REFERENCE.md` is the agent-facing artefact. It describes itself as "written for a model that writes Surud" and gives the grammar, the operations, the rules for history and keys, and the limits on one page. A test runs each of its examples as written. surud.org serves an `llms.txt` that links to it. The repository has no `SKILL.md`, `AGENTS.md`, MCP server or structured diagnostics.
