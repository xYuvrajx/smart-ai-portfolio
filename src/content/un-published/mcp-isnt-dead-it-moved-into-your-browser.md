---
title: "MCP Isn't Dead. It Just Moved Into Your Browser."
date: "2026-06-23"
author: "Yuvraj"
category: "Developer Productivity"
tags: ["MCP", "Web Development", "AI", "Developer Tools"]
description: "A month ago I argued MCP was load-bearing and unfinished, not dead. Then Google I/O shipped WebMCP — a browser web standard for exposing tools to agents. Turns out 'becoming infrastructure' looks exactly like this."
---

A few weeks ago I wrote that the Model Context Protocol wasn't dead — just stuck in an awkward adolescence, load-bearing and unfinished, getting dunked on precisely *because* it mattered. I half-expected to eat those words. Instead, Google I/O 2026 went and made the point for me: MCP's core idea just landed in the browser as a web standard called **WebMCP**.

When a pattern jumps from "controversial dev tool" to "proposed web platform API," that's not a thing dying. That's a thing becoming plumbing.

## What WebMCP actually is

The pitch is simple and, honestly, a little obvious in hindsight. Today an MCP server is a separate process you run to give an agent tools. WebMCP says: let the *website itself* expose tools directly to a browser-based agent. A page can offer up JavaScript functions and HTML forms as structured, machine-callable "tools," so an agent acting in your browser calls a clean function instead of guessing its way through your DOM.

It shipped as an origin trial in Chrome 149 — so it's real and testable, not a slide. And it didn't come alone:

- **Chrome DevTools for Agents** — agents get direct access to console logs, network traffic, and the accessibility tree. Available now for 20+ coding agents.
- **Prompt API** — stable in Chrome 148, running Gemini Nano on-device with multimodal input and structured JSON output.

That's a coherent bet: the browser is becoming an agent runtime, and it needs a standard way for sites to say "here are my capabilities."

## Why this is the right shape

The single best thing about MCP was never its ergonomics — I've complained about those plenty. It was that MCP is *open and vendor-neutral*. WebMCP inherits exactly that virtue and drops it where it matters most.

> Screen-scraping is how agents fail. A site that exposes real tools is a site an agent can use without hallucinating a button that isn't there.

Think about how agents interact with web apps right now: they read pixels and DOM nodes and *infer* what's clickable. It's brittle, it's slow, and it breaks every time you ship a redesign. WebMCP replaces "guess the UI" with "call the documented function." For anyone who's watched an agent fat-finger a checkout flow, that's the difference between a toy and a tool.

## The part I'm watching nervously

I'd be a hypocrite if I cheered a new agent-tooling standard without flagging the obvious: this is a *capability* surface, and capability surfaces are attack surfaces. A page that can hand tools to an agent is a page that can hand *bad* tools to an agent. The whole indirect-prompt-injection problem chasing agentic browsers right now applies here in full.

So the same critique I aimed at MCP applies to WebMCP on day one: get the security model right *before* it's everywhere, not after. Enforce scoping, make capabilities explicit and revocable, and assume every page is hostile until proven otherwise.

## My take

This is the most encouraging thing I've seen in agent tooling in a while — and the clearest proof that the "MCP is dead" crowd were reading the wrong signal. Ideas don't become standards because they're flawless. They become standards because enough people need the problem solved that the rough edges are worth filing down in public.

MCP went from a thing developers loved to hate to a thing the browser is adopting natively. That's not a funeral. That's a promotion.
