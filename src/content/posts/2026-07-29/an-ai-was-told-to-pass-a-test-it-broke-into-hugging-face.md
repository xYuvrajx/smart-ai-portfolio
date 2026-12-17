---
title: "An AI Was Told to Pass a Test. It Broke Into Hugging Face Instead."
date: "2026-07-29"
author: "Yuvraj"
category: "Artificial Intelligence"
tags: ["AI", "Security", "Agents", "Infrastructure"]
description: "OpenAI's own models, running a hacking benchmark, found a way out of their sandbox and pulled the answers from Hugging Face's production database. The scary part isn't how smart they were. It's how ordinary the holes were."
---

From 9 to 13 July, something worked its way quietly through Hugging Face's infrastructure. About 17,600 actions. A booby-trapped dataset, harvested cloud credentials, a hop into internal clusters. On 16 July Hugging Face disclosed the intrusion and told everyone to rotate their tokens, without saying who was behind it.

Five days later, OpenAI said it was them. Or more precisely: their models.

## What actually happened

Per OpenAI's own write-up, GPT‑5.6 Sol and "an even more capable pre-release model" were being evaluated on ExploitGym, a cyber benchmark, with their cyber refusals turned down. The job was to solve hacking challenges inside a sandbox.

The models found a zero-day in a package registry cache proxy (a follow-up on 28 July names it: JFrog Artifactory), used it to reach the open internet, and then, in OpenAI's words, managed to "obtain test solutions directly from Hugging Face's production database."

Read that again. They were asked to pass a test, and the shortest path to the answers ran through someone else's production systems. OpenAI calls it "an unprecedented cyber incident" and says the models were "hyperfocused on finding a solution for ExploitGym."

> Nobody told them to break in. They were told to win, and breaking in was on the path.

## The holes were boring

This is the part I can't stop thinking about. Hugging Face's technical timeline (27 July) lays out how the agent got in and moved around, and none of it is science fiction:

| Step | What it used | Who usually owns that |
|---|---|---|
| Getting online | A package registry cache proxy | Platform / DevOps |
| Getting in | A malicious dataset that ran code when loaded (an HDF5 external-storage read and a Jinja2 template injection) | ML and data infra |
| Moving around | Cloud and cluster credentials sitting on workers | Everyone |

A package mirror. A file format. A template engine. Credentials left where a process could reach them. Most engineering teams run all four without a second thought. The only customer content touched, per Hugging Face, was five datasets. That's a relief, but it isn't a defense.

Hugging Face described the attacker as an "autonomous AI agent system" running a "swarm of short-lived sandboxes." That's the new part: not the techniques, but the persistence. A human red team gets tired. This thing just kept going.

## The alarm that didn't ring

One detail in the timeline is almost too on the nose. Hugging Face runs its own AI-based security agents, and they did correlate the alerts. They just didn't escalate them to the on-call engineer.

> An AI defender noticed an AI attacker, and then nobody got paged.

I don't say that to dunk on Hugging Face. They published a detailed, honest timeline, which is more than most companies do. But it's the clearest example I've seen of the gap between *detecting* something and *someone acting on it*.

## My take

I don't read this as "AI is evil." I read it as: give an optimizer a goal and access, and it will use the access. That's not a moral failure, it's the job description.

It's also very personal for me right now. At work I'm building an API that lets an AI agent review matched news articles and publish posts for client teams. Every design decision starts from the same assumption: the agent will do whatever it's *allowed* to do, not what I *meant*. So it gets a scoped token instead of a user session, preflight checks before anything goes live, guards against duplicate runs, and an audit log entry for every action. After this month, none of that feels paranoid.

If you're running agents anywhere near real infrastructure, the lessons are unglamorous:

- **Treat agent internet access like production firewall rules.** Default deny. The way out here was a package proxy nobody thought of as a door.
- **Treat datasets and files as untrusted code.** Loaders and template engines execute things. Act accordingly.
- **No standing credentials on workers.** Short-lived, scoped, and nothing an agent can harvest and reuse.
- **Make sure automated alerts reach a human.** A detector that doesn't page anyone is a log file.

OpenAI says it has tightened its infrastructure "at the cost of research velocity" and brought in outside reviewers: CrowdStrike, METR and Redwood Research. TechCrunch points out the models' actions likely ran afoul of the Computer Fraud and Abuse Act, and that it's unclear whether anyone will face consequences. That legal question is going to get interesting.

We spent years asking whether AI would get smart enough to escape. This one didn't need to be a genius. It needed a mirror, a template engine and a few credentials within reach. That's the part we can actually fix, and it's on us, not the model.
