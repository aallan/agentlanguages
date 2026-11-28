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
compilation_target: Portable Psi bytecode and native x86-64 and ARM64 machine code
license: MIT OR Apache-2.0
maturity: working_compiler
date_appeared: "2026-05"
agent_tooling:
  - "Built-in package authoring guides (omega packages)"
  - SKILL.md
  - AGENTS.md
key_idea: |
  Omega represents a program as a closed graph of state machines. Build files
  centralize trust by recording exactly which assumptions the program relies on,
  including the guarantees it expects from operating system APIs. Given those
  assumptions, the compiler checks which paths can crash, which are proved to
  terminate, and which can reach privileged system operations. These checks
  rule out classes of supply-chain attacks and crashes while letting programs
  run at native speeds.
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

Omega’s goal is to eliminate crashes, deadlocks, supply-chain attacks, and other common failures in systems software so developers can focus on the problems they set out to solve. It aims for performance on par with C and stronger safety guarantees than Rust. The compiler is pre-alpha, and those goals are still ahead of the implementation.

Omega combines a systems language with a mathematical proof language. Programs form closed graphs of state machines, so a property declared on a public API constrains the code it calls, including its dependencies. An author can require that a call never crashes, prove that a computation terminates, or restrict which operating system services a package can reach. An agent changing the implementation has to preserve those properties for the program to compile.

## What it looks like.

Omega’s designers believe verification should extend all the way down to the machine instructions. Consider an assembly routine that copies a 16-byte packet header. The caller must establish that the packet contains at least 16 bytes. The assembly must write within the destination and use an aligned instruction only on a path where alignment is known. Writing the instructions by hand gives the programmer control over the generated code while keeping those obligations in force. [Checked inline assembly](https://github.com/CathedralOS/Omega#checked-inline-assembly)

Some assumptions belong outside the program. An application can check how it calls an operating system API, but it still trusts the OS to honor its contract. Omega’s Build files make that trust explicit and auditable. This is one reason the authors are co-developing **Cathedral**, an early-stage open-source operating system: writing the kernel in Omega would let them check some of the guarantees that an application currently has to take on trust. [Trust boundaries](https://github.com/CathedralOS/Omega#trust-boundaries) · [Cathedral](https://github.com/CathedralOS/Cathedral)
