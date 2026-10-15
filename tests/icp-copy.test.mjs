import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const before=path=>execFileSync('git',['show','3d03d404e744209848c9ed015130f8e3df4a597c:'+path],{encoding:'utf8',maxBuffer:10000000});
test('ICP copy preserves videos, tracking, pricing hooks, links and checkout fields',()=>{
 for(const name of readdirSync('public/esa').filter(f=>f.endsWith('.txt'))){
  const path='public/esa/'+name,old=before(path).replace('maxlength="25" placeholder="+27"','maxlength="25" minlength="7" required placeholder="+27"'),next=readFileSync(path,'utf8');
  for(const pattern of [/<video\b[\s\S]*?<\/video>/g,/<script[^>]*track\.js[^>]*><\/script>/g,/data-tier-price="[^"]+"/g,/<input\b[^>]*>/g])
   assert.deepEqual(next.match(pattern),old.match(pattern),name+' changed protected markup');
 }
 assert.equal(readFileSync('public/esa/track.js','utf8'),before('public/esa/track.js'));
 assert.equal(readFileSync('public/esa/terms.txt','utf8'),before('public/esa/terms.txt'));
 const home=readFileSync('public/esa/home.txt','utf8');
 assert.match(home,/Know your next step/);assert.match(home,/Compare store-build services/);
 assert.match(home,/Sales ≠ profit/);
});
