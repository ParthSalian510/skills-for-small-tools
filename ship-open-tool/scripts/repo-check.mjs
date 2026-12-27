#!/usr/bin/env node
// node repo-check.mjs owner/name [owner/name ...]
// Looks at GitHub projects and changes nothing: who is waiting for an answer, failed checks, access, missing files, links.
// Needs the gh command, signed in. Ends with 1 if something needs a person, 2 if it could not look.
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const repos = process.argv.slice(2);
if (!repos.length || repos.some((r) => !/^[\w.-]+\/[\w.-]+$/.test(r))) { console.error("Give one or more projects as owner/name."); process.exit(2); }
const run = promisify(execFile);
const gh = async (path, all = false) => {
  const { stdout } = await run("gh", ["api", ...(all ? ["--paginate", "--slurp"] : []), path], { maxBuffer: 1 << 26, timeout: 60_000 });
  const v = JSON.parse(stdout);
  return all ? v.flat() : v;
};
/** For what may be missing or not allowed: gives back `other` only when GitHub says so, not when the network fails. */
const maybe = (path, other) => gh(path).catch((e) => { if (/HTTP (403|404)/.test(e.stderr ?? "")) return other; throw e; });
const DAYS = 30, MOST = 100;
const robot = (u) => !u || u.type === "Bot" || u.login.endsWith("[bot]");
const short = (s) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, 160);

async function look(repo) {
  const owner = repo.split("/")[0].toLowerCase(), needs = [], notes = [];
  const other = (s) => !robot(s.who) && s.who.login.toLowerCase() !== owner && !["OWNER", "MEMBER", "COLLABORATOR"].includes(s.role);
  const [about, open, fresh, people, invited, keys, health, runs, commits] = await Promise.all([
    gh(`repos/${repo}`), gh(`repos/${repo}/issues?state=open&sort=updated&per_page=100`), gh(`repos/${repo}/issues?state=closed&sort=updated&per_page=100&since=${new Date(Date.now() - DAYS * 864e5).toISOString()}`),
    maybe(`repos/${repo}/collaborators`, null), maybe(`repos/${repo}/invitations`, null), maybe(`repos/${repo}/keys`, null),
    maybe(`repos/${repo}/community/profile`, null), maybe(`repos/${repo}/actions/runs?per_page=30`, { workflow_runs: [] }), gh(`repos/${repo}/commits?per_page=100`),
  ]);

  // Someone is waiting when the last word in a thread is not from the project. Looks at open threads, and closed ones that moved lately.
  const threads = [...open, ...fresh].slice(0, MOST);
  if (open.length + fresh.length > MOST || open.length === 100) notes.push(`only the ${threads.length} latest threads were read`);
  const asked = async (i) => {
    const more = i.pull_request ? ["issues", "pulls"] : ["issues"];
    const said = i.comments || i.pull_request ? (await Promise.all(more.map((k) => gh(`repos/${repo}/${k}/${i.number}/comments?per_page=100`, true)))).flat() : [];
    const talk = [i, ...said].map((c) => ({ who: c.user, role: c.author_association, at: c.created_at, text: c === i ? i.title : c.body, url: c.html_url })).filter((c) => !robot(c.who)).sort((a, b) => a.at.localeCompare(b.at));
    const last = talk.at(-1);
    if (last && other(last)) needs.push(`${last.who.login} is waiting on ${i.pull_request ? "change" : "task"} ${i.number}${i.state === "closed" ? " (closed)" : ""} since ${last.at.slice(0, 16)}: "${short(last.text)}" ${last.url}`);
    else if (talk.some(other) && i.state === "open") notes.push(`${i.pull_request ? "change" : "task"} ${i.number}: you answered last, waiting for them`);
  };
  for (let n = 0; n < threads.length; n += 8) await Promise.all(threads.slice(n, n + 8).map(asked));
  const newest = new Map();
  for (const r of runs.workflow_runs) if (r.head_branch === about.default_branch && !newest.has(r.name)) newest.set(r.name, r);
  for (const r of newest.values()) if (r.status !== "completed") notes.push(`"${r.name}" is still running`); else if (!["success", "skipped", "neutral"].includes(r.conclusion)) needs.push(`"${r.name}" ended with ${r.conclusion}: ${r.html_url}`);
  if (!newest.size) notes.push("no automatic checks have run");

  if (people) {
    const extra = people.filter((p) => p.login.toLowerCase() !== owner).map((p) => `${p.login} (${p.role_name})`);
    notes.push(extra.length ? `others with access: ${extra.join(", ")}` : "only the owner has access");
    if (invited?.length) needs.push(`${invited.length} open invitation(s) to get access`);
    if (keys?.length) needs.push(`${keys.length} access key(s) can reach it`);
  } else notes.push("access: not checked, you are not an admin here");

  if (!about.private) {
    if (!about.description) needs.push("no description");
    if (!about.license) needs.push("no licence, so nobody may reuse it");
    if (health) for (const [file, name] of [["readme", "README"], ["contributing", "contributor guide"]]) if (!health.files[file]) needs.push(`no ${name}`);
    const mails = [...new Set(commits.map((c) => c.commit.author.email).filter((m) => !m.endsWith("noreply.github.com")))];
    if (mails.length) needs.push(`${mails.length} email address(es) are visible in the last ${commits.length} commits`);
  }

  const readme = await maybe(`repos/${repo}/readme`, null);
  if (readme) {
    const text = Buffer.from(readme.content, "base64").toString(), blocked = [];
    const links = [...new Set([...text.replace(/```[\s\S]*?```/g, "").matchAll(/\]\((https?:\/\/[^)\s]+)/g)].map((m) => m[1]))];
    await Promise.all(links.map(async (url) => {
      const code = await fetch(url, { signal: AbortSignal.timeout(20_000) }).then((r) => { r.body?.cancel(); return r.status; }, () => 0);
      if (code === 404 || code === 410) needs.push(`dead link in the README: ${url}`); else if (code < 200 || code >= 400) blocked.push(url);
    }));
    notes.push(`${links.length - blocked.length} README links answered`);
    if (blocked.length) notes.push(`click these yourself, they refused an automatic visit: ${blocked.join(" ")}`);
  }
  console.log(`\n${repo} (${about.private ? "private" : "public"}, ${about.stargazers_count} stars, ${about.forks_count} forks)\n${needs.map((n) => `  NEEDS YOU  ${n}\n`).join("")}${notes.map((n) => `  ${n}`).join("\n")}`);
  return needs.length;
}

const done = await Promise.allSettled(repos.map(look));
done.forEach((d, i) => { if (d.status === "rejected") console.error(`\n${repos[i]}: could not look. ${short(d.reason.stderr || d.reason.message)}`); });
process.exit(done.some((d) => d.status === "rejected") ? 2 : done.some((d) => d.value) ? 1 : 0);
