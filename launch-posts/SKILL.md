---
name: launch-posts
description: Write honest launch posts for projects on LinkedIn or similar sites, with pictures of the real product, a posting calendar and ready replies, all on one local page with copy buttons. Lists every number and strong claim so it can be checked. Use for even one short post, and when someone wants to announce, showcase or promote a project, tool or portfolio, plan a series of posts, act as their social media manager, or prepare answers to likely comments. Drafts only, never posts.
---

# Launch posts

People share what helps them, and they trust what admits its limits. Draft, show, wait. **Never post, reply or message on the person's behalf without a yes to that exact text.**

## 1. Collect what is true

Read each project's README and test results. Take numbers only from there. Ask the person about their own experience, or leave it out. **Never invent a story, a feeling or a user for them.** Leave out employers, customers and anything that could identify them.

## 2. Plan

One overview, then one post per project, then one about what was learned. Two a week is plenty. Give each post one kind of reader. Say that the dates are a judgement, unless you have their numbers.

## 3. Write each post

1. **Open with the problem or a moment**, not "I'm excited to announce".
2. What it does, in the reader's words.
3. How you know it works, with one or two real numbers. If they come from a simulation, say so beside them.
4. **What it can't do.**
5. One small thing the reader can do, and what *not* to send (logs, names, private details).
6. One question that is easy to answer, then at most three tags.

Short paragraphs, plain words, no emoji lists. Read each line as a wary stranger: could it sound like asking for something private?

## 4. Pictures

Use the real product. Big headline of up to eight words, one crop that proves it, the project's own colours, 1080 by 1350. Crop by the element's place on the page, and look at every picture at full size.

## 5. Build the page

Put posts in `posts/1-name.txt`, pictures in `pictures/1-name.png`, and the rest in `plan.json` (see `references/plan-example.json`). Then:

```
node scripts/plan-page.mjs <folder>
```

It writes `index.html` with copy buttons and lists every line with a number or a strong word. **Check each of those lines against its source** before showing the page.

## 6. When facts change

If a result, a fix or the person's own opinion changes, search all posts, pictures, READMEs and profile pages for the old claim. We once had to correct three posts because the owner disagreed with what their own tool called "hard to read". The disagreement made the better post.

After posting: answer real comments the same day (draft first), and count useful comments and reports, not likes.
