// Starts the built site (npm run build:pokebattler) and a headless Chrome that asks the test server
// instead of production. Requests to the author's site and services are blocked: keep it that way.
// PLAYWRIGHT_FROM is a folder whose node_modules has playwright-core.
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process'; import { cpSync } from 'node:fs';
const require=createRequire((process.env.PLAYWRIGHT_FROM??process.cwd())+'/package.json');
const { chromium } = require('playwright-core');
export const R=new URL('../../',import.meta.url).pathname;
export async function start({port=3123,width=1280,height=900,dark=false}={}){
  cpSync(R+'.next/static',R+'.next/standalone/.next/static',{recursive:true}); cpSync(R+'public',R+'.next/standalone/public',{recursive:true});
  const srv=spawn('node',[R+'.next/standalone/server.js'],{env:{PATH:process.env.PATH,PORT:String(port),HOSTNAME:'127.0.0.1',NODE_ENV:'production'},stdio:'ignore'});
  // A script that crashes must not leave its server behind: the next run would test an old build.
  process.on('exit',()=>srv.kill()); let stopping=false; srv.on('exit',c=>{if(c&&!stopping)throw new Error(`the server on port ${port} stopped (${c}): is the port in use?`)});
  await new Promise(r=>setTimeout(r,2500));
  const b=await chromium.launch({channel:'chrome',headless:true});
  const open=async(o={})=>{const c=await b.newContext({viewport:{width:o.width??width,height:o.height??height},colorScheme:(o.dark??dark)?'dark':'light'});const p=await c.newPage();
    p.posts=[];p.errors=[];p.hosts=new Map();
    p.on('request',r=>{const h=new URL(r.url()).host;p.hosts.set(h,(p.hosts.get(h)??0)+1);if(r.method()==='POST')p.posts.push([r.url(),r.postData()])});
    p.on('response',r=>{if(r.status()>=400)p.errors.push(r.status()+' '+r.url().slice(0,90))});p.on('pageerror',e=>p.errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')p.errors.push(m.text())});
    p.blocked=[];await c.route(u=>/(^|\.)(pokechespin\.net|vercel\.app|vercel-insights\.com|googlesyndication\.com|cloudflareinsights\.com|buymeacoffee\.com)$/.test(u.hostname),r=>{p.blocked.push(r.request().url());return r.abort()});
    await p.route('https://fight.pokebattler.com/**',r=>r.continue({url:r.request().url().replace('fight.','fight-beta.')}));return p};
  return {open,base:`http://127.0.0.1:${port}`,stop:async()=>{stopping=true;await b.close();srv.kill()}};
}
