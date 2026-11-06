import test from 'node:test';
import assert from 'node:assert/strict';
import {identities,validState} from '../public/esa/identity/data.js';
import {offerFor,offerCheckoutURL,bridgeFor} from '../public/esa/identity/offers.js';
test('identity selects the right package and discounted checkout; Pay Later stays full price',()=>{
 for(const identity of ['family','career','freedom']){
 const o=offerFor(identity);assert.equal(o.tier,identity==='freedom'?'community':'store');
 assert.equal(o.discounted,identity==='freedom'?1800:3500);
 const q=`identity=${identity}&tiles=${identity}-1,${identity}-2,${identity}-3&code=NEXTMOVE60&utm_source=test`;
 const full=offerCheckoutURL(identity,q),later=offerCheckoutURL(identity,q,true);
 assert.equal(full.searchParams.get('code'),identity==='freedom'?'YOURNEXT40':'BUILDFOR60');assert.equal(later.searchParams.has('code'),false);
 assert.equal(later.searchParams.get('payment'),'pay-later');assert.equal(full.searchParams.get('utm_source'),'test');
 for(const tile of identities[identity].tiles)assert.ok(bridgeFor(identity,tile));
 }
});
test('three identities each have nine unique tiles with offer bridges',()=>{
 assert.equal(Object.keys(identities).length,3);
 for(const [key,v] of Object.entries(identities)){
 assert.equal(v.tiles.length,9);assert.equal(new Set(v.tiles.map(t=>t.id)).size,9);
 v.tiles.forEach((t,i)=>{assert.equal(t.id,`${key}-${i+1}`);assert.ok(t.text&&t.bridge)});
 }
});
test('invalid state cannot skip selection requirements',()=>{
 assert.equal(validState({version:1,identity:'other',picks:['family-1']}).identity,null);
 const s=validState({version:1,identity:'family',picks:['family-2','family-2','career-3','family-4','family-5','family-6'],affirmed:['family-2','career-3','family-6']});
 assert.deepEqual(s.picks,['family-2','family-4','family-5']);assert.deepEqual(s.affirmed,['family-2']);
});
