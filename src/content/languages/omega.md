---
name: Omega
camp: verification
spans_camps: []
one_liner: "Omega is a systems language for high-performance code and mathematical proofs, with checked state-machine contracts and safe inline assembly that requires no general-purpose unsafe escape hatch."
url: https://github.com/CathedralOS/Omega
repo: CathedralOS/Omega
paper: null
author: Zachary Canann and Jarod Castillo
implementation_language: Rust
compilation_target: "Portable Psi bytecode, interpreted; native x86-64 and ARM64 code in progress"
license: MIT OR Apache-2.0
maturity: early_implementation
date_appeared: "2026-05"
agent_tooling:
  - AGENTS.md
  - "omega-language SKILL.md"
key_idea: |
  Omega represents a program as a closed graph of state machines. Build files
  centralise trust by recording exactly which assumptions the program relies on,
  including the guarantees it expects from operating system APIs. Given those
  assumptions, the compiler checks which paths can crash, which are proved to
  terminate, and which can reach privileged system operations. The project
  aims for these checks to rule out classes of supply-chain attacks and crashes
  while letting programs run at native speed.
crossrefs:
  - slug: hale
    name: Hale
    camp: verification
    relation: "Both compilers use a graph of the whole program to answer reachability questions. Hale can check whether one component can reach another. Omega can check whether a call, through any of its dependencies, can reach a privileged operation such as writing a file, and whether the Build permits that access."
  - slug: thermite
    name: Thermite
    camp: verification
    relation: "Both languages make the evidence behind safety claims available for review. Thermite records how each contract was established, including proof, bounded checking, or runtime enforcement. Omega’s Build records the assumptions the program trusts, and its compiler checks state-machine contracts under those assumptions."
---

## The thesis.

Omega’s goal is to eliminate crashes, deadlocks, supply-chain attacks, and other common failures in systems software so developers can focus on the problems they set out to solve. It aims for performance on par with C.

Omega combines a systems language with a mathematical proof language. Programs form closed graphs of state machines, so a property declared on a public API constrains the code it calls, including its dependencies. An author can require that a call never crashes, prove that a computation terminates, or restrict which operating system services a package can reach. An agent changing the implementation has to preserve those properties for the program to compile.

[The README](https://github.com/CathedralOS/Omega#omegas-big-bets-) lists seven bets behind the design. One is that coding intelligence becomes powerful and cheap, and Omega’s response is to “design around checking abundant generated code, not merely making it easier to write.”

## What it looks like.

Omega’s designers believe verification should extend all the way down to the machine instructions. Consider an assembly routine that copies a 16-byte packet header. The caller must establish that the packet contains at least 16 bytes. The assembly must write within the destination and use an aligned instruction only on a path where alignment is known. Writing the instructions by hand gives the programmer control over the generated code while keeping those obligations in force. See [checked inline assembly](https://github.com/CathedralOS/Omega#checked-inline-assembly-).

Some assumptions belong outside the program. An application can check how it calls an operating system API, but it still trusts the OS to honour its contract. Omega’s Build files make that trust explicit and auditable. This is one reason the authors are co-developing **Cathedral**, an early-stage open-source operating system: writing the kernel in Omega would let them check some of the guarantees that an application currently has to take on trust. See [trust boundaries](https://github.com/CathedralOS/Omega#trust-boundaries-) and [Cathedral](https://github.com/CathedralOS/Cathedral).

## Maturity.

The README describes Omega as pre-alpha. The Rust compiler, interpreter, and package manager are under active development, the language design is ahead of its implementation, and native code generation is not finished. Programs lower to Psi, a portable intermediate form that the bundled interpreter runs.

## Agent tooling.

`AGENTS.md` is the instruction file for coding agents working on the compiler, and skills for that work live in `.agents/skills/`. One of them, `omega-language`, points an agent at the current syntax and semantics and has it check every example against the compiler. It runs only when a user asks for it by name.
