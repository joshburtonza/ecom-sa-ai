import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {parse} from 'parse5';
const pages=['public/buy/index.html',...readdirSync('public/buy',{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>`public/buy/${e.name}/index.html`)];
const walk=(node,fn)=>{fn(node);for(const child of node.childNodes||[])walk(child,fn);};
const attr=(node,name)=>node.attrs?.find(a=>a.name===name)?.value;
const file=url=>'public'+url.split('?')[0].replace(/^\/esa\/cached\/(?!purchase-pay-later\.js)/,'/esa/perf/');
test('every go-live page ships the styles, scripts, fonts and images it references',()=>{
 for(const page of pages){
  walk(parse(readFileSync(page,'utf8')),node=>{
   const urls=[];
   if(node.tagName==='link'&&['stylesheet','preload','icon'].includes(attr(node,'rel')))urls.push(attr(node,'href'));
   if(['img','script'].includes(node.tagName))urls.push(attr(node,'src'));
   for(const url of urls.filter(u=>u?.startsWith('/'))){
    assert.ok(existsSync(file(url)),`${page} references missing ${url}`);
    if(url.endsWith('.css'))for(const match of readFileSync(file(url),'utf8').matchAll(/url\(["']?(\/esa\/[^)"']+)["']?\)/g))assert.ok(existsSync(file(match[1])),`${url} references missing ${match[1]}`);
   }
  });
 }
});
test('listing contains the community checkout and clear offer groups, without the stale price-name',()=>{
 const html=readFileSync('public/buy/index.html','utf8');
 for(const id of ['learn','build','improve'])assert.match(html,new RegExp(`id="${id}"`));
 assert.match(html,/href="\/checkout\/community\/"/);
 assert.match(html,/Store \+ management/);
 assert.doesNotMatch(html,/R5,000 package/);
});
