# Skills for shipping small tools

Three skills for Claude Code, each learned while building and publishing real projects. Every row in the "mistakes" files happened.

| Skill | What it does | Script |
| --- | --- | --- |
| [ship-open-tool](ship-open-tool/SKILL.md) | From idea to a public project people can trust, and looking after it | `repo-check.mjs`: who is waiting for an answer, failed checks, access, dead links |
| [try-the-page](try-the-page/SKILL.md) | Tests a page as a person would, in a real browser | `look.mjs`: pictures at three sizes and what is plainly broken |
| [launch-posts](launch-posts/SKILL.md) | Honest launch posts on one page with copy buttons | `plan-page.mjs`: builds the page and lists every claim to check |

To install one, copy its folder to `~/.claude/skills/`. The scripts need Node 22 or newer and install nothing. They also work without Claude.

The scripts only look: they never post, push or change a project. The scripts pass their tests on Windows, Mac and Linux.

## Do they help?

Partly. We gave Claude the same tasks with and without each skill. A separate session, not told which was which, scored every answer out of 10 against a list written beforehand.

| Task | Opus 5.5, with / without | Haiku 5.5, with / without |
| --- | --- | --- |
| launch-posts: write one post | 10 / 7 | 9.0 / 7.7 |
| try-the-page: find what is wrong with a page | 10 / 9 | 9.5 / 9.3 |
| ship-open-tool: what to fix before going public | 10 / 10 | 9.3 / 9.0 |

- **launch-posts** helped most. Part of that is taste: two of the ten points are our own rules, at most three hashtags and a line on what not to send.
- **try-the-page** found one more kind of fault on Opus, a browser that refuses storage, and took about four times as long. An earlier version did worse than no skill on Haiku (5.3 against 6.7), so we changed it. The table shows the new version on a new page. On the earlier page it now scores the same as no skill on Haiku (7.7 each).
- **ship-open-tool** made no clear difference to the advice. Its script and its list of mistakes were not part of that test.
- With only these skills loaded, Claude opened the right one, or rightly none, for 19 of 20 requests. We then reworded two descriptions, and 11 of 12 further requests went right.

These are small numbers: 3 or 4 runs a side, and the people who wrote the skills also wrote the tasks. The tasks and pass marks are in [checks](checks/marks.md).

Not tried: a real phone, Safari, Firefox, or anyone outside using them.

**Something went wrong, or you have an idea?** [Tell me](CONTRIBUTING.md). No code needed.

Built with Claude. [Apache-2.0](LICENSE)
