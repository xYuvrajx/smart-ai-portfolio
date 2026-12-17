---
title: "A Court Just Designed Instagram's Screen-Time Limits"
date: "2026-08-28"
author: "Yuvraj"
category: "Tech Policy"
tags: ["Big Tech", "Social Media", "Product Design", "Policy"]
description: "Meta just agreed to the largest Big Tech settlement in history. The money is the headline, but the real story is the spec: two hours a day, forced breaks, no notifications during school. Product decisions now come with a court order."
---

For about fifteen years, the most important product decisions on Instagram were made by growth teams. How long you scroll, when you get pinged, whether the app nudges you back at midnight. All of it tuned, tested and shipped by people like me.

This week a group of state attorneys general took that job away, at least for teenagers.

## The biggest Big Tech settlement ever

On 26 August, Washington's attorney general announced what the office calls the "largest Big Tech settlement in history": **$17.1 billion** from Meta, covering 47 states plus DC, Puerto Rico, American Samoa and the Northern Mariana Islands. Texas settled separately, which CBS puts at "roughly $18 billion" in total. The deal also cut short a trial that was underway in Oakland.

The number is enormous. But I keep coming back to the other half of the announcement, because it reads less like a legal document and more like a product spec.

## The spec

For users under 18, per the attorney general's announcement:

| Rule | What it means |
|---|---|
| **2-hour daily limit** | Combined across Instagram and Facebook, not per app |
| **Forced pauses** | At 15, 60 and 90 minutes of use |
| **Night block** | No access from midnight to 6 a.m. |
| **School-day quiet** | No push notifications on school-day weekdays, 8 a.m. to 3 p.m. |
| **Duration** | These terms last five years |

And then there's my favourite clause: the two-hour limit **drops to 60 minutes if Snapchat, TikTok and YouTube adopt comparable terms.**

> That's not a fine. That's a ratchet built into the product roadmap of an entire industry.

## Read it like an engineer

Every line in that table is a pile of tickets, and some of them are genuinely hard.

**"Combined across Instagram and Facebook"** means shared usage state across two apps, in real time, across devices. A teenager with Instagram on a phone and Facebook on a laptop has one budget, and both clients have to agree on how much of it is left.

**"Users under 18"** assumes you know who's under 18. Every age-assurance approach I know of is either easy to lie to or invasive, and now the whole spec rests on it.

**"School-day weekdays"** sounds simple until you ask: whose school calendar? Which timezone? What about holidays, and kids who are home-schooled? Someone at Meta is going to write a very boring service that answers "is it a school day for this user right now?", and it will be wrong in some edge case every week.

I've built alerting and notification systems at work, and the lesson there is always the same: sending a notification is easy. Deciding when *not* to send one is where all the real logic lives. This settlement turns "when not to" into a legal requirement.

## My take

I think the defaults are right. A midnight-to-6 block and no pings during class are things most parents would have asked for years ago. To be fair, Meta did move partway on its own: Instagram's Teen Accounts, launched in 2024, already muted notifications overnight and nudged teens after an hour. But those were reminders and settings, not hard limits, and every hard limit costs engagement, which is the number everyone was measured on.

What bothers me is *how* we got here. This isn't a law that applies to everyone; it's a settlement with one company, for five years. The 60-minute clause is clever precisely because it tries to pull the rest of the industry in without any of them signing anything. That tells you how patchy the whole approach is.

There's also a lesson for those of us who build products, not just for Meta. The engagement playbook (infinite feeds, variable rewards, perfectly timed notifications) was always a set of engineering choices. Now there's a $17.1 billion receipt showing what those choices can cost when they're pointed at kids.

> If your metrics only go up when your users lose sleep, the metric is the bug.

Five years from now this spec expires. I'd love for the takeaway by then to be that nobody needed a court to write it.
