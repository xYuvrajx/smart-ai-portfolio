---
title: "The Riemann Hypothesis Might Be Solved. Nobody Understands the Proof."
date: "2026-11-25"
author: "Yuvraj"
category: "Science"
tags: ["AI", "Mathematics", "Lean", "Verification"]
description: "A mathematician working with Claude says he has proved the most famous open problem in mathematics. The proof checker's maintainers certified all 17 million lines. His own answer to whether he understands it: 'Not yet.'"
---

"I believe I have, working with Claude, discovered a proof of the Riemann Hypothesis."

That's how Levent Alpöge, a mathematician at Anthropic, announced it last week. If that sentence holds up, it's the biggest result in mathematics in my lifetime. The proof is about **17 million lines** of Lean code, with a four-page note and no paper.

And then, in his own words as quoted by AP: "Does that mean I understand it? Not yet."

## Why this one is different

The Riemann Hypothesis has been open since 1859. It's a claim about where the zeros of a particular function sit, and it turns out to control how the prime numbers are spread out. Huge amounts of number theory are written in the form "*if* the Riemann Hypothesis is true, then…". It's also one of the Clay Institute's seven Millennium Prize Problems.

Quick myth-buster, because it comes up every time: a proof wouldn't break RSA or your bank's encryption. It tells us *how primes are distributed*; it doesn't give anyone a faster way to factor numbers.

## The certificate

Here's what makes this more than another "I solved Riemann" email (mathematicians get those constantly).

On 21 November, the Lean FRO and the Mathlib Initiative, the people behind the proof assistant and its main math library, published this:

> "We hereby certify that both the statement and the proof of the Riemann Hypothesis are correct."

Note the wording: **both the statement and the proof.** That matters. A proof checker only verifies that a proof proves *the statement you wrote down*. If the formal statement quietly says something slightly different from the real conjecture, the check is meaningless. That's the exact failure mode I worried about in September, when an AI produced a Lean-checked answer to the Navier–Stokes problem. This time, the people who know Lean best are vouching for the statement too.

The Clay Institute is more careful. It still lists the problem as unsolved, and its president, Martin Bridson, said reaching "real understanding will be long and difficult."

## Verified, but not understood

This is the part I can't stop thinking about as a software engineer.

For all of history, a proof was something one human could explain to another. It was an argument. You trusted it because people you trusted had read it and understood it.

Seventeen million lines is not an argument you can read. Nobody will ever read all of it. We'll trust it the way we trust a compiler, a type checker, or a test suite: because a machine whose rules we understand says it's correct.

Engineers already live in this world. I work on codebases where no single person understands every line, and we ship anyway, because the tests pass, the types check, and the system behaves. What we've learned the hard way is that "the checker is happy" and "we understand what this does" are two different things. The gap between them is where the surprises live.

| | Traditional proof | This proof |
|---|---|---|
| Length | Pages | ~17 million lines of Lean |
| How you trust it | Experts read and understand it | A proof checker verifies every step |
| What you learn from it | The idea behind it | Not yet known |

## My take

I believe the certificate. Lean is about as strict as checkers get, and the people certifying it have every reason to be careful. If I had to bet, I'd bet the Riemann Hypothesis is now proved.

But I agree with Clay too. The point of proving something was never just to know it's true; it was to understand *why*, because the why is what unlocks the next hundred theorems. Right now we have the answer and none of the understanding.

So mathematics just got a new job, and it looks a lot like code review: take a huge, correct, machine-written artifact and work out what it's actually doing. We've had the September result, and now this. I suspect the next few years of mathematics will be less about finding proofs and more about reading them.
