# Skills for shipping small tools

Three skills for Claude Code, each learned while building and publishing real projects. Every row in the "mistakes" files happened.

| Skill | What it does | Script |
| --- | --- | --- |
| [ship-open-tool](ship-open-tool/SKILL.md) | From idea to a public project people can trust, and looking after it | `repo-check.mjs`: who is waiting for an answer, failed checks, access, dead links |
| [try-the-page](try-the-page/SKILL.md) | Tests a page as a person would, in a real browser | `look.mjs`: pictures at three sizes and what is plainly broken |
| [launch-posts](launch-posts/SKILL.md) | Honest launch posts on one page with copy buttons | `plan-page.mjs`: builds the page and lists every claim to check |

To install one, copy its folder to `~/.claude/skills/`. The scripts need Node 22 or newer and install nothing. They also work without Claude.

The scripts only look: they never post, push or change a project. Tested on Windows with Chrome, not yet on a Mac or Linux. No one outside has used them yet.

Built with Claude. [Apache-2.0](LICENSE)
