// node scripts/browser/own-damage.mjs mode-t5: opens an address of the corpus, simulates it with the
// site's own calculation and prints the damage the page shows. N=1 takes the second Simulate button.
import {start,R} from './web.mjs'; import {readFileSync} from 'node:fs';
const w=await start();const rows=Object.fromEntries(readFileSync(R+'lib/pokebattler/parity/raid-one-team.tsv','utf8').trim().split('\n').map(l=>l.split('\t')));
for(const name of process.argv.slice(2)){
 const p=await w.open(); await p.goto(rows[name].replace('https://pokechespin.net',w.base));
 await p.getByText('Advanced simulation (random)').waitFor({timeout:60000});await p.waitForTimeout(2500);
 console.log(name, p.url().match(/attacker_bonuses\d=[^&]*/g)?.join(' '));
 await p.locator('input[name=engine]').nth(1).check({force:true});await p.waitForTimeout(300);
 const n=await p.locator('button').evaluateAll(b=>b.map((x,i)=>[i,x.textContent.trim().slice(0,40)]).filter(x=>/imulat|alcul/.test(x[1])));console.log(JSON.stringify(n));
 const card=p.locator('div',{hasText:'Advanced simulation (random)'}).last();
 await p.locator('button',{hasText:/^Simulate$/}).nth(Number(process.env.N??0)).click().catch(e=>console.log(String(e).slice(0,200)));
 await p.getByText('Attack Sequence').waitFor({timeout:20000}).catch(()=>console.log('no sequence'));
 const t=(await p.locator('body').innerText()).split('\n').filter(l=>/Attacker:|^Move:|^Damage:/.test(l)).join(' ').replace(/Attacker:/g,'\nAttacker:').split('\n').slice(0,26);console.log([...new Set(t)].join('\n'));
 await p.screenshot({path:process.env.SHOT??'/tmp/own-damage.png',fullPage:true});
 console.log([...p.hosts].join(' | '),'blocked',p.blocked.length,p.posts,p.errors.slice(0,5));await p.context().close();
}
await w.stop();
