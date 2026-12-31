// node scripts/browser/pokebox.mjs [folder for screenshots]: the Pokebox on the raid and the max battle page,
// with made-up trainers. Every request is answered here or refused: no server is asked. Needs a build.
// ICONS is a folder with pictures named pm<number>.icon.png (optional).
import {start,R} from './web.mjs'; import {readFileSync,existsSync,mkdirSync} from 'node:fs'; import {gunzipSync} from 'node:zlib';
const shots=process.argv[2]; if(shots)mkdirSync(shots,{recursive:true});
const game=JSON.parse(gunzipSync(readFileSync(R+'lib/pokebattler/parity/game-data.json.gz')));
const venusaur=game.pokemon.find(p=>p.pokemonId==='VENUSAUR'); game.pokemon.push({...venusaur,pokemonId:'VENUSAUR_GIGANTAMAX'});
const word=s=>s.toLowerCase().split('_').map(w=>w[0].toUpperCase()+w.slice(1)).join(' ');
const name=id=>/_SHADOW_FORM$/.test(id)?'Shadow '+word(id.replace('_SHADOW_FORM','')):/_MEGA/.test(id)?'Mega '+word(id.replace('_MEGA','')):/_GIGANTAMAX$/.test(id)?'Gigantamax '+word(id.replace('_GIGANTAMAX','')):/_PRIMAL$/.test(id)?'Primal '+word(id.replace('_PRIMAL','')):word(id.replace(/_FORM$/,''));
const mon=(id,species,cp,level,ivs,quickMove,cinematicMove,cinematicMove2,more={})=>({id,pokemon:species,name:'',cp,level:String(level),individualAttack:ivs[0],individualDefense:ivs[1],individualStamina:ivs[2],quickMove,cinematicMove,cinematicMove2,shiny:false,dynamax:false,gigantamax:false,maxPowerLevel:0,maxShieldLevel:0,maxHealLevel:0,megaLevel:0,pokemonId:species,...more});
const box=[
 mon(1,'METAGROSS_SHADOW_FORM',4286,50,[15,14,13],'BULLET_PUNCH_FAST','METEOR_MASH','EARTHQUAKE',{name:'Tank'}),
 mon(2,'MEWTWO',4724,50,[15,15,14],'PSYCHO_CUT_FAST','FUTURE_SIGHT_PLUS','PSYSTRIKE',{megaLevel:3,megaLevels:{MEWTWO_MEGA_Y:3},highestMegaForm:'MEWTWO_MEGA_Y'}),
 mon(3,'KYOGRE',4115,45.5,[12,15,15],'WATERFALL_FAST','ORIGIN_PULSE',undefined,{megaLevel:1,highestMegaForm:'KYOGRE_PRIMAL'}),
 mon(4,'VENUSAUR',2720,40,[14,15,15],'VINE_WHIP_FAST','FRENZY_PLANT','SOLAR_BEAM',{gigantamax:true,dynamax:true,maxPowerLevel:3,maxShieldLevel:2,maxHealLevel:1,name:'Bulbi'}),
 mon(5,'GENGAR',2878,50,[15,11,12],'LICK_FAST','SHADOW_BALL',undefined,{dynamax:true,maxPowerLevel:2,maxShieldLevel:0,maxHealLevel:3,bestBuddy:true}),
 mon(6,'SNORLAX',3355,40,[13,13,13],'LICK_FAST','BODY_SLAM',undefined,{dynamax:true,maxPowerLevel:1}),
 mon(7,'NOBODYKNOWSME',9999,50,[15,15,15],'TACKLE_FAST','STRUGGLE'),
 mon(8,'GARCHOMP',3962,50,[15,15,15],'BRAND_NEW_FAST','OUTRAGE'),
 {broken:true}, null,
 ...Array.from({length:70},(_,i)=>mon(100+i,'MACHAMP',1000+i,20,[10,10,10],'COUNTER_FAST','CROSS_CHOP',undefined,{name:'Champ '+i})),
];
let busy=0; const asked=[];
const profile=(url)=>{asked.push(url.pathname+url.search);
 if(url.search)return {trainers:[{name:'Ashley',userId:9999},{name:'Prof Oak',userId:4711,friendCode:'000011112222',discordName:'secret-discord'}].filter(t=>t.name.toLowerCase().startsWith(url.searchParams.get('search').toLowerCase()))};
 const n=url.pathname.split('/').pop(); return n==='4711'?{trainer:{name:'Prof Oak',friendCode:'000011112222'},pokemon:box}:n==='5'?{pokemon:[]}:n==='6'?(busy++?{pokemon:box}:{busy:true}):null};
const w=await start({port:Number(process.env.PORT??3155)});
async function page(path,{width=1280,dark=false,owner}={}){
 const p=await w.open({width,height:width<500?844:900,dark}); p.setDefaultTimeout(15000); p.refused=[];
 await p.addInitScript(([d,o])=>{localStorage.setItem('darkMode',String(d));if(o&&!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('pokeboxId',o)}},[dark,owner]);
 await p.route('**/*',r=>{const u=new URL(r.request().url());const json=(o,status=200,headers={})=>r.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*',...headers},body:JSON.stringify(o)});
  if(u.pathname==='/api/pokemonNames')return json({pokemon:Object.fromEntries(game.pokemon.map(x=>[x.pokemonId,name(x.pokemonId)])),moves:{}});
  if(u.pathname==='/api/pokemonImages')return json({pokemon:Object.fromEntries(game.pokemon.map(x=>{const i=x.pokedex.pokemonNum+(/_MEGA(_[XY])?$|_GIGANTAMAX$|_PRIMAL$/.exec(x.pokemonId)?.[0].replace(/^_/,'.f')??'')+'.icon.png';return process.env.ICONS&&existsSync(process.env.ICONS+'/pm'+i)&&[x.pokemonId,{base:i,shiny:i}]}).filter(Boolean))});
  if(u.host.startsWith('127.0.0.1'))return r.continue();
  if(u.host==='fight.pokebattler.com'){
   if(u.pathname==='/pokemon')return json({pokemon:game.pokemon}); if(u.pathname==='/moves')return json({move:game.moves}); if(u.pathname==='/raids')return json({});
   if(u.pathname.startsWith('/profiles')){const a=profile(u);p.headers=r.request().headers();return a?.busy?json({},503,{'retry-after':'90','access-control-expose-headers':'Retry-After'}):a?json(a):json({},404)}}
  if(u.pathname.endsWith('/types.json'))return json(game.types); if(u.pathname.endsWith('/pokedex.json'))return json(game.pokemon.filter(x=>x.pokemonId===x.pokedex.pokemonId).map(x=>({id:x.pokemonId,names:{English:name(x.pokemonId)}})));
  const f=u.host==='static.pokebattler.com'&&process.env.ICONS&&process.env.ICONS+'/pm'+u.pathname.split('/').pop(); if(f&&existsSync(f))return r.fulfill({path:f});
  p.refused.push(u.host);return r.abort()});
 await p.goto(w.base+path); await p.locator('[data-pokebox-button]').waitFor(); return p}
const dialog=p=>p.getByRole('dialog'); const openBox=p=>p.locator('[data-pokebox-button]').click();
const query=p=>Object.fromEntries(new URL(p.url()).searchParams);
const shot=async(p,n)=>{if(shots){await p.waitForTimeout(400);await p.screenshot({path:`${shots}/${n}.png`})}};
let failed=0; const ok=(what,good,seen)=>{if(!good)failed++;console.log(good?'ok  ':'FAIL',what,good?'':JSON.stringify(seen))};
const has=(o,want)=>Object.entries(want).every(([k,v])=>String(o[k]??'')===v);
const minHeight=async p=>Math.min(...await dialog(p).locator('button:not(.absolute),input').evaluateAll(b=>b.map(x=>x.getBoundingClientRect().height)));
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);

{ // Nobody has a Pokebox yet
 let p=await page('/'); await p.waitForTimeout(500);
 ok('without a Pokebox: one button, nothing asked',await p.locator('[data-pokebox-button]').count()===1&&asked.length===0&&await dialog(p).count()===0,asked);
 const h=(await p.locator('[data-pokebox-button]').boundingBox()).height; ok('the button is at least 40 px high',h>=40,h);
 await shot(p,'closed-1280-light');
 await p.locator('[data-pokebox-button]').focus(); await p.keyboard.press('Enter'); await dialog(p).waitFor();
 ok('the keyboard opens it, the field has the focus',await p.evaluate(()=>document.activeElement.id)==='pokebox-owner');
 await shot(p,'name-1280-light');
 await p.keyboard.type('ash'); await p.keyboard.press('Enter'); await dialog(p).getByText('Not found').waitFor(); ok('a name that only begins the same is not found',!asked.some(a=>a.includes('9999')),asked);
 await shot(p,'not-found');
 await dialog(p).getByRole('button',{name:'Change'}).click(); await p.locator('#pokebox-owner').fill('prof oak'); await p.keyboard.press('Enter');
 await dialog(p).getByText('Shadow Metagross').waitFor(); const text=await dialog(p).innerText();
 ok('the profile itself is not shown',!/0000|secret|4711/.test(text)&&text.includes('prof oak')); ok('no cookie, no token',!p.headers.cookie&&!p.headers.authorization,p.headers);
 ok('kept in the browser: only what was typed',await p.evaluate(()=>localStorage.pokeboxId==='prof oak'&&!/METAGROSS|4711|secret/.test(JSON.stringify({...localStorage,...sessionStorage}))));
 const first=await dialog(p).locator('li').first().innerText(); ok('strongest first, as the Mega Evolution',/Mega Mewtwo Y/.test(first)&&/Mega level 3/.test(first),first);
 ok('everything in the box is at least 40 px high',await minHeight(p)>=40,await minHeight(p));
 await shot(p,'open-1280-light');
 await p.getByLabel('Search your Pokebox').fill('nobody'); ok('an unknown species is shown and cannot be chosen',await dialog(p).locator('li button').isDisabled());
 await p.getByLabel('Search your Pokebox').fill('garchomp'); ok('an unknown move is named',/Not known here: Brand New/.test(await dialog(p).innerText()));
 await p.getByLabel('Search your Pokebox').fill('tank'); await p.keyboard.press('Tab');await p.keyboard.press('Tab'); await p.keyboard.press('Enter');
 await dialog(p).waitFor({state:'detached'}); await p.waitForTimeout(700);
 ok('one key fills the slot',has(query(p),{attacker1:'METAGROSS_SHADOW_FORM',attacker_stats1:'50,15,14,13',attacker_fast_attack1:'BULLET_PUNCH_FAST',attacker_cinematic_attack1:'METEOR_MASH',attacker_cinematic_attack1_2:'EARTHQUAKE',attacker_bonuses1:'EXTREME,true,false,0',num_pokemon:'1'}),query(p));
 const body=await p.locator('body').innerText(); ok('the page shows it',/Name: Shadow Metagross/.test(body)&&/Level: 50/.test(body)); ok('the focus is back on the button',await p.evaluate(()=>document.activeElement.hasAttribute('data-pokebox-button')));
 await shot(p,'filled-1280-light');
 const n=asked.length; await openBox(p); await dialog(p).getByRole('button',{name:'Choose several'}).click();
 for(const s of ['mewtwo','kyogre','tank','bulbi']){await p.getByLabel('Search your Pokebox').fill(s);await dialog(p).locator('li button').first().click()}
 await p.getByLabel('Search your Pokebox').fill(''); await shot(p,'several-1280-light');
 ok('opened again without asking again',asked.length===n);
 await dialog(p).getByRole('button',{name:'Put 4 in slots 1 to 4'}).click(); await dialog(p).waitFor({state:'detached'}); await p.waitForTimeout(700);
 const q=query(p); ok('several fill the team',has(q,{num_pokemon:'4',attacker1:'MEWTWO_MEGA_Y',attacker_cinematic_attack1:'FUTURE_SIGHT_PLUS_3',attacker_cinematic_attack1_2:'PSYSTRIKE',attacker_mega_level1:'3',attacker_bonuses1:'EXTREME,false,false,0',attacker2:'KYOGRE_PRIMAL',attacker_stats2:'45.5,12,15,15',attacker3:'METAGROSS_SHADOW_FORM',attacker_bonuses3:'EXTREME,true,false,0',attacker4:'VENUSAUR'}),q);
 ok('the page shows the mega level',/Mega Level: 3/.test(await p.locator('body').innerText()));
 for(const [i,want] of [[3,'Shadow Metagross'],[2,'Primal Kyogre'],[4,'Venusaur'],[1,'Mega Mewtwo Y']]){await p.getByRole('tab',{name:String(i),exact:true}).click();await p.waitForTimeout(400);ok(`slot ${i} holds ${want}`,(await p.locator('h2',{hasText:'Name:'}).first().innerText())==='Name: '+want,await p.locator('h2').allInnerTexts())}
 const q2=query(p); ok('and the address did not change by looking',Object.keys(q).every(k=>q[k]===q2[k]),[q,q2]);
 const before=JSON.stringify(q2); await p.reload(); await p.locator('[data-pokebox-button]').waitFor(); await p.waitForTimeout(700); ok('the address opens the same team',JSON.stringify(query(p))===before||Object.entries(JSON.parse(before)).every(([k,v])=>query(p)[k]===v),[before,query(p)]);
 // One more into slot 3, the others stay
 await p.getByRole('tab',{name:'3',exact:true}).click(); await openBox(p); await dialog(p).getByText('Tap one to put it in slot 3').waitFor(); await p.getByLabel('Search your Pokebox').fill('champ 69'); await dialog(p).locator('li button').first().click(); await p.waitForTimeout(700);
 ok('one into slot 3 leaves the others alone, and is no Shadow',has(query(p),{num_pokemon:'4',attacker1:'MEWTWO_MEGA_Y',attacker3:'MACHAMP',attacker_bonuses3:'EXTREME,false,false,0',attacker_cinematic_attack3_2:'',attacker4:'VENUSAUR'}),query(p));
 await p.getByPlaceholder('Search for a Pokémon').first().fill('Gengar'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); ok('the normal picker still works after it',query(p).attacker3==='GENGAR',query(p));
 await openBox(p); await dialog(p).getByRole('button',{name:'Remove'}).click(); ok('Remove forgets it',await p.evaluate(()=>localStorage.getItem('pokeboxId')===null)&&await p.locator('#pokebox-owner').count()===1);
 await p.keyboard.press('Escape'); await dialog(p).waitFor({state:'detached'}); ok('Escape closes it',true);
 const own=p.errors.filter(e=>!/ERR_FAILED|404/.test(e)); ok('no error in the page',own.length===0,own.slice(0,3)); console.log('     refused hosts:',[...new Set(p.refused)].join(', ')); await p.context().close();}
{ // The address, empty, busy
 let p=await page('/?attacker1=GARCHOMP&num_pokemon=1&pokebox=4711'); await p.waitForTimeout(600); ok('?pokebox= is remembered and leaves the address',!p.url().includes('pokebox')&&query(p).attacker1==='GARCHOMP'&&await p.evaluate(()=>localStorage.pokeboxId)==='4711',p.url());
 await openBox(p); await dialog(p).getByText('Shadow Metagross').waitFor(); ok('and opens that Pokebox',true); await p.context().close();
 p=await page('/dynamax?pokebox=5'); await p.waitForTimeout(600); ok('the same on the max battle page',!p.url().includes('pokebox'),p.url()); await openBox(p); await dialog(p).getByText('This Pokebox is empty').waitFor(); ok('empty: a link to the Pokebox',await dialog(p).locator('a[href="https://www.pokebattler.com/pokebox"]').count()===1); await shot(p,'empty'); await p.context().close();
 p=await page('/',{owner:'6'}); await openBox(p); await dialog(p).getByText('Pokebattler is busy right now').waitFor(); ok('busy says so',true); await shot(p,'busy'); await dialog(p).getByRole('button',{name:'Try again'}).click(); await dialog(p).getByText('Shadow Metagross').waitFor(); ok('and tries again',true); await p.context().close();}
{ // Max battles
 const p=await page('/dynamax',{owner:'4711'}); await openBox(p); await dialog(p).getByText('Bulbi').waitFor(); const first=await dialog(p).locator('li').first().innerText(); ok('max battle: Dynamax first',/Snorlax/.test(first)&&/Max Moves 1\/0\/0/.test(first),first); await shot(p,'max-1280-light');
 await dialog(p).getByRole('button',{name:'Choose several'}).click(); for(const s of ['bulbi','gengar','snorlax']){await p.getByLabel('Search your Pokebox').fill(s);await dialog(p).locator('li button').first().click()}
 await p.getByLabel('Search your Pokebox').fill('champ'); ok('a fourth cannot be chosen',await dialog(p).locator('li button').first().isDisabled()); await dialog(p).getByRole('button',{name:'Put 3 in slots 1 to 3'}).click(); await p.waitForTimeout(900);
 const want={attacker11:'VENUSAUR_GIGANTAMAX',attacker_max_moves11:'3,2,1',attacker_stats11:'40,14,15,15',attacker_fast_attack11:'VINE_WHIP_FAST',attacker_cinematic_attack11:'FRENZY_PLANT',attacker_cinematic_attack11_2:'SOLAR_BEAM',attacker12:'GENGAR',attacker_stats12:'51,15,11,12',attacker_max_moves12:'2,0,3',attacker13:'SNORLAX',attacker_max_moves13:'1,0,0'};
 ok('max battle: the team, forms and max moves',has(query(p),want),query(p)); ok('the page shows the max moves',/Max Guard 2/.test(await p.locator('body').innerText()));
 await p.getByRole('tab',{name:/2/}).last().click(); await p.waitForTimeout(500); ok('and those of slot 2',/Max Spirit MAX/.test(await p.locator('body').innerText())&&has(query(p),want),query(p)); await p.context().close();}
for(const [path,n] of [['/','raid'],['/dynamax','max']]){ // Phone, dark
 const p=await page(path,{width:390,dark:true,owner:'4711'}); const none=await wide(p); await p.locator('[data-pokebox-button]').scrollIntoViewIfNeeded(); await shot(p,`closed-390-dark-${n}`); await openBox(p); await dialog(p).locator('li').first().waitFor(); await p.waitForTimeout(400); const b=await dialog(p).boundingBox(); ok(`${n} at 390 px: fits the screen`,b.x>=0&&b.x+b.width<=390&&b.y>=0&&b.y+b.height<=844&&await wide(p)<=none,b); ok(`${n} at 390 px: at least 40 px high`,await minHeight(p)>=40,await minHeight(p)); await shot(p,`open-390-dark-${n}`); await p.context().close();}
{const p=await page('/',{width:390,owner:'4711'}); await openBox(p); await dialog(p).locator('li').first().waitFor(); await shot(p,'open-390-light'); await p.context().close(); const d=await page('/',{dark:true,owner:'4711'}); await shot(d,'closed-1280-dark'); await openBox(d); await dialog(d).locator('li').first().waitFor(); await shot(d,'open-1280-dark'); await d.context().close();}
await w.stop(); console.log(failed?`${failed} failed`:'all passed'); process.exit(failed?1:0);
