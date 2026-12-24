---
name: Hydra
camp: syntactic
one_liner: "A typed intermediate language for data, schemas and programs, with Haskell-like primitives and a lexicon of type signatures for models writing Hydra code."
url: https://github.com/CategoricalData/hydra
repo: CategoricalData/hydra
paper: null
author: Joshua Shinavier and contributors
implementation_language: Hydra and Haskell
compilation_target: Haskell, Java, Python, Scala, TypeScript, Clojure, Common Lisp, Emacs Lisp and Scheme
license: Apache-2.0
maturity: working_compiler
date_appeared: 2021-09
agent_tooling: [CLAUDE.md, hydra-lexicon.txt]
key_idea: |
  Hydra gives a model a vocabulary it may already know from Haskell, then supplies a lexicon showing exactly which names and types are available. An agent can compose those functions in one typed definition that Hydra translates into several host languages.
crossrefs:
  - slug: gallowglass
    name: Gallowglass
    camp: syntactic
    relation: "Both give an agent a second view of a functional program. Glass IR can be parsed back into a program. Hydra’s lexicon keeps the signatures and leaves out the bodies."
  - slug: hale
    name: Hale
    camp: verification
    relation: "Both represent programs as hypergraphs. Hale checks architectural rules across components. Hydra uses the correspondence between graphs and typed lambda terms to put schemas and the functions that transform them in the same model."
---

## The thesis.

How much of a library does a model need to see to write the next function? Hydra’s [guide to LLM-assisted development](https://github.com/CategoricalData/hydra/blob/main/docs/recipes/llm-assisted-development.md) suggests starting with the types. The authors deliberately aligned many primitives with Haskell so that a model familiar with Haskell can draw on that knowledge. The [lexicon](https://github.com/CategoricalData/hydra/blob/main/docs/hydra-lexicon.txt) supplies the Hydra-specific details, down to the order of the arguments.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">term</span> capitalize <span class="op">=</span> mapFirstLetter strings.toUpper
<span class="kw">term</span> decapitalize <span class="op">=</span> mapFirstLetter strings.toLower</pre>
  </div>
  <p class="caption">Two definitions from the kernel’s formatting module, shown together. Each supplies one argument to mapFirstLetter and leaves the string for the caller.</p>
</div>

Look up `mapFirstLetter` and the lexicon gives `(string → string) → string → string`. The first argument takes a string, even though it operates on a single letter. That detail matters when choosing between character and string operations. The signature also leaves a question open. What happens on empty input? The [implementation](https://github.com/CategoricalData/hydra/blob/main/packages/hydra-kernel/src/main/hydra/hydra/core/formatting.hydra) returns the input unchanged without calling the supplied function.

## Distinctive moves.

Hydra began as a language for representing data, schemas and code. Its LambdaGraph model lets a typed lambda term double as a labelled hypergraph. A schema and a function that converts records from that schema can travel together through the compiler. For an agent maintaining several language bindings, that changes where to make a fix. A change to the empty-string rule belongs in the shared helper and its tests, upstream of every generated copy.

## Maturity.

The [project](https://github.com/CategoricalData/hydra#readme) reports production use at Microsoft for data modelling, validation and transforms. The kernel itself exercises the compiler across nine target languages. Target support varies, particularly when using a target as the host for the compiler itself.

## Agent tooling.

The repository’s [LLM quickstart](https://github.com/CategoricalData/hydra/blob/main/CLAUDE.md) directs agents to write new kernel definitions in textual `.hydra` files. There is a migration cost when editing older modules. Some still have a Haskell DSL copy, and the project checks that the two representations agree. An edit confined to the Haskell copy never reaches the build.
