---
name: BuildLang
camp: verification
spans_camps:
  - syntactic
one_liner: "Self-hosted, effect-typed deterministic systems, GPU shader, and RTL compiler with linear ownership, a six-engine verifier with Lean 4 export, token-compact colon functions, and freestanding zero-libc binaries."
url: https://harperz9.github.io/buildlang.html
repo: HarperZ9/buildlang
paper: null
author: Zain Dana Harper
implementation_language: Rust (Stage-0 host compiler in compiler/) and BuildLang (Stage-2/Stage-3 fixed-point self-hosted compiler in universe/selfhost/)
compilation_target: Freestanding zero-libc ELF64 (Linux x86-64 and ARM64), PE64 (Windows x64), Mach-O (macOS ARM64), WebAssembly, 5-backend GPU Shader IR (SPIR-V, DXIL, WGSL, MSL, PTX), and Verilog RTL
license: AGPL-3.0-only
maturity: working_compiler
date_appeared: "2026-03"
agent_tooling:
  - AGENTS.md, .claude/ configuration, llms.txt, discover.json, and skills/ shipped in the repository
  - Canonical single-pass formatter fixpoint verification (buildc fmt --check)
  - Six-engine formal verifier (buildc prove) with automated Lean 4 theorem export
  - E-graph superoptimiser proof certificates (--emit-cert and verify-cert)
  - Static capability, ownership, and resource analyser (buildc analyze, --strict-ownership)
  - Multi-language Rosetta AST migrator and binary lifter (port and debuild)
key_idea: |
  BuildLang treats token economy and formal verification as complementary
  constraints rather than opposing camps. Every effectful signature declares
  its capability row (`~ Console`, `~ FileSystem`, `~ Network`, `~ Foreign`),
  Polonius CFG and Austral linear ownership checks run without a garbage
  collector, and `buildc prove` discharges obligations locally or exports
  them to Lean 4 alongside machine-checkable superoptimiser rewrite
  certificates. For dense algorithmic kernels, colon-equation functions infer
  slice borrows and checked 64-bit integer returns without dropping shared
  identifier names, compiling at `-O 3` into freestanding zero-libc binaries.
benchmark:
  label: "Language Index"
  url: https://language-index.parkerrhunt.workers.dev/
crossrefs:
  - slug: sweat
    name: Sweat
    camp: verification
    relation: "Both compile without libc or a garbage collector into compact native binaries on Linux, macOS, Windows, and WebAssembly, and require functions to declare their side effects in the signature. Sweat uses a custom native backend and an explicit-state trace model checker; BuildLang combines a Stage-0 Rust and Stage-3 fixed-point BuildLang toolchain with e-graph rewrite certificates, Lean 4 export, GPU shader backends, and Verilog RTL."
  - slug: rattle
    name: Rattle
    camp: verification
    relation: "Both target verified systems code written primarily by models. Rattle writes contracts and proofs in its own dependent type assistant (AnTT) over a Rust-shaped surface targeting x86-64 Linux; BuildLang pairs signature-level capability rows (`~`) and linear ownership with `buildc prove`, Lean 4 proof export, and multi-architecture freestanding CPU, GPU, and RTL targets."
  - slug: h0
    name: H0
    camp: syntactic
    relation: "Cross-camp contrast on token cost. H0 compresses programs by replacing names and keywords with positional registers and Hangul syllables; BuildLang's colon-equation syntax (`q0 n:...`, `$s` byte length, `[257]table` stack arrays) reduces token count across `o200k_base` and `cl100k_base` while retaining full readable variable names as a canonical `buildc fmt` fixpoint."
  - slug: zero
    name: Zero
    camp: verification
    relation: "Both emit sub-10 KiB freestanding native executables with explicit authority boundaries rather than ambient I/O. Zero threads capability values through `main` and centres its agent loop on JSON repair plans; BuildLang attaches capability rows (`~ Console + Environment`) directly to function types and gates compilation on ownership, bounds, overflow, and proof-certificate checks."
history:
  - when: "Mar 2026"
    what: "Public repository opens at HarperZ9/buildlang under AGPL-3.0-only with capability-typed effect signatures (`~`) and deterministic native compilation."
  - when: "Dec 2026"
    what: "Adds zero-JS WebAssembly (`web_surface`), the six-engine `buildc prove` verifier with Lean 4 export, colon-equation kernel syntax, and four-target freestanding zero-libc binaries; enters the independent Language Index benchmark across 96 matched programs and 18,580 checked answers."
---

## The thesis.

BuildLang (`buildc`) starts from the observation that agent-authored systems software fails in two places at once: bloated surface syntax wastes context tokens and invites hallucinated boilerplate, while unchecked native toolchains let subtle overflow, aliasing, or ambient-authority bugs compile silently into machine code. Rather than choosing between a token-compressed surface and a proof-checked systems compiler, BuildLang folds both into one language.

Pure algorithmic kernels can be written in a single-line colon-equation form that `buildc fmt --check` enforces as a byte-exact canonical fixpoint while keeping human-readable variable names. At module and system boundaries, functions must declare every external capability they touch (`~ Console`, `~ FileSystem`, `~ Network`, `~ Environment`, `~ Process`, `~ Foreign`), pass Polonius CFG and Austral linear ownership checks (`--strict-ownership`) with no garbage collector, and retain checked 64-bit signed arithmetic and bounds traps even in freestanding `-O 3` builds.

<p class="pullquote">Declare every capability, compute the same bit-level answer on every target, and carry a proof certificate checkable offline.</p>

## What it looks like.

<div class="code-sample">
  <div class="code">
<pre><span class="cm">// Colon-equation kernel: checked i64 arithmetic, $s byte length, stack [257]table</span>
<span class="kw">unique</span> s:size<span class="op">=</span><span class="sl">$s</span> [<span class="num">257</span>]table i<span class="op">=</span><span class="num">0</span> v<span class="op">=</span><span class="num">0</span> <span class="kw">while</span> i<span class="op">&lt;</span>size{x<span class="op">=</span>s[i]<span class="op">-</span><span class="num">48</span> <span class="kw">if</span> table[x]<span class="op">==</span><span class="num">0</span>{v<span class="op">++</span> table[x]<span class="op">=</span><span class="num">1</span>} i<span class="op">++</span>} v
<!-- -->
<span class="kw">fn</span> main() <span class="ct">~ Console + Environment</span> {
    c <span class="op">:=</span> args_count();
    <span class="kw">if</span> c <span class="op">&lt;</span> <span class="num">2</span> {
        <span class="kw">return</span>;
    }
    let a: <span class="ty">String</span> <span class="op">=</span> args_get(<span class="num">1</span>);
    println!(<span class="str">"{}"</span>, unique(<span class="op">&amp;</span>a));
}</pre>
  </div>
  <p class="caption">A token-compact colon function alongside an effect-typed entry point. Indexing <code>s[i]</code> and reading <code>$s</code> infer <code>s</code> as <code>&amp;str</code>, <code>[257]table</code> allocates a zeroed 257-element <code>i64</code> array on the stack, and <code>~ Console + Environment</code> restricts <code>main</code> to standard output and command-line arguments.</p>
</div>

## Distinctive moves.

- **Capability effect rows on every signature.** Side effects are declared after `~` on function definitions (`~ Console`, `~ FileSystem`, `~ Network`, `~ Foreign`). A function without an effect row cannot perform ambient I/O or invoke foreign bindings without failing type and capability checking.
- **Readable token density without De Bruijn slots.** Colon-equation functions (`q0 n:x=n v=0 while x>0{x/=5 v+=x} v`) infer `&str` parameters from `$s` or `s[i]`, default returns to checked `i64`, bind locals lexically on first `=`, and allocate zeroed stack arrays via `[257]table`. Unlike single-letter register tapes or De Bruijn slot grammars, the surface preserves shared variable names while averaging 38.6 `o200k_base` tokens per kernel across the 96-program Language Index suite.
- **Freestanding zero-libc native binaries with checked arithmetic.** When a program uses integer, slice, argument, and buffered standard-output operations, `buildc -O 3` emits a two-segment freestanding ELF64 on Linux x86-64 (`3.48 KiB` for single kernels; `29.03 KiB` and `48.0 KiB` median peak RSS for all 96 Language Index programs, with zero dynamic imports) and a zero-CRT Windows x64 PE64 importing only `KERNEL32.dll` (`7.00 KiB` single kernel; `16.50 KiB` 96-program suite), while keeping hardware overflow traps (`__builtin_add/sub/mul_overflow`), division-by-zero checks, and slice bounds checks enabled.
- **Offline verification and rewrite certificates.** `buildc prove` runs a built-in six-engine formal verifier without requiring an external Z3 installation and exports proof obligations to Lean 4 (`proofs/`). At the optimisation layer, `--emit-cert` and `verify-cert` emit and check e-graph superoptimiser certificates (`buildlang.superopt-cert/v1` and `buildlang.gpu-tv-cert/v1`).
- **Single-language span from CPU and WebAssembly to GPU shaders and RTL.** Beyond native executables and zero-JS WebAssembly (`stdlib/web_surface.bld`), the compiler lowers typed kernels through a five-backend GPU Shader IR (SPIR-V, DXIL, WGSL, MSL, and PTX) and emits synthesisable Verilog RTL.

## Maturity.

BuildLang ships precompiled release toolchains (`buildc`, `qdb`, and `port`) with SHA-256 verification scripts (`install.sh` and `install.ps1`) for Linux x86-64, Windows x64, and macOS, alongside `cargo install buildlang --locked`. In the repository, `compiler/` contains the Stage-0 production compiler written in Rust, while `universe/selfhost/` tracks the Stage-2/Stage-3 fixed-point self-hosted compiler in BuildLang, accompanied by an independent Docker and clean-machine reproduction suite (`reproduce/` and `Dockerfile.reproduce`).

In the independent [Language Index](https://language-index.parkerrhunt.workers.dev/) benchmark (Edition 10, 20 December 2026, 96 matched programs across 92 implementations), BuildLang ranked second overall at `76.00` (`0.385 ms` median elapsed, `0` failing launches across `18,580` checked answers), behind Metal (`78.01`) and ahead of Omega (`70.95`), H0 (`69.40`), Sweat (`64.58`), Rattle (`63.39`), Truss (`58.18`), C (`50.00`), Zig (`45.23`), and Rust (`39.42`). On the project's [updated colon-syntax reproduction](https://harperz9.github.io/language-index.html) against the Edition 8 harness, the two-segment zero-`.bss` linker pass reaches `79.90` overall (`69.44` Speed, `97.71` Memory at `48.0 KiB` median `VmHWM`, and `72.55` Source). The repository is licensed under `AGPL-3.0-only`, which restricts proprietary redistribution compared with MIT or Apache-2.0 peers, and its third-party package ecosystem outside the monorepo remains early.

## Agent tooling.

The repository includes `AGENTS.md`, `.claude/` configuration, `llms.txt`, `discover.json`, `codemeta.json`, `.well-known/` metadata, and reusable agent workflows under `skills/`. Agents check formatting deterministically via `buildc fmt --check`, run static capability and linear-ownership audits with `buildc analyze` and `--strict-ownership`, discharge contracts or export Lean 4 theorems with `buildc prove`, and validate optimisation passes via `--emit-cert` and `verify-cert`. The companion `port` and `debuild` tools translate across a 46-language Rosetta AST hub and lift unencrypted x86-64 binaries into structured BuildLang modules for automated migration and differential testing.
