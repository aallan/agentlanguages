---
name: Cognitecti Lang
camp: verification
spans_camps: [syntactic, orchestration]
one_liner: "A typed Lisp with a JSON tree authoring tool for agents and a checker for replies to named instructions."
url: https://hearthandcode.dev/research/sigil/
repo: null
paper: null
author: "Hearth & Code"
implementation_language: Rust
compilation_target: "Cognitecti IR (C-IR), interpreter and limited Cranelift JIT"
license: "Apache-2.0 (Rust crates)"
maturity: early_implementation
date_appeared: "2026-12"
agent_tooling:
  - JSON tree renderer and round-trip checker
  - Structured JSON diagnostics with source spans
  - HCAN reply checker
key_idea: |
  An agent can describe a program as a JSON tree and let a renderer produce the Lisp source.
  A module can also carry a named instruction with constraints on the reply.
  The driver checks what the agent returned, while the host controls what it can do.
crossrefs:
  - slug: edict
    name: Edict
    camp: syntactic
    relation: "Both accept trees from agents. Edict uses JSON as its program representation and identifies errors by node. Cognitecti Lang can render a tree to Lisp source and report an error against a span of that text."
  - slug: ailang
    name: AILANG
    camp: verification
    relation: "Both distinguish effect declarations from permission to act. AILANG exposes capability grants at the command line. Cognitecti Lang also checks a separate reply for the agent’s account of its actions."
---

## What it is.

Cognitecti Lang is Hearth &amp; Code’s name for its local compiler preview. The [public design notes](https://hearthandcode.dev/research/sigil/) describe its predecessor under the name Sigil. The catalogue also lists [an unrelated Sigil](/languages/sigil/) from a different project.

Consider an agent asked to inspect a change without modifying any files. There are two questions a reviewer can ask. Did the reply acknowledge the restriction? Did any write actually occur? The first is a property of the reply. The second requires evidence from the system that ran the agent.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre>(<span class="kw">def- hcan</span> brief
  <span class="str">"inspect %source @input :Brief -&gt; review(input) ?gaps !no-write"</span>)
(<span class="kw">def- fn</span> main ()
  (<span class="ct">:returns</span> <span class="ty">Int</span>)
  (<span class="ct">:effects</span> ())
  <span class="num">42</span>)</pre>
  </div>
  <p class="caption">The preview driver registers a named contract alongside a pure function. Evaluating main returns 42. The instruction remains available for a separate check.</p>
</div>

## Distinctive moves.

The proposed <code>def- fn</code> spelling lowers to <code>defun</code>. The <code>def- hcan</code> form records an instruction in Hearthside Compact Agent Notation. In the sample response, <code>G1 held</code> acknowledges the first guard. Changing one word to <code>violated</code> makes the return checker reject the packet. An agent can still report that a guard held when it did not. A host enforcing the restriction needs its own permissions and records.

## Maturity.

The Rust preview checks modules, emits C-IR and evaluates pure expressions. The native demonstration has narrower coverage. A conditional in the bundled pulse example is outside the demonstration’s operation registry. The public notes cover the earlier design. The current driver and these examples are described from the local preview, with public source availability still pending.

## Agent tooling.

A model can supply nested arrays to the tree builder. Rendering assigns a matching pair of parentheses to each list. A round trip can detect a changed tree, but it cannot determine whether the model chose the right nesting in the first place. The driver reports type failures as JSON. In the bundled arithmetic example, replacing the integer argument with a Boolean produces <code>TYPE_MISMATCH</code> with expected and actual types and a source location.
