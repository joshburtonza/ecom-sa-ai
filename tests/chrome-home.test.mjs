import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync, statSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {legacyHomeScript, shouldServeChromeHome} from '../worker/chrome-home.ts';

test('the current home page answers every ecomsa.store home address, including the retired old-app flag', () => {
  for(const url of ['https://ecomsa.store/?utm_source=fb','https://ecomsa.store/?esa_legacy=1']) assert.equal(shouldServeChromeHome(new URL(url)),true,url);
  for(const url of ['https://joinecomsa.co.za/','https://members.joinecomsa.co.za/','https://www.ecomsa.store/','https://ecomsa.store/checkout/community/','https://ecomsa.store/api/payments/yoco-webhook']) {
    assert.equal(shouldServeChromeHome(new URL(url)),false,url);
  }
});

// The old single-page app is retired. Its hash links (old ads, bio links,
// bookmarks) open the same page in the current design, on the same origin
// (where a buyer's payment cookie lives), with the campaign tags and code kept.
function follow(href){
  let destination=null,replaced=null;
  const window={location:{href,replace(value){destination=value;}},history:{replaceState(_,__,value){replaced=value;}},addEventListener(){}};
  runInNewContext(legacyHomeScript(),{URL,window});
  return {destination,replaced};
}

test('a buyer coming back from Yoco goes to the booking confirmation with the order kept', () => {
  for(const hash of ['#payment-return-11111111-1111-4111-8111-111111111111','#payment-cancelled-fixture','#payment-failed-fixture']) {
    for(const prefix of ['https://ecomsa.store/?utm_source=fb&code=ESA799','https://ecomsa.store/?esa_legacy=1&utm_source=fb&code=ESA799']) {
      const result=new URL(follow(prefix+hash).destination);
      assert.equal(result.origin,'https://ecomsa.store');
      assert.equal(result.pathname,'/booked/');
      assert.equal(result.hash,hash);
      assert.equal(result.searchParams.has('esa_legacy'),false);
      assert.equal(result.searchParams.get('utm_source'),'fb');
      assert.equal(result.searchParams.get('code'),'ESA799');
    }
  }
});

test('old app links open their page in the current design', () => {
  const expected={'#checkout-community':'/checkout/community/','#community':'/checkout/community/','#membership':'/checkout/community/','#checkout-mentorship':'/checkout/community/',
    '#mastermind':'/mastermind/','#masterclass':'/mastermind/','#checkout-mastermind':'/checkout/mastermind/','#done-for-you':'/done-for-you',
    '#checkout-store':'/checkout/store/','#checkout-complete':'/checkout/complete/','#checkout-ads':'/checkout/ads/','#contact':'/contact/','#terms':'/terms/'};
  for(const [hash,path] of Object.entries(expected)) {
    const result=new URL(follow('https://ecomsa.store/?esa_legacy=1&utm_source=fb&code=YOURNEXT40'+hash).destination);
    assert.equal(result.origin+result.pathname,'https://ecomsa.store'+path,hash);
    assert.equal(result.hash,'',hash);
    assert.equal(result.searchParams.has('esa_legacy'),false,hash);
    assert.equal(result.searchParams.get('code'),'YOURNEXT40',hash);
  }
  // #home is already this page: the address is tidied, nothing reloads.
  const home=follow('https://ecomsa.store/?esa_legacy=1#home');
  assert.equal(home.destination,null);
  assert.equal(home.replaced,'https://ecomsa.store/');
});

test('new homepage anchors stay put, and a later Yoco hash still goes to the confirmation', () => {
  for(const hash of ['', '#', '#esa-offers-home', '#esa-results-home', '#esa-content-home', '#something-else']) {
    const location={href:'https://ecomsa.store/'+hash,replace(){throw Error('unexpected navigation');}};
    let onHash;
    runInNewContext(legacyHomeScript(),{URL,window:{location,history:{replaceState(){throw Error('unexpected rewrite');}},addEventListener(name,fn){assert.equal(name,'hashchange');onHash=fn;}}});
    let target;
    location.href='https://ecomsa.store/#payment-return-fixture';
    location.replace=value=>{target=value;};
    onHash();
    assert.equal(target,'https://ecomsa.store/booked/#payment-return-fixture');
  }
});

test('homepage is self-contained, indexable and linked to existing sales systems', () => {
  const html=readFileSync('public/esa/chrome/home.txt','utf8');
  // The owner's headline keeps the feeling; the line under it names the buyer who tried before.
  assert.match(html,/<h1 class="display" id="esa-title-home"><span>You have always known\.<\/span><span class="grad">You deserve more\.<\/span><\/h1>/);
  assert.match(html,/You tried a course or a store and got nowhere\. That is on the course, not on you\. This time you build it properly, with the help you were promised\./);
  assert.doesNotMatch(html,/habits holding you back/);
  assert.doesNotMatch(html,/Violence Is|Not against people|Not against yourself/);
  // The hero's first button lands on the recommended package, with its price and button on screen.
  assert.match(html, /class="actions actions--center esa-hero-actions">\s*<a class="btn btn--primary" href="#esa-unlock-home">I'm ready for more /);
  assert.match(html, /<article class="plan plan--featured green reveal" id="esa-unlock-home" data-plan="community">/);
  // One filled button in the hero: the affiliate programme lives in the footer.
  assert.equal((html.slice(html.indexOf('data-section="hero"'),html.indexOf('data-section="offers"')).match(/btn--primary/g)||[]).length,1);
  assert.doesNotMatch(html,/esa-creator-hero|esa-creator-invite/);
  assert.match(html,/<a href="https:\/\/members\.joinecomsa\.co\.za\/creators">Creator Program<\/a>/);
  // One buyer, three reasons: family, something of their own, freedom. Each
  // card opens the quiz at that reason, and is a plain link without it.
  assert.match(html,/<span>The store was<\/span><span>never the point\.<\/span>/);
  for(const identity of ['family','career','freedom']) assert.ok(html.includes(`<a class="reason chrome reveal" href="#esa-unlock-home" data-identity-open="" data-identity="${identity}">`),identity);
  assert.match(html,/I want to leave them something I built\./);
  for(const film of ['/esa/media/esa-omri-story.mp4','/esa/media/esa-kaylan-story.mp4']) assert.ok(html.includes(`<button class="link" type="button" data-video-open="" data-video-url="${film}"`),film);
  // The six mixed "Sound familiar?" cards and the lecture section are gone.
  assert.doesNotMatch(html,/esa-recognition|You built the store\. It didn't sell\.|A Meta ads outage is outside your control|esa-principles/);
  assert.doesNotMatch(html,/Volume negates luck|Control the controllable/);
  assert.match(html,/rel="canonical" href="https:\/\/ecomsa.store\/"/);
  assert.doesNotMatch(html,/noindex|myshopify\.com|cdn\.shopify|\{%|href="\.\//i);
  // The free webinar is served on ecomsa.store too (owner, 17 Nov 2026), so the home page links it.
  for(const path of ['/checkout/community/','/done-for-you','/terms/','https://members.joinecomsa.co.za/','/webinar/']) assert.ok(html.includes(`href="${path}"`),path);
  assert.match(html,/\/esa\/track\.js/);
  assert.match(html,/storefront-traffic\.js/);
  assert.doesNotMatch(html,/src="\/esa\/app\.js/);
  // The old home script and styles are gone; the v2 script runs after the legacy routing.
  assert.doesNotMatch(html,/esa-home-|esa-glass-/);
  const behaviour=html.match(/src="(\/esa\/cached\/esa-[a-f0-9]+\.js)"/);
  assert.ok(behaviour);
  assert.ok(html.indexOf('data-esa-legacy-routing')<html.indexOf(behaviour[1]));
  for(const [,asset] of html.matchAll(/(?:src|href|data-proof-url|data-poster)="(\/esa\/(?:chrome|cached)\/[^"?]+)(?:\?[^" ]*)?"/g)) assert.ok(existsSync('public'+asset.replace('/esa/cached/','/esa/perf/')),asset);
  // Five student results, each with its full screenshot behind it.
  assert.equal((html.match(/data-proof-open/g)||[]).length,5);
  // The stacked cards are students only; the team's own stores sit on the board, labelled as such.
  assert.doesNotMatch(html.slice(html.indexOf('<ol class="stack"'),html.indexOf('</ol>',html.indexOf('<ol class="stack"'))),/ESA operator|Operator example|Founder/);
  // WhatsApp stays one tap away on a phone, in the join bar, and opens in a new tab.
  assert.match(html, /class="btn btn--chrome dock__wa" href="https:\/\/wa\.me\/27812705358" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /aria-label="Chat with ESA on WhatsApp \(opens in a new tab\)"/);
});

test('homepage reads the founder, the packages, the proof, then how it works', () => {
  const html=readFileSync('public/esa/chrome/home.txt','utf8');
  // The order the owner set on 17 Nov 2026. Each section names itself.
  assert.deepEqual([...html.matchAll(/<section[^>]* data-section="([a-z]+)"/g)].map(match=>match[1]),
    ['hero','offers','results','learning','meet','path','faq','refund','closing']);
  const at=name=>{const index=html.indexOf(name);assert.ok(index>=0,name);return index;};
  // The strip under the films is the owner's four numbers, each with what it
  // measures, and the line that says what they are not. No package prices here.
  const strip=html.slice(at('<ul class="creds"'),at('id="esa-offers-home"'));
  for(const text of ['R1.7m','Community store sales, in 2 months','R400k+','Our own stores, in one month','Franz S, a student, lifetime store sales','Average reply when you are stuck','Sales, not profit. Separate stores and periods. Individual results vary.']) assert.ok(strip.includes(text),text);
  assert.doesNotMatch(strip,/data-tier-price/);
  // While the sale runs the homepage buttons carry the Black Friday codes.
  assert.match(html,/data-buy="" href="\/checkout\/community\/" data-sale-href="\/checkout\/community\/\?code=YOURNEXT40" data-sale-label="Claim 40% off · Pay in full">Unlock my store /);
  assert.match(html,/data-sale-prefix="Ready now\? " href="\/buy\/store\/" data-sale-href="\/buy\/store\/\?code=BUILDFOR60" data-sale-label="Ready now\? Claim 60% off · Pay in full">Ready now\? Pay in full /);
  // The sale is a button label and one line, not a separate coloured box on the card.
  assert.doesNotMatch(html,/esa-sale-tag/);
  assert.equal((html.match(/class="fine esa-sale-note"/g)||[]).length,3);
  // The card's default is the cautious one. It names the package and code the
  // page script asks the members site about before saying anything more.
  assert.match(html,/<p class="fine esa-sale-note" data-sale-end="\d+" data-sale-tier="store" data-sale-code="BUILDFOR60" data-sale-later-text="60% off ends 30 November 2026\. Pay in full or over time\." data-sale-later-label="Pay over time · 60% off" hidden="">60% off ends 30 November 2026 when you pay in full\. Pay Later is at the full price\.<\/p>/);
  // Three homepage packages, highest price first. All other options live on /buy/.
  assert.equal((html.match(/<article class="plan /g)||[]).length,3);
  assert.doesNotMatch(html,/esa-course-offer|data-tier-price="course"/);
  assert.deepEqual([...html.matchAll(/data-plan="([^"]+)"/g)].map(m=>m[1]),['store-5000','store','community']);
  for(const tier of ['community','store','store-5000']) assert.ok(html.includes(`data-tier-price="${tier}"`),tier);
  // The bigger package starts with a conversation; paying straight away comes second.
  const store=html.slice(at('data-plan="store"'),at('class="plans__foot'));
  assert.ok(store.indexOf('Talk to Josh first')<store.indexOf('data-buy'));
  assert.match(store,/<a class="btn btn--primary btn--block" href="https:\/\/wa\.me\/27812705358\?text=/);
  // Pay Later sits beside the price, in Stitch's own wording, hidden until the price service confirms it.
  assert.equal((html.match(/class="plan__later" data-pay-later="(?:community|store|store-5000)" hidden=""/g)||[]).length,3);
  assert.match(html,/Split your purchase with interest-free payments from <strong><span data-pay-later-example="community"><\/span>\/m<\/strong>/);
  assert.equal((html.match(/class="link esa-pay-later-button" data-pay-later="(?:community|store|store-5000)" hidden=""/g)||[]).length,3);
  // The journey after paying, for each way of joining, in the site's own post-payment steps.
  assert.match(html,/<span>What happens<\/span><span>after you pay\.<\/span>/);
  assert.equal((html.match(/class="journey chrome reveal"/g)||[]).length,2);
  assert.match(html,/six-digit code we send you\. No password to remember\./);
  assert.match(html,/Shopify collaborator access\. Never a password\./);
  // The owner's three time commitments, stated where the buyer decides.
  assert.match(html,/We reply in about 15 minutes on average\./);
  assert.match(html,/We build it in 5 to 7 days/);
  assert.match(html,/You hear from us every 2 to 3 days while we build\./);
  assert.match(html,/a check-in every Saturday/);
  // Said once per page: the Pay Later terms, and the member board. Not a banner
  // on every page or a result line under every package.
  assert.equal((html.match(/class="esa-pay-later-terms"/g)||[]).length,1);
  assert.match(html,/Payments stay due whether or not your store makes sales\./);
  assert.doesNotMatch(html,/esa-split-banner|esa-card-win/);
  assert.equal((html.match(/class="esa-proof-board"/g)||[]).length,1);
  assert.match(html,/href="\/checkout\/community\/\?payment=pay-later">Pay over time/);
  // The sale and the price are announced under the hero buttons, hidden until the page script confirms the date.
  assert.match(html,/<a class="salechip esa-hero-sale" data-esa-marketing="hero-sale" data-sale-end="\d+" hidden="" href="#esa-offers-home">Lock in up to 60% off before 30 November /);
  assert.match(html,/<p class="hero__pay esa-hero-pay" data-esa-marketing="hero" data-hero-price="community">/);
});

test('homepage offers independent videos', () => {
  const html=readFileSync('public/esa/chrome/home.txt','utf8');
  // One player and a playlist: the introduction first, and every film chosen by the visitor.
  const stage=html.slice(html.indexOf('data-stories'),html.indexOf('<ul class="creds"'));
  assert.match(stage,/data-story-player="" data-src="\/esa\/media\/ecom-sa-intro-light\.mp4"/);
  const films=[...stage.matchAll(/data-story="" aria-pressed="(true|false)" data-title="([^"]+)" data-meta="[^"]+" data-src="([^"]+)"/g)];
  assert.equal(films.length,7);
  assert.deepEqual(films.map(film=>film[1]),['true','false','false','false','false','false','false']);
  assert.equal(films[0][3],'/esa/media/ecom-sa-intro-light.mp4');
  const film='/esa/media/esa-build-something-worth-buying-20261031.mp4';
  for(const url of [film,'/esa/media/esa-johan-journey.mp4','/esa/media/esa-omri-story.mp4','/esa/media/esa-kaylan-story.mp4']) assert.ok(films.some(item=>item[3]===url),url);
  // A film that will not load offers the file itself.
  assert.match(stage,/data-story-error="" hidden="">Film not loading\? <a href="\/esa\/media\/ecom-sa-intro-light\.mp4"/);
  assert.match(html,/data-video-error="" hidden="">Video not loading\? <a href="\/esa\/media\/ecom-sa-intro-light\.mp4"/);
  assert.doesNotMatch(html,/data-video-next|Skip to the new video|2 videos|followed by|autoplay/);
  assert.ok(statSync('public'+film).size<25*1024*1024);
  const pricing=html.indexOf('id="esa-offers-home"');
  assert.ok(html.indexOf('data-stories')<pricing);
  assert.match(html,/href="\/buy\/">Compare all packages &amp; prices/);
  for(const video of html.match(/<video[^>]*>/g)) assert.match(video,/^<video controls="" playsinline="" preload="none"/);
});

async function quoteFixture(result, ok=true) {
  const nodes=['community','store'].map(tier=>({dataset:{tierPrice:tier},textContent:'initial',setAttribute(k,v){this[k]=v;}}));
  const fbq=()=>{};
  runInNewContext(readFileSync('public/esa/chrome/storefront.js','utf8'),{
    window:{fbq},document:{querySelectorAll(){return nodes;}},Intl,AbortSignal,
    fetch:async(url,options)=>{assert.equal(url,'https://members.joinecomsa.co.za/api/buy');assert.equal(options.credentials,'omit');return{ok,json:async()=>result};},
  });
  await new Promise(resolve=>setImmediate(resolve));
  return nodes;
}

test('live backend prices override the design snapshot', async () => {
  const nodes=await quoteFixture({available:true,products:[{tier:'community',amount:124900},{tier:'store',amount:250000}]});
  assert.equal(nodes[0].textContent.replace(/\D/g,''),'1249');
  assert.equal(nodes[1].textContent.replace(/\D/g,''),'2500');
});

// The members site decides whether a sale price can be paid over time. The
// card repeats its answer and never says more than it was told.
async function saleCard(payLater) {
  const note={dataset:{saleTier:'store',saleCode:'BUILDFOR60',saleEnd:String(Date.now()+86400000),saleLaterText:'60% off ends 30 November 2026. Pay in full or over time.',saleLaterLabel:'Pay over time · 60% off'},textContent:'default'};
  const example={dataset:{payLaterExample:'store'},textContent:''};
  const label={nodeType:3,textContent:'Pay over time '};
  const link={dataset:{payLater:'store'},hidden:true,childNodes:[label],href:'/buy/store/?payment=pay-later',getAttribute(){return '/buy/store/?payment=pay-later';}};
  const asked=[];
  runInNewContext(readFileSync('public/esa/chrome/storefront.js','utf8'),{
    window:{fbq(){}},location:{hostname:'ecomsa.store',href:'https://ecomsa.store/'},URL,AbortSignal,
    document:{querySelectorAll(selector){
      if(selector==='[data-sale-later-text]')return[note];
      if(selector==='[data-pay-later],[data-pay-later-example]')return[example,link];
      if(selector==='[data-pay-later-example="store"]')return[example];
      if(selector==='a.esa-pay-later-button[data-pay-later="store"]')return[link];
      return[];
    }},
    fetch:async url=>{asked.push(url);return{ok:true,json:async()=>new URL(url).searchParams.has('code')
      ?{tier:'store',amount:350000,list_amount:875000,pay_later:payLater,discount:{code:'BUILDFOR60',label:'60% off'}}
      :{available:true,products:[{tier:'store',amount:875000,pay_later:true}]}};},
  });
  await new Promise(resolve=>setTimeout(resolve,20));
  return {note,example,label,link,asked};
}

test('the hero names the live price, and keeps its general line without one',async()=>{
  const run=async products=>{
    const text={textContent:'general'},line={dataset:{heroPrice:'community'},querySelector:()=>text};
    runInNewContext(readFileSync('public/esa/chrome/storefront.js','utf8'),{
      window:{fbq(){}},location:{hostname:'ecomsa.store',href:'https://ecomsa.store/'},URL,AbortSignal,
      document:{querySelectorAll:selector=>selector==='[data-hero-price]'?[line]:[]},
      fetch:async()=>({ok:true,json:async()=>({available:true,products})}),
    });
    await new Promise(resolve=>setTimeout(resolve,20));
    return text.textContent;
  };
  assert.equal(await run([{tier:'community',amount:300000,pay_later:true}]),'From R500 a month through Stitch, subject to approval. Or R3,000 once off.');
  assert.equal(await run([{tier:'community',amount:300000,pay_later:false}]),'From R3,000 once off.');
  assert.equal(await run([{tier:'store',amount:875000,pay_later:true}]),'general');
});

test('a sale price that can be paid over time is shown that way on the card',async()=>{
  const card=await saleCard(true);
  assert.equal(card.asked[1],'https://members.joinecomsa.co.za/api/buy?tier=store&code=BUILDFOR60');
  assert.equal(card.note.textContent,'60% off ends 30 November 2026. Pay in full or over time.');
  assert.equal(card.example.textContent,'R583.34');
  assert.equal(card.link.href,'/buy/store/?payment=pay-later&code=BUILDFOR60');
  assert.equal(card.label.textContent,'Pay over time · 60% off ');
});

test('a sale price that must be paid in full keeps the cautious card',async()=>{
  const card=await saleCard(false);
  assert.equal(card.note.textContent,'default');
  assert.equal(card.example.textContent,'R1,458.34');
  assert.equal(card.link.href,'/buy/store/?payment=pay-later');
  assert.equal(card.label.textContent,'Pay over time ');
});

test('unavailable or invalid quotes do not advertise stale prices',async()=>{
  for(const result of [{available:false},{products:[]},{products:[{tier:'community',amount:-1}]},{}]) {
    const nodes=await quoteFixture(result);
    for(const node of nodes) assert.equal(node.textContent,'See checkout');
  }
  const nodes=await quoteFixture({},false);
  assert.equal(nodes[0].textContent,'See checkout');
});
