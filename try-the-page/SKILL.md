---
name: try-the-page
description: Test a web page the way a person meets it, in a real browser at computer and phone size, before saying it works. Includes scripts that take pictures, find plain breakage, click and press keys, refuse the clipboard, and start and stop a local server safely. Use after building or changing any page, button, form or web tool, before publishing one, after publishing one, when a page or button works for one person but not for another (their phone, their browser, inside an app), when someone reports a fault the tests or the code don't show, or when a check gives an odd or empty result.
---

# Try the page

Passing tests say the code does what its author expected. They don't say a person can use the page. This skill closes that gap. It needs Node 22+ and Chrome or Edge, and installs nothing.

## 1. Read

**The browser adds to reading. It does not replace it.** Before opening anything, read the page's code from top to bottom and write down every fault you can see. For each thing a person can do, ask: what if they type nothing, or something odd? What if the browser refuses? What is left behind afterwards? Can it be done by touch, and by keyboard? Does the page say something worked without checking?

Keep that list. The next steps confirm it and add to it. A script that finds nothing does not cancel a fault you read in the code.

## 2. Look

```
node scripts/look.mjs <address or file.html> <folder for pictures>
```

It opens three sizes, lists what is plainly broken and saves whole-page pictures. **Open the pictures.** Overlaps, cut-off words and an error page inside a neat frame only show there.

## 3. Use

Write a short script for what the page is for, with `scripts/page.mjs`:

```js
import { open, openChrome, serve, SIZES } from "<skill>/scripts/page.mjs";
const stop = await serve("node", ["server.mjs"], "http://127.0.0.1:4394/"); // only for a local copy
const browser = await openChrome();
try {
  for (const size of Object.values(SIZES)) {
    const page = await open(browser, "http://127.0.0.1:4394/", size);
    await page.click("#copy");
    console.log(await page.text("#said"));
    await page.refuseClipboard();
    await page.enter("#copy");
    console.log(await page.text("#said"));
    await page.picture(`out/${size[0]}.png`);
  }
} finally { await browser.close(); stop(); }
```

Cover each of these that applies:

| Case | Why |
| --- | --- |
| The main job, by mouse and by keyboard | They break separately |
| The browser says no: clipboard, storage, sound, motion | Browsers inside other apps refuse things ordinary Chrome allows |
| Each message the page can show, at phone size | The long failure message is the one that overlaps |
| Empty, broken and very large input | |
| Doing it twice | Old messages and timers get in the way |

## 4. Try it where it will be used

After publishing, run the same script on the public address. If someone reports a failure, reproduce it in **their** kind of browser before changing code, and test the fix there too.

## When a result is odd

Suspect the test before the page, and find out which it is. `references/mistakes.md` lists what fooled us.

## What to say afterwards

Report both lists together, worst first: what you read in the code and what you saw in the browser.
Name what you tried and what you didn't. Phone size in Chrome is not a real phone, and it is not Safari or Firefox.
