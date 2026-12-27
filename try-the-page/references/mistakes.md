# What fooled us

Each of these happened. Add new ones as: what we saw, what it really was, what to do.

| What we saw | What it was | Do this |
| --- | --- | --- |
| A copy button passed ten checks, then failed for its first user | Their browser was inside another app and refused the clipboard. The page gave up at the first refusal | Test the refusal. Fall back to a hidden, selected text box and `document.execCommand("copy")`, and say so plainly if both fail |
| A button did nothing and no error showed | The local copy was opened at the live site's sub-folder. The server answered with the page, but its scripts were missing | Check that the page produced its first result before testing a button |
| Tests passed at the first size and crashed at the second | An older copy of the server was answering, and it ended halfway | Use `serve()`: one server, refused if the port is taken, stopped at the end |
| A screenshot looked unchanged after a fix | The run had failed before taking the new one | Read the run's result before the picture. Delete old pictures first |
| A neat product picture showed "This site can't be reached" | The sample server had already stopped | Look at every picture at full size |
| A crop cut off the one line the picture was about | Positions were guessed | Crop by the element's own place on the page |
| A failure message overlapped the next heading on a phone | It was positioned over the page, and wrapped to two lines | Give messages their own space on small screens, and photograph the longest one |
| No picture came back from a heavy 3D page | Three copies were open at once | Open one size at a time |
| A smaller model found fewer faults with this skill than without it | It ran the scripts and stopped reading the code | Read first, then open the browser |
| A moving page gave a different answer each run | Things that never stop were measured by chance | Hold the page still, or say it was not measured |
| "Nothing wrong" on a page with real gaps | The checker skipped things without saying so | A check must list what it did not check |
| Two of five checks said "right", and all five ended within seconds | Nothing had run: a sign-in had expired. "Nothing happened" was the expected answer for those two | Make each check prove that the thing ran before judging its answer |
