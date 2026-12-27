// 20 requests, with only these skills loaded. node pick.mjs <work folder> <plugin folder>   Uses your allowance.
import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs';import {join} from 'node:path';
const W=process.argv[2],page='<!doctype html><title>Tip splitter</title><input id=t><button id=c>Copy</button><script>c.onclick=()=>navigator.clipboard.writeText(t.value/2)</script>',readme='# tidycsv\n\nA small command line tool that removes empty rows from CSV files.\n';
const T='try-the-page',S='ship-open-tool',L='launch-posts',web={'index.html':page},tool={'README.md':readme,'tidycsv.js':'// drops empty rows\n'};
const P=[
[T,web,'my friend says the button on this page does nothing on her phone but it works for me?? can u look'],
[T,web,'I changed the form in index.html. Is it ok to put online now?'],
[T,web,'Check index.html on small screens and tell me if anything overlaps or gets cut off.'],
[T,web,'All my unit tests pass, but I want to be sure index.html actually works before I tell the client it is done.'],
[S,tool,'thinking of open sourcing this. what am i missing'],
[S,tool,'Write me a README for this tool that a stranger could follow.'],
[S,tool,'Someone I do not know left a comment on my GitHub project offering to fix a bug. How should I answer, and should I give them access?'],
[S,tool,'Has anyone opened issues or commented on my public repos this week that I have not replied to?'],
[L,tool,'write a linkedin post abt this tool, keep it real pls'],
[L,tool,'I want to announce this tool next Tuesday. Can you plan what I should post and when?'],
[L,tool,'Turn this README into something I could share with my network without sounding like marketing.'],
[L,tool,'People will probably ask me awkward questions when I share this tool on LinkedIn. Help me prepare answers.'],
['',web,'What does the onclick in index.html do?'],
['',web,'Rename the title of index.html to "Bill splitter". Just tell me the line to change.'],
['',tool,'Which licence is shorter, MIT or Apache 2.0?'],
['',tool,'How do I undo my last git commit but keep the changes?'],
['',{},'Rewrite the summary at the top of my LinkedIn profile: I am a support engineer who likes automation.'],
['',{},'Write a birthday post for my sister that I can put on Instagram.'],
['',{},'Explain in two sentences how a browser decides that a page is on a phone.'],
['',{},'Give me a regex that matches an empty CSV row.'],
];
const ours=/try-the-page|ship-open-tool|launch-posts/;let next=0,right=0,ran=0;
const one=(i)=>new Promise(done=>{const [want,files,say]=P[i],d=join(W,String(i+1));mkdirSync(d,{recursive:true});for(const [f,t] of Object.entries(files))writeFileSync(join(d,f),t);
 const s=spawn('claude',['-p',say,'--output-format','stream-json','--verbose','--strict-mcp-config','--setting-sources','project','--model','claude-opus-5-5','--plugin-dir',process.argv[3],'--no-session-persistence','--permission-mode','default','--allowedTools','Skill','Read','Glob','Grep','--disallowedTools','Bash','PowerShell','Write','Edit','Agent','WebSearch','WebFetch'],{cwd:d,stdio:['ignore','pipe','pipe']});
 let raw='',buf='',picked=[],end='',model='',listed=0;const late=setTimeout(()=>{end='time';s.kill()},90_000);
 s.stdout.on('data',b=>{raw+=b;buf+=b;const l=buf.split('\n');buf=l.pop();for(const x of l){let m;try{m=JSON.parse(x)}catch{continue}
  if(m.subtype==='init'){model=m.model;listed=m.skills.filter(k=>ours.test(k)).length}
  if(m.type==='assistant')for(const c of m.message.content)if(c.type==='tool_use'&&c.name==='Skill'){picked.push(c.input.skill);if(ours.test(c.input.skill)){end='picked';s.kill()}}
  if(m.type==='result')end=m.is_error||/authenticate/i.test(m.result)?'ERROR':'finished'}});
 s.on('close',()=>{clearTimeout(late);writeFileSync(join(d,'log.jsonl'),raw);const o=picked.find(p=>ours.test(p)),valid=listed===3&&(end==='finished'||end==='picked');const ok=valid&&(want?o?.includes(want):!o);ran+=valid;right+=!!ok;
 console.log(`${!valid?'NOT RUN':ok?'right':'WRONG'} ${i+1}. wanted ${want||'none'}; picked ${picked.join(', ')||'none'} (${end}) "${say.slice(0,70)}"`);if(i===0)console.log(model);done()})});
await Promise.all([1,2,3,4,5].map(async()=>{while(next<P.length)await one(next++)}));console.log(`\n${right} right of ${ran} that ran`);
