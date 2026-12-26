---
name: SPL
camp: orchestration
spans_camps: [syntactic]
one_liner: "A model translates a natural-language workflow into SPL. The program then runs in a sandboxed runtime or transpiles to TypeScript and Python."
url: https://www.spl-lang.io/
repo: dgawlik/semantic-prompt-language
paper: null
author: Dominik Gawlik
implementation_language: TypeScript
compilation_target: Runtime, Python, TypeScript
license: Apache-2.0
maturity: early_implementation
date_appeared: "2026-10"
agent_tooling: []
key_idea: |
  SPL translates natural-language workflows into a human-readable functional
  language operating on JSON values. It combines context-free grammar
  generation with static type checking and pushes model calls, shell
  invocations, file access, web access, and MCP calls into audited effect
  operations. A TOML catalogue declares the capabilities permitted for each
  run.
---

## The thesis.

SPL aims to improve workflow reproducibility by compiling natural-language descriptions into explicit general-purpose code. It then separates deterministic computation from agentic builtins, whose inputs and outputs are represented as JSON values and checked through the language's type system.

The orchestration classification comes from the boundary between probabilistic workflow generation and deterministic execution. SPL's documentation describes a bounded translation loop that uses context-free grammar token masking and type checking, with translation repeated when the generated source does not compile. The project attributes guarantees for syntax and type correctness to this compile-repair process; execution still depends on the runtime behaviour of agentic builtins.

## What it looks like.

The repository's `examples/numbers/workflow.txt` holds a two-line prompt: "Answer what is the tenth fibonacci number. List primes from 2 to 100." SPL translates it into `workflow.spl`.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">module</span> fibonacci_and_primes;
<!-- -->
<span class="kw">pub</span> <span class="kw">fn</span> tenth_fibonacci() <span class="op">-&gt;</span> <span class="ty">Int</span> {
  <span class="kw">let</span> <span class="kw">mut</span> a <span class="op">=</span> <span class="num">0</span>;
  <span class="kw">let</span> <span class="kw">mut</span> b <span class="op">=</span> <span class="num">1</span>;
  <span class="kw">for</span> i <span class="kw">in</span> <span class="num">0</span> <span class="op">..</span> <span class="num">10</span> {
    <span class="kw">let</span> next <span class="op">=</span> a <span class="op">+</span> b;
    a <span class="op">=</span> b;
    b <span class="op">=</span> next;
  }
  <span class="kw">return</span> a;
}
<!-- -->
<span class="kw">pub</span> <span class="kw">fn</span> primes_from_2_to_100() <span class="op">-&gt;</span> <span class="ty">List</span>[<span class="ty">Int</span>] {
  <span class="kw">let</span> <span class="kw">mut</span> primes <span class="op">=</span> <span class="ty">List</span>[<span class="ty">Int</span>]();
  <span class="kw">for</span> n <span class="kw">in</span> <span class="num">2</span> <span class="op">..=</span> <span class="num">100</span> {
    <span class="kw">let</span> <span class="kw">mut</span> is_prime <span class="op">=</span> <span class="kw">true</span>;
    <span class="kw">for</span> divisor <span class="kw">in</span> <span class="num">2</span> <span class="op">..</span> n {
      <span class="kw">if</span> n <span class="op">%</span> divisor == <span class="num">0</span> {
        is_prime <span class="op">=</span> <span class="kw">false</span>;
        <span class="kw">break</span>;
      }
    }
    <span class="kw">if</span> is_prime {
      primes <span class="op">=</span> seq.concat(primes, [n]);
    }
  }
  <span class="kw">return</span> primes;
}</pre>
  </div>
  <p class="caption">The SPL that the translator wrote for <code>examples/numbers/workflow.txt</code>: one public function for each line of the prompt.</p>
</div>

## Distinctive moves.

SPL uses an OpenAI-backed translator that supplies a Lark grammar and constrains token generation at the grammar level. A compile-repair loop checks the result before execution. Builtins and agentic tools, including MCP servers, are represented as typed operations rather than leaving the model to invoke arbitrary tools during a replay.

Every effect is traced and governed by a TOML catalogue. The catalogue declares permitted models, filesystem access, web domains, shell profiles, JavaScript tools, and MCP servers. SPL's runtime applies those capabilities, so a program cannot exceed the permissions prepared for its run. SPL can transpile programs to Python or TypeScript.

## Maturity.

As of December 2026, SPL is at an early implementation stage. The public repository contains the implementation and examples, and the README documents npm installation and local run commands. It also provides VS Code syntax colouring; there are no tagged releases yet.

## Agent tooling.

SPL ships no agent instruction files or MCP server. A model writes SPL through the project's own translator.
