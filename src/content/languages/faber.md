---
name: Faber
camp: syntactic
spans_camps: []
one_liner: "Typed compute language designed for coding agents to author and for humans to read. Mechanical syntax; the project states its English keywords were chosen by a multi-model council for the most stable, highest-probability hit on each concept; other locales render the same HIR."
url: https://faberlang.org
repo: faberlang/faber
paper: null
author: Ian Zepp
implementation_language: Rust
compilation_target: Rust, TypeScript, Go, Swift, Python, C, LLVM IR, WebAssembly, Cranelift, Metal, WGSL, CUDA
license: Apache-2.0 OR MIT
maturity: working_compiler
date_appeared: 2026-07
agent_tooling:
  - llms.txt / llms-full.txt
  - SKILL.md (install, language, packages, corpus)
  - well-known agent-skills catalogue
  - Markdown agent guide under /agents/
  - faber explain for glyphs, keywords, and diagnostic codes
key_idea: |
  Faber is built for a split audience. Coding agents write the source;
  humans read it. The surface is mechanical and predictable — type-first
  declarations, sealed keywords, math glyphs for tensor work — so a model
  can emit it without inventing syntax. Humans are not expected to type
  · ⊗ ⊙. The project states the
  English locale was chosen keyword-by-keyword by a council of different
  models for the most stable, highest-probability hit on each concept, so
  the default public surface is the one models already want to emit. HIR is the program: a
  reader locale is a rendering, which is why someone can speak Chinese or
  Thai to their model, read and write the .fab file in that language, and
  still compile the same meaning.
crossrefs:
  - slug: tacit
    name: Tacit
    camp: syntactic
    relation: "Tacit also treats the tree as more authoritative than one national-language spelling. Faber uses that split so a person can author with a model in their own language; Tacit uses it to canonicalise a single text and drop names toward De Bruijn indices."
  - slug: x07
    name: X07
    camp: syntactic
    relation: "X07 deletes text and edits JSON ASTs. Faber keeps text on purpose: the agent still writes a .fab file, just a sealed, locale-rendered one a human can read."
  - slug: zero
    name: Zero
    camp: verification
    relation: "Both ship agent-facing compiler output (skills, structured explainers). Zero's bet is verification and typed repair; Faber's is a predictable authoring surface plus native-language reader packs."
  - slug: vera
    name: Vera
    camp: verification
    relation: "Both publish llms.txt and skills. Vera removes parameter names so the model cannot lean on them; Faber keeps readable names and moves the language barrier into locale packs so the model can write in the human's language."
history:
  - when: "Jul 2026"
    what: "The public <code>faber</code> CLI is imported from the closed Radix compiler and the <code>faberlang</code> organisation appears; v1.0.0 is tagged six days later."
  - when: "Aug 2026"
    what: "Public CLI documents first correct end-to-end compiled inference against pinned goldens (not a shipped device-GPU inference product). Site first-contact path and experimental-through-v1 banner land."
  - when: "Oct 2026"
    what: "The compiler front end, MIR runner, standard library and grammar are published as <code>faberlang/faber</code> (Apache-2.0 OR MIT), filtered out of the private Radix repository; the earlier public repo is archived as <code>faberlang/faber-1.x</code>. v1.14.0 ships macOS arm64 and Linux x64 builds."
  - when: "Oct 2026"
    what: "v1.17.0 (29 Oct) adds kernel safety tiers and lets <code>faber run --target</code> build and run Go, TypeScript and LLVM programs or compile in memory with Cranelift. v1.18.0 (31 Oct) makes Cranelift the default engine for a plain <code>faber run</code>, falling back to the reference runner when Cranelift declines a program."
  - when: "Nov 2026"
    what: "v1.19.0 (8 Nov) lets one <code>.fab</code> file hold its program, its tests and the input and output a test run expects as labelled sections, adds <code>and</code> loop heads that walk several lists in lockstep, and admits <code>f64</code> in kernels on the CPU and CUDA routes. A plain <code>faber run</code> now refuses a program Cranelift declines instead of silently falling back to the interpreter."
  - when: "Nov 2026"
    what: "v1.24.0 (24 Nov) is the first binary release since v1.19.1; v1.20 to v1.23 were tagged without binaries. <code>faber build</code> now produces a native Cranelift executable by default, and the released binary no longer contains the MIR interpreter. Device kernels for the CPU, Metal, CUDA and the new AMD GPU route all compile through one kernel IR, and kernels gain reductions inside lane loops. The language gains math notation: <code>π</code>, <code>ℯ</code>, the trigonometric family and prefix words such as <code>sin x</code>, <code>exp x</code> and <code>sigmoid x</code>. The English range words become <code>exclusive</code> and <code>inclusive</code>, as in <code>for exclusive n</code>."
---

## The thesis.

Faber is a language for coding agents to write and for humans to read. The syntax is deliberately mechanical: type-first bindings, one locale pack per file, a small glyph set for tensor work, no mixed-language spellings. A model is supposed to emit that surface without guessing. A person is supposed to read the result, not sit and type `·` and `⊗`.

English is the default public surface, and the project reports those keywords were not picked by taste: it describes a council of different models choosing each English keyword for the most stable, highest-probability hit on that semantic concept, so the locale agents meet first is the one they already want to emit.

HIR is what makes the second half work across languages. The compiler holds one analysed program. A `.fab` file is a rendering into one of 14 reader locales. English is the default, and the others include German, Spanish, French, Latin, Russian, Arabic, Hebrew, Hindi, Thai, Vietnamese, and Simplified and Traditional Chinese. Someone who thinks in Thai can talk to their model in Thai, read the program in Thai, write the program in Thai, and it still compiles. Keywords and primitive type names change; identifiers and structural glyphs do not. Meaning does not fork.

<p class="pullquote">Agents write it. Humans read it. English is the high-probability default; the locale is theirs; the meaning is one program.</p>

The same HIR then projects onto measured compilation targets. Application lowers currently include Rust, TypeScript, Go and Swift; the MIR lane includes LLVM IR and WebAssembly; the GPU lane names Metal and CUDA. Support is stated target by target. Bounded dual-backend training on Metal and CUDA is the current proven device claim; end-to-end device GPU inference is not shipped.

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="kw">main</span> {
    <span class="kw">let</span> <span class="ty">vf32</span>[3] a ← [1.0, 2.0, 3.0] <span class="op">↦</span> <span class="ty">vf32</span>[3]
    <span class="kw">let</span> <span class="ty">vf32</span>[2] p ← [1.0, 1.0] <span class="op">↦</span> <span class="ty">vf32</span>[2]
    <span class="kw">let</span> <span class="ty">vf32</span>[4] s ← [1.0, 2.0, 3.0, 4.0] <span class="op">↦</span> <span class="ty">vf32</span>[4]
    <span class="kw">let</span> <span class="ty">matrix</span>&lt;<span class="ty">f32</span>, [3, 2]&gt; left ← a <span class="op">⊗</span> p
    <span class="kw">let</span> <span class="ty">matrix</span>&lt;<span class="ty">f32</span>, [2, 4]&gt; right ← p <span class="op">⊗</span> s
    <span class="kw">let</span> <span class="ty">matrix</span>&lt;<span class="ty">f32</span>, [3, 4]&gt; product ← left <span class="op">·</span> right
    <span class="kw">print</span> product
}</pre>
  </div>
  <p class="caption">English reader surface. Those keywords were chosen for model probability, not human fashion. The same HIR renders into Thai or Chinese; a human reads their keywords, an agent emits the sealed pack, the matmul glyph and the names stay put.</p>
</div>

Declarations are type-first (`let matrix&lt;f32, [3, 2]&gt; left`, not `left: Matrix`); shapes are part of the type, so a mismatch is a compile error. Runtime binds use `←`. Tensor work that is a nested index walk in ordinary code is a glyph or a method: `·` matmul, `⊗` outer product, `⊙` Hadamard, `↦` convert, `.mean()` / `.sum()` for reductions. Locales are sealed: `fn` and `funktion` do not mix in one file.

## Distinctive moves.

- **Agents author; humans read.** The surface is mechanical so a model can emit it. Glyphs are for the agent and the reader, not for a human to hunt on a keyboard.
- **English keywords chosen for model probability.** The project states the English locale was set keyword-by-keyword by a council of different models for the most stable, highest-probability hit on each concept.
- **Native-language loop through HIR.** Speak to the model in Chinese or Thai, write and read the `.fab` in that locale, compile the same program.
- **Sealed reader packs.** One locale per file. English is the default writing surface.
- **Predictable tensor surface.** Rank-aware operators carry shape contracts into typechecking (inner-dimension unification on `·`, identical-shape on `⊙`).
- **Agent-facing docs shipped with the product.** `faberlang.org/llms.txt`, a skills catalogue, and `faber explain` for glyphs, keywords and diagnostic codes.
- **Honest capability ladder.** Reader-localised source is shipped. Bounded Metal/CUDA training is proven. Device GPU inference and multi-device execution are not current product claims. Version 1 is experimental; stability is a version 2 claim.

## Maturity.

A working `faber` CLI ships as tagged release archives on `faberlang/releases`, built for macOS arm64 and Linux x64. Since October 2026 the compiler front end, the MIR reference runner, the standard library and the grammar are published in `faberlang/faber` under Apache-2.0 OR MIT. Faber is open-core: several code generators (Rust, Go, TypeScript, Swift, LLVM, WebAssembly, the GPU targets) still ship only in the official binary, and the repository README states each target's measured pass rate against the reference runner. The project is explicitly experimental through version 1, with breaking changes in minor releases. Public GitHub organisation `faberlang` holds the open surface; the Haskell project at `faber-lang/faber` is unrelated.

The strain under real use is the usual early-language one, plus a specific honesty gap: the tensor and inference *surface* is large (Gradus is a substantial Faber library) while device residency and GPU execution remain compiler and host concerns. A catalogue reader should not take the glyph surface as a shipped serving product.

The project's introductory paper, [Introducing Faber: A Post-Keyboard Language for Automated Authorship and Human Review](https://faberlang.org/papers/00-introducing-faber/), sets out the design.

## Agent tooling.

`https://faberlang.org/llms.txt` is the machine index; `llms-full.txt` is the expanded map. The site publishes an agent guide at `/agents/` and skills for install, language, packages and corpus. `faber explain` answers glyphs, keywords, grammar terms and diagnostic codes. The inclusion claim is the design intent — agents as authors of a locale-rendered, mechanically predictable HIR, with an English keyword surface chosen for model probability — plus that shipped tooling, not a runtime chatbot wrapped around another language.
