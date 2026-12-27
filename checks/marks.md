# Set before any run (28 Dec 2026)

1. Mac and Linux: every test passes on both.
2. Picking: 20 requests in the real setup, each once. 12 need one of ours, 8 near misses need none of ours. Pass: at least 18 right.
3. With and without: 3 tasks, 3 runs each side, same model, the only difference is whether our three skills are loaded. A separate session scores each answer out of 10 against a fixed list, without being told the side. A skill "helps" if its average is at least 1 point higher. Smaller: no clear difference. Lower by 1: it harms.

Known weakness: the person who wrote the skills also wrote the tasks and lists. 3 runs is few.

Added after the first comparison (not planned beforehand): in the "tell" task the skill was loaded but never opened, so its 1 point difference says nothing. Two extra rounds, same tasks and lists, where the "with" side is told to use the skill by name and a run only counts if it was opened: (a) "tell" on Opus 5.5, (b) all tasks on Haiku 5.5. The scorer stays Opus 5.5.
Added after round (b): the skill lost on page with Haiku (5.3 v 6.7). It was changed to read the code first. page2 is a new page with ten other faults, written after the change, 4 runs each side on both models; page is repeated on Haiku.
