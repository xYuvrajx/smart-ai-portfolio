---
title: "An AI Says the Equations of Water Can Break. Mathematicians Are Checking."
date: "2026-09-14"
author: "Yuvraj"
category: "Science"
tags: ["AI", "Mathematics", "Physics", "Lean"]
description: "OpenAI says an internal model, running as 10,000 agents for 88 hours, settled one of the seven Millennium Prize Problems, and the answer is the one nobody was hoping for. Here's what that actually means, and what it doesn't."
---

Every weather forecast you've seen, every aircraft wing, every simulation of blood flowing through an artery rests on a set of equations written down in the 1800s: the Navier–Stokes equations. They describe how fluids move. Engineers use them every day.

And for nearly a century, nobody could prove they always make sense.

This month, an AI says it found the answer, and it's not the comforting one.

## The question

In 2000, the Clay Mathematics Institute picked seven famous open problems and put a $1 million prize on each: the Millennium Prize Problems. Only one has been solved so far, the Poincaré conjecture, and its solver turned the money down.

The Navier–Stokes problem asks something that sounds almost too simple: if you start with a smooth, well-behaved fluid in three dimensions and push it with a smooth force, does it *stay* smooth forever? Or can the math produce a "singularity", a point where velocity becomes infinite in finite time, as if the equations themselves break?

Most mathematicians hoped the answer was "it stays smooth." That would mean the equations engineers rely on are well-behaved all the way down.

## What OpenAI announced

On 8 September, OpenAI said an unnamed internal model, which it describes as "significantly more capable than GPT‑6 Astra", ran as roughly **10,000 parallel agents**. It reached its result on 5 September, about **88 hours** into the run, and checking the proof in the Lean proof assistant took **17 more hours**.

The claimed result goes the other way: a smooth fluid at rest, pushed by a smooth force, **can** develop a singularity in finite time. The equations can blow up.

OpenAI says it won't claim the $1 million. On 11 September, the Clay Mathematics Institute said the problem has "apparently been settled", and called its own review "deliberately unhurried."

> For a century the question was "can anyone prove this?" Now it's "can anyone *read* this?"

## Does this break engineering?

No, and it's worth being precise here, because the headlines won't be.

The result is about an idealized mathematical setting: exact equations, infinite precision, and a carefully constructed force acting on the fluid. Most simulations engineers actually run are approximations already: they discretize space and time, often lean on turbulence models, and never get anywhere near infinity. Your weather app will be fine.

What changes is the *foundation*. If the proof holds, the equations themselves can, in principle, produce physically impossible answers. To me that reads as a hint that, at very small scales, the model is missing something real, and that's a genuinely exciting thing for physicists to chase.

## The part that interests me most

Not the fluid. The *process*.

Ten thousand agents grinding for 88 hours, then a formal proof checker signing off on the result. That's not how mathematics has ever worked. Proofs used to be ideas you could explain at a whiteboard, which other mathematicians would then pick apart for years.

As a software engineer, this feels familiar in an uncomfortable way. We already ship systems that no single person fully understands, and we trust them because the tests pass and the type checker is happy. Lean is the strictest type checker there is: if it accepts the proof, the logic holds, *as long as the statement it checked is really the statement you meant*. That last condition is exactly where bugs hide in software, and it's where Clay's slow review should focus.

## My take

I'm genuinely amazed, and I also think Clay is doing exactly the right thing by going slowly. A machine-checked proof is strong evidence. But mathematics isn't just about knowing *that* something is true. It's about understanding *why*, because the why is what lets you solve the next problem.

So here's where I land: the answer to a question that's stood for nearly a hundred years may have just arrived, and the hard work, turning 88 hours of machine search into an idea humans can hold in their heads, is only starting. If the proof holds, the most valuable thing won't be the result. It'll be whatever we learn from reading it.
