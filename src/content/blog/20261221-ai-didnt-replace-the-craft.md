---
title: "AI didn't replace the craft. It gave us room to think"
description: >
  I built three AI agents for my engineering teams to fix issues, review pull requests, and look after our end-to-end tests. Here's how they worked, how they earned our trust, and what I'd do again.
date: 2026-12-21
heroImage: ./blog-assets/20261221-ai-didnt-replace-the-craft.png
alt: AI didn't replace the craft. It gave us room to think
tags:
  - Agentic Workflows
  - Engineering Leadership
---

Most engineering teams are being told to adopt AI. Not many are being told how. In my last role, I led product engineering teams while staying hands-on in the code, and I built three agents to take on work that kept pulling us away from the harder problems. In this post, I'll share what each one did, how we learned to trust them, and what I'd do again.

A quick disclaimer. This was internal work, so I'm keeping some details general and leaving out the names of our tools. The numbers I share are rounded.

## Why we started

We had three problems that probably sound familiar. Small fixes ate up senior engineers' time. Pull requests waited too long for review. Our end-to-end tests failed often enough that somebody always had to go find out why.

I felt all three in my own work, which made it easier to know what a good solution looked like.

## From task to pull request

The first agent took customer support issues and turned them into solutions. In the past, somebody triaged a new issue, then an engineer read it over and did the work. But several of our tasks already had the steps to reproduce, what was going wrong, and enough detail to solve on their own.

So I started with those. Once I decided a task was a good candidate, I tagged it with a label and my agent picked it up. It read the details and worked out which playbook to use. Its first job was to reproduce the issue, or at least understand how to fix it. Only then did it write a plan.

The plan is where I had to decide how much freedom to give it. I had the agent classify its own work by risk.

- **High risk** always came back to me for a thorough review before the agent went any further.
- **Medium risk** got me a heads up, but the agent went ahead and started.
- **Low risk** it had permission to work through without checking in.

The agent had permission to ship its work, but it had to go through our agentic software development life cycle to do it. That still included code review, so somebody else had to sign off on every pull request before it landed.

When the work was done, the agent opened a pull request and verified it. It checked that we got the results we expected and ran the relevant unit tests, including for areas only loosely related to the change. The goal was a fix with zero regressions. Some backend issues, like inbound webhooks, couldn't be fully proven ahead of time, so we verified those once they were deployed to our QA environment. The risk there was low because we could revert quickly.

A task wasn't done until we had proof that the solution worked, and that proof came attached to the work. A behavior change came with a video, and a visual change came with screenshots. For API changes, the agent ran live curl requests and documented the responses.

For medium and high risk, that proof is what I reviewed myself. I didn't always read the underlying code, but I did when I thought there could be security implications. I had confidence in the rest because of the standards my team had put together. My agent applied them rigorously in its own review process to avoid code smells and architectural anti-patterns, based on decisions we had already made.

## Reviewing pull requests

The review agent started out simple. We kept a watchlist of engineers we didn't share much context with yet, and the agent did a surface-level check of their pull requests for red flags. It also classified the risk, and if something was truly risky, it flagged it to me.

That worked for a small team with a lot of shared context. But other teams were sending us 20 to 30 pull requests a day, and the backlog kept growing. We didn't have that same history with everyone, and a surface-level check wasn't enough. It was time to make the agent much more comprehensive.

I had it study reviews I had done by hand to learn what I look for, and I connected it to an internal standards engine that identified the core issues we cared about as a company. I told it to skip the nitpicks and focus on behavior, structure, and the core things we needed to pay attention to. It posted suggestions straight to the author so they could get started, but it didn't approve anything. Every review still came to me with its evidence, and we hadn't moved past that step by the time I left.

A proper review needed a more capable model, and at first it cost about $8 per pull request. After a couple of days, that was down to roughly $1.30. Each review was coming in about 10 cents cheaper than the last as the agent got better context and clearer rules.

My own team's pull requests went through the same reviewer, and it caught real issues in our work too. They were minor, but they were worth flagging.

## Looking after our end-to-end tests

We had made a big push for quality and shipped thousands of new end-to-end tests. Unfortunately, they weren't reliable. Something failed every day, sometimes because of infrastructure and sometimes because of the tests themselves. A separate project took care of most of the infrastructure problems. After that, it was time to get to zero failures.

I showed the agent several tests we thought were good and explained what we liked about them. I added the rules our team had already written for tests. Then I gave it the tools an engineer would open to investigate a failure, including our written test cases, the history of our test runs, a browser it could drive, and our logs and traces.

Every day it went through the latest runs and sorted out what it found.

- **The test failed every time.** That usually pointed to the test itself, so the agent investigated and put together a fix.
- **The test failed some of the time.** The agent looked for a recent change that could explain it, then tagged the people who landed it. They decided whether to revert, fix forward, or update the test.
- **It looked like the backend or infrastructure.** These were the hardest to identify. The agent compared the failure with our traces and reported what it found. Usually the problem had already recovered by itself. We had two runs a day, so the first would fail, the second would pass, and we'd look into whether there was any scaling we could do.

It also caught a few changes to our APIs, and it could check our feature flag configuration to work out why a test had started failing. Sometimes the test was right and the product had changed. The agent couldn't always know if somebody meant to do that, so it asked a person.

We got to zero failures just a few days after we started using the agent. A few days after that, both of the day's runs came back with zero failures for the first time ever. The number still moved around as more code landed, but the agent kept up with the changes and kept us honest about regressions.

## How they earned our trust

I expected to have a good disaster story for this section, but I don't. The task agent and the testing agent were reliable from early on, and I don't know of a major miss from either one. Most of the problems showed up early in the review agent, while I was still checking its work. Sometimes it would ignore one of our standards and not push back on the author.

We trained that out of it over time with daily retrospectives. We'd go over the common mistakes it was making and commit each lesson to a skill, a rule, or its memory. Which one we picked depended on how reliably it got the agent the right context when it needed it.

The most common correction was for being too careful. An agent would stop and ask for a person when it didn't need one. We'd look at it and say, "You don't actually need a human here. Here's how you could have proven this yourself." We corrected those in the moment, and the agent moved forward. If an agent is going to be wrong, I'd much rather it be wrong in that direction.

I don't think that reliability was luck. Picking a model that was capable enough for the task mattered, but how we used it mattered more. Each agent had a narrow job. Each one learned from work we had already decided was good. Each one had a clear point where it had to stop and get a person. We gave them more room as they proved themselves, the same way you would with a new teammate.

## What we did with the time

Some of my engineers had been losing hours a day to test failures while still being on the hook for their product work. With the agent watching the runs, they only got pulled in when they were needed. Reviews went from hours a day to minutes, because an engineer could start from what the agent had already found.

That time went into the work I'd want an engineer thinking about. They spent more of it on specs and docs, figuring out which problems to solve and how to solve them, while their agents worked on the code. That's the part I care about most. The agents didn't make anyone less of an engineer. They cleared out the work that was keeping good engineers from doing the hard parts.

## If you're starting now

- **Start with one narrow job.** Pick something with clear inputs and an obvious finish line. Our best early tasks were the ones a person could have solved from the description alone.
- **Write down what good looks like first.** Your standards, your best tests, and your past reviews are what the agent learns from. If those only live in people's heads, start there.
- **Agree on risk before you hand over control.** High, medium, and low was enough for us. What matters is that everyone knows which changes always need a person.
- **Check its work before you let it act.** Have it make suggestions for a while and compare them with what you would have said.
- **Keep a person accountable.** I told junior engineers in [a talk last year](/blog/20250129-from-junior-to-staff-slides/) that they need to be able to defend everything the AI outputs. That applies to the rest of us too.

If I could do one thing differently, I'd start sooner. We took way too long to make these changes, and they were game changing for us.

None of this is new advice. Clear tasks, good tests, written standards, and careful reviews made teams better long before agents showed up. AI just rewards you more for having them.

I'm looking for my next role, either as a Staff or Principal engineer or as a Director or Senior Engineering Manager, building real-time, collaborative products with AI built in. If that sounds like your team, or you just want to compare notes on agents, my [LinkedIn](https://www.linkedin.com/in/dustinsgoodman/) DMs are open.
