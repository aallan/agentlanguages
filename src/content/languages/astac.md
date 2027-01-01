---
name: Astac
camp: orchestration
spans_camps: [verification]
one_liner: "Statically typed agent language in which an irreversible action only type-checks inside an ask block, so a person decides at run time. Agents can write, test and propose other agents, but cannot widen their own permissions."
url: https://www.lobstack.ai/docs/astac
repo: Lobstack-ai/astac
paper: null
author: Lobstack
implementation_language: Rust
compilation_target: Tree-walking interpreter, native and WebAssembly
license: Apache-2.0
maturity: early_implementation
date_appeared: 2026-12
agent_tooling:
  - one-page guide written for models (astac guide)
  - JSON output on check, test and explain
  - language server (astac server)
  - 60 tasks with hidden tests for measuring models
key_idea: |
  Actions that cannot be undone (sending an email, paying, deleting a file)
  are declared with a `!`, and the checker accepts a `!` call only inside
  `ask "question" { … }` or inside a function that is itself marked `!`. At
  the `ask` the program stops, the host works out what a yes would do, and a
  person answers. A program reaches only the capabilities, websites and spend
  limit on its own lines. An agent may install or revise other agents through
  the same gate, and the checker refuses a self-made version that asks for
  more than the current one.
crossrefs:
  - slug: quasar
    name: Quasar
    camp: orchestration
    relation: "Both put user approval in the language, with opposite aims. Quasar works out when a prompt can be skipped and measures the reduction; Astac makes the prompt unskippable for anything marked irreversible, with a standing allowance for one named payee as the only exception."
  - slug: jacquard
    name: Jacquard
    camp: verification
    relation: "Both show a reviewer what a program can touch before it runs. Jacquard infers an effect row for every arrow and treats approval as one effect among others; Astac has a flat list of capabilities per agent, no effect polymorphism, and one built-in rule about where irreversible calls may appear."
  - slug: boruna
    name: Boruna
    camp: orchestration
    relation: "Both replay a run from a record and gate effects at run time. Boruna gates whole workflow steps by policy and chains the evidence for an auditor; Astac gates single calls by the program's own syntax and uses its journal mainly so a run can wait days for an answer and carry on without repeating anything."
history:
  - when: "Dec 2026"
    what: "First commit (20 December), under the name Lob."
  - when: "Dec 2026"
    what: "Renamed Astac (24 December), and gained agents that build and revise agents."
  - when: "Dec 2026"
    what: "Added a host contract with a conformance kit, packages, workspace rules and a formatter."
---

## The thesis.

Astac starts from the irreversible action rather than from the program. Most agent frameworks put approval in the harness: the tool layer decides which calls need a prompt, and the code that makes the call does not know. Astac moves that into the type checker. Each built-in action is declared as reversible or not, a connected app's actions are declared the same way by the program, and an irreversible call outside an `ask` is a compile error.

<p class="pullquote">A program can't do anything that can't be undone until a person says yes.</p>

The second half of the thesis concerns agents that write agents. An agent with the `workshop` capability can check, test and propose programs, including new versions of itself. What it cannot do is gain anything by it: a capability, a website, a kind of irreversible action, a higher limit or a new trigger in a self-made version is refused, and so is a version that fails the tests its predecessor passed. A person still answers the install question, whose text is generated from the code and not by the author.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">agent</span> Ledger {
  <span class="ct">uses</span> files, pay
  <span class="ct">limit</span> spend <span class="num">$500</span> per run
<!-- -->
  <span class="kw">fn</span> main() {
    <span class="kw">for</span> f <span class="kw">in</span> files.list(<span class="str">"invoices"</span>) {
      <span class="kw">let</span> lines = files.read(<span class="str">"invoices/</span><span class="sl">{f}</span><span class="str">"</span>).lines()
      <span class="kw">let</span> amount = parse_money(lines[<span class="num">1</span>])
      <span class="kw">ask</span> <span class="str">"Pay </span><span class="sl">{lines[0]} {amount}</span><span class="str">?"</span> {
        pay.send<span class="op">!</span>(lines[<span class="num">0</span>], amount, <span class="str">"Invoice </span><span class="sl">{f}</span><span class="str">"</span>)
      }
    }
  }
}</pre>
  </div>
  <p class="caption">The opening example of <code>SPEC.md</code>. Removing the <code>ask</code> makes this a compile error, as does using anything that is not on the <code>uses</code> line. The spend limit is checked at run time and holds even after a yes.</p>
</div>

## Distinctive moves.

- **`!` is a typing rule, not a naming convention.** It is written at the declaration and at every call. A function that wraps an irreversible call must carry the mark itself, so whoever calls it has to ask.
- **What a yes covers is computed before it is given.** The interpreter runs the block ahead without performing anything, and hands the host the exact calls. When a later call depends on something not yet known, the host is told the list is incomplete and has to ask again.
- **The outside is a journal.** A running program never performs an effect. It states what it wants next, the host does it, and the result is appended to a journal. A program given the same journal does the same things, which is how a run survives a restart and how a new version of an agent is tried against runs that already happened.
- **Workspace rules only tighten.** A person's rules are written in a small subset of the language with `refuse` and `ask`, and no word for allow.
- **Teams and packages narrow.** A teammate cannot hold a capability its caller lacks, and a package can touch nothing unless the import line says so.

## Maturity.

Young. The checker, interpreter, test runner, formatter and language server work, from the command line and as WebAssembly, and the repository has a test suite and a conformance kit for other hosts. The only host that performs real effects today is Lobstack's own desktop app; from the command line, mail, payments and websites are files in a folder. There is no stable release, no compiler back end, and nobody outside the project has reviewed its security.

It strains where approval does. The guarantee is about where a question must appear, not about whether the answer is well considered, and an agent that asks too often will teach people to press yes. The language is also deliberately small: no closures beyond `filter`, no generics for user-defined types, no concurrency. A command run through the `code` capability can do whatever its sandbox permits, which the type system does not see.

## Agent tooling.

`astac guide` prints the language on one page, written for a model that has never seen it, and `check`, `test` and `explain` take `--json`. Errors carry a position and a suggested fix, and the bundled `astac/build` module contains the write, check, test and retry loop that agents in the repository use. `jobs/` holds 60 tasks in plain language with hidden tests. They measure how well a model writes Astac. The project [reports one run per model](https://github.com/Lobstack-ai/astac/blob/main/jobs/README.md) from 26 December 2026. Claude Opus passed the hidden tests with its first answer on all 60 tasks, Sonnet on 59, and Haiku on 56. The project revised the language and the guide using the same tasks, and says that new tasks would be a fairer test.
