import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {parseFragment} from 'parse5';
import {purchaseAsset} from '../worker/purchase-routes.ts';
const read=path=>readFileSync(path,'utf8');
const script=read('revamp/storefront.js');
const pricing=script.slice(0,script.indexOf('function valueStack('));

test('purchase routes use the public chrome design without intercepting receipts or the premium domain',()=>{
  for(const path of ['/buy','/buy/','/buy/course','/buy/mentorship/','/checkout/community/','/checkout/store/','/done-for-you','/done-for-you/']) assert.ok(purchaseAsset(new URL(path,'https://ecomsa.store')));
  for(const url of ['https://ecomsa.store/buy/course/done','https://ecomsa.store/api/payments/yoco-webhook','https://ecomsa.store/buy/unknown','https://joinecomsa.co.za/checkout/community/']) assert.equal(purchaseAsset(new URL(url)),null);
});
test('legacy checkout retains required customer, coupon and consent controls',()=>{
  for(const tier of ['community','store','complete','ads']) {
    const source=read(`public/esa/checkout-${tier}.txt`),html=read(`public/esa/chrome/checkout-${tier}.txt`);
    for(const id of ['payment-name','payment-email','payment-whatsapp','payment-code','purchase-consent','member-pay']) {
      const tag=new RegExp(`<input[^>]*id="${id}"[^>]*>`);
      if(id!=='member-pay') {
        const attributes=tag=>Object.fromEntries(parseFragment(tag).childNodes[0].attrs.map(({name,value})=>[name,value]));
        assert.deepEqual(attributes(html.match(tag)[0]),attributes(source.match(tag)[0].replace('minlength="2"','minlength="3"')));
      }
    }
    assert.match(html,new RegExp(`data-member-tier="${tier}"`));
    assert.match(html,/data-apply-code/);
    assert.match(html,/data-checkout-total/);
    assert.match(html,/\/esa\/cached\/purchase-[A-Z0-9]+\.css/);
    assert.doesNotMatch(html,/\/esa\/app\.js|data-esa-critical|\/esa\/style\.css/);
    assert.match(html,/storefront-traffic\.js/);
    assert.match(html,/\/esa\/track\.js/);
    assert.match(html,/data-provider="stitch"/);
    assert.match(html,/Continue to Stitch/);
    assert.doesNotMatch(html,/Yoco/i);
  }
});
test('monthly mentorship and once-off community remain distinct products',()=>{
  assert.equal(purchaseAsset(new URL('https://ecomsa.store/checkout/mentorship/')),'/esa/chrome/buy-mentorship.txt');
  assert.equal(purchaseAsset(new URL('https://ecomsa.store/checkout/course/')),'/esa/chrome/buy-course.txt');
  assert.match(read('public/esa/chrome/buy-mentorship.txt'),/data-member-tier="mentorship"/);
  assert.match(read('public/esa/chrome/buy-mentorship.txt'),/per month/);
  assert.match(read('public/esa/chrome/checkout-community.txt'),/No monthly membership fee/);
  const catalog=read('public/esa/chrome/buy.txt');
  for(const tier of ['community','course','store','store-5000','launch','mentorship']) assert.match(catalog,new RegExp(`href="/buy/${tier}/"`));
  assert.doesNotMatch(catalog,/members\.joinecomsa\.co\.za\/buy/);
});
test('only exact hosted payment destinations are accepted',()=>{
  const context=()=>({URL});
  assert.equal(runInNewContext(pricing+`;paymentDestination('https://express.stitch.money/pay/example','stitch')`,context()),'https://express.stitch.money/pay/example');
  assert.throws(()=>runInNewContext(pricing+`;paymentDestination('https://c.yoco.com/example','yoco')`,context()));
  for(const url of ['https://express.stitch.money.evil.test/pay','http://express.stitch.money/pay','https://evil.test/pay','https://user:password@express.stitch.money/pay','https://express.stitch.money:444/pay','javascript:alert(1)']) assert.throws(()=>runInNewContext(pricing+`;paymentDestination(${JSON.stringify(url)},'stitch')`,context()));
  assert.throws(()=>runInNewContext(pricing+`;paymentDestination('https://c.yoco.com/test','stitch')`,context()));
});
test('all CSS fonts exist and checkout script preserves amount rechecks',()=>{
  const css=read('public/esa/chrome/purchase.css');
  for(const match of css.matchAll(/url\('([^']+)'\)/g)) assert.ok(existsSync('public'+match[1]),match[1]);
  const built=read('public/esa/chrome/purchase.js');
  assert.match(built,/fresh.amount !== displayedAmount/);
  assert.match(built,/enteredCode\(\) !== pricedCode/);
  assert.match(built,/tier:pricedTier/);
  assert.match(built,/code:pricedCode/);
  assert.match(built,/data\.provider/);
});

function checkoutFixture(tier = 'store', amount = 250000) {
  const handlers={};
  const field=value=>({value,required:false,minLength:2,validationMessage:'',setCustomValidity(message){this.validationMessage=message;},addEventListener(name,fn){this[name]=fn;}});
  const name=field('Test Buyer'),email=field('buyer@example.test'),phone=field('');
  const code=field(''),apply=field(''),pay={disabled:true,before(){}},message={},discount={},total={dataset:{}};
  const fields={'#member-pay':pay,'#payment-code':code,'[data-apply-code]':apply,'#payment-message':message,'[data-discount-status]':discount,'[data-checkout-total]':total,'[data-express]':null,'[data-provider-note]':{}};
  const form={dataset:{memberTier:tier,provider:'stitch'},isConnected:true,elements:{buyer_name:name,email,whatsapp:phone},querySelector(selector){return fields[selector];},checkValidity(){return ![name,email,phone].some(f=>f.validationMessage);},reportValidity(){return this.checkValidity();},addEventListener(name,fn){handlers[name]=fn;}};
  const state={amount,requests:[],destination:'',rejectCode:false,offline:false,delay:null,redirect:'https://express.stitch.money/pay/fixture'};
  const context={document:{querySelector(){return form;},createElement(){return {style:{},append(){},checked:false};}},location:{search:''},URL,URLSearchParams,AbortSignal,window:{location:{assign(url){state.destination=url;}}},async fetch(url,options){if(options?.method==='POST'){state.requests.push(JSON.parse(options.body));return Response.json({provider:'stitch',redirectUrl:state.redirect});}const discounted=new URL(url).searchParams.get('code');if(state.offline)throw new Error('Failed to fetch');if(discounted&&state.rejectCode){if(state.delay)await state.delay;return Response.json({error:'That code is not valid for this purchase.'},{status:400});}return Response.json(discounted?{amount:150000,list_amount:state.amount,discount:{code:discounted,saved:state.amount-150000}}:{products:[{tier,provider:'stitch',amount:state.amount}]});}};
  const checkout=script.slice(script.indexOf('async function setupMemberCheckout('),script.indexOf('function storefrontHtml('));
  const ready=runInNewContext(pricing+checkout+';setupMemberCheckout();',context);
  return {ready,state,code,apply,pay,message,discount,total,handlers,name};
}

test('a rejected optional code can be removed without stranding a returning student',async()=>{
  const f=checkoutFixture();await f.ready;
  f.state.rejectCode=true;f.code.value='OLD-CODE';f.handlers.input({target:f.code});
  await f.apply.click();
  assert.equal(f.pay.disabled,true);assert.equal(f.apply.textContent,'Remove code');
  assert.match(f.discount.textContent,/cannot be used for this package/);
  assert.equal(f.total.textContent,'R2,500');assert.equal(f.total.dataset.priceState,'needs-confirmation');
  await f.handlers.submit({preventDefault(){}});assert.equal(f.state.requests.length,0);
  await f.apply.click();
  assert.equal(f.code.value,'');assert.equal(f.discount.textContent,'');
  assert.equal(f.total.dataset.priceState,'ready');assert.equal(f.pay.disabled,false);
  await f.handlers.submit({preventDefault(){}});
  assert.equal(f.state.requests[0].email,'buyer@example.test');assert.equal(f.state.requests[0].code,'');
});

test('clearing a rejected code automatically requests the normal package price',async()=>{
  const f=checkoutFixture();await f.ready;
  f.state.rejectCode=true;f.code.value='OLD-CODE';await f.apply.click();
  f.code.value='';await f.handlers.input({target:f.code});
  assert.equal(f.total.textContent,'R2,500');assert.equal(f.total.dataset.priceState,'ready');
  assert.equal(f.discount.textContent,'');assert.equal(f.pay.disabled,false);
  assert.doesNotMatch(f.message.textContent,/code|unavailable/i);
});

test('a late rejected-code response cannot overwrite a fresh price after clearing the code',async()=>{
  const f=checkoutFixture();await f.ready;
  let release;f.state.delay=new Promise(resolve=>{release=resolve;});
  f.state.rejectCode=true;f.code.value='OLD-CODE';const pending=f.apply.click();
  f.code.value='';await f.handlers.input({target:f.code});
  release();await pending;
  assert.equal(f.total.dataset.priceState,'ready');assert.equal(f.pay.disabled,false);
  assert.equal(f.discount.textContent,'');assert.equal(f.apply.textContent,'Apply');
});

test('temporary pricing failures can be retried without changing customer details',async()=>{
  const f=checkoutFixture();await f.ready;f.state.offline=true;await f.apply.click();
  assert.equal(f.pay.disabled,true);assert.equal(f.apply.textContent,'Retry price');
  f.state.offline=false;await f.apply.click();
  assert.equal(f.pay.disabled,false);assert.equal(f.total.textContent,'R2,500');
});

test('the done-for-you page uses current store packages and chrome styling',()=>{
  assert.equal(purchaseAsset(new URL('https://ecomsa.store/done-for-you/')),'/esa/chrome/done-for-you.txt');
  const html=read('public/esa/chrome/done-for-you.txt');
  assert.match(html,/esa-purchase esa-dfy/);
  assert.match(html,/Your store\.<br>Built for you\./);
  for(const tier of ['store','store-5000','launch']) {
    assert.match(html,new RegExp(`href="/buy/${tier}/"`));
    assert.match(html,new RegExp(`data-tier-price="${tier}"`));
  }
  assert.match(html,/3 months of mentorship/);
  assert.match(html,/R1,899 a month/);
  assert.doesNotMatch(html,/href="\/checkout\/(complete|ads)/);
});
test('typing a coupon disables payment until repriced; the exact code and tier are submitted',async()=>{
  const f=checkoutFixture();await f.ready;assert.equal(f.pay.disabled,false);
  f.code.value='STUDENT';f.handlers.input();assert.equal(f.pay.disabled,true);
  await f.apply.click();assert.equal(f.total.textContent,'R1,500');assert.equal(f.pay.disabled,false);
  await f.handlers.submit({preventDefault(){}});
  assert.equal(f.state.requests.length,1);assert.equal(f.state.requests[0].code,'STUDENT');assert.equal(f.state.requests[0].tier,'store');
  assert.equal(f.state.destination,'https://express.stitch.money/pay/fixture');
});

test('store review is discoverable and its checkout submits the R300 Stitch product',async()=>{
  for(const path of ['/buy/store-review/','/checkout/store-review/']) assert.equal(purchaseAsset(new URL(path,'https://ecomsa.store')), '/esa/chrome/buy-store-review.txt');
  for(const file of ['public/esa/chrome/home.txt','public/esa/chrome/buy.txt']) assert.match(read(file),/href="\/buy\/store-review\/"/);
  const html=read('public/esa/chrome/buy-store-review.txt');
  assert.match(html,/data-member-tier="store-review"/);
  assert.match(html,/data-provider="stitch"/);
  assert.match(html,/Direct WhatsApp contact with Josh/);
  assert.match(html,/not a store build or ongoing mentorship/);
  const f=checkoutFixture('store-review',30000);await f.ready;
  assert.equal(f.total.textContent,'R300');assert.equal(f.pay.disabled,false);
  await f.handlers.submit({preventDefault(){}});
  assert.equal(f.state.requests[0].tier,'store-review');
  assert.equal(f.state.destination,'https://express.stitch.money/pay/fixture');
});
test('a price change is displayed for review before any payment link is created',async()=>{
  const f=checkoutFixture();await f.ready;f.state.amount=260000;
  await f.handlers.submit({preventDefault(){}});
  assert.equal(f.state.requests.length,0);assert.match(f.message.textContent,/price has changed/);assert.equal(f.total.textContent,'R2,600');
});
test('invalid customer details and unsafe provider responses cannot navigate the buyer',async()=>{
  const f=checkoutFixture();await f.ready;f.name.value=' ';f.handlers.input();assert.equal(f.pay.disabled,true);
  await f.handlers.submit({preventDefault(){}});assert.equal(f.state.requests.length,0);
  f.name.value='Test Buyer';f.handlers.input();f.state.redirect='https://attacker.example/pay';
  await f.handlers.submit({preventDefault(){}});assert.equal(f.state.destination,'');assert.match(f.message.textContent,/Unexpected checkout destination/);
});


test('every current package submits its tier and redirects to Stitch',async()=>{
 for(const [tier,amount] of Object.entries({community:300000,course:84900,store:350000,'store-5000':750000,launch:1500000,'store-review':30000,complete:600000,ads:100000,'store-express':450000,'complete-express':700000})){
  const f=checkoutFixture(tier,amount);await f.ready;assert.equal(f.pay.disabled,false,tier);
  await f.handlers.submit({preventDefault(){}});assert.equal(f.state.requests.length,1,tier);
  assert.equal(f.state.requests[0].tier,tier);assert.equal(f.state.destination,'https://express.stitch.money/pay/fixture');
 }
});
