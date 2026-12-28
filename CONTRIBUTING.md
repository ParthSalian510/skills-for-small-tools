# Helping

You don't need to write code. [Open an issue](https://github.com/ParthSalian510/skills-for-small-tools/issues/new) for any of these.

## Tell me where a skill went wrong

This helps most. Say what you asked Claude, which skill it opened (or didn't), what happened, and what you expected. Name the model and your system if you know them.

Please leave out private code, names, keys and customer details. A made-up example that shows the same thing is better.

## Share a mistake

The `mistakes.md` files hold things that really happened. If you lost an hour to something while testing or publishing a small tool, tell me what happened and what you do now.

## Suggest an idea

Tell me the problem first, then the idea. General advice rarely helps, because Claude mostly knows it already. A script, a rule of your own or a fact that is hard to find is worth more.

## Changing something in your own copy

```
node --test tests/scripts.test.mjs
```

This runs every script in about 20 seconds. It needs Node 22 or newer, Chrome or Edge, and the `gh` command, signed in.

The comparison with and without the skills is in `checks/`. It starts many Claude sessions and uses your allowance. If a change makes the numbers worse, I'd like to hear about that too.
