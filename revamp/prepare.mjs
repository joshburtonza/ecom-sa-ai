// Release packaging: only selected public assets enter the Site checkout.
import {readFileSync,writeFileSync,mkdirSync,cpSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=new URL('../../esa-revamp-mock/',import.meta.url),dest=new URL('../public/esa/',import.meta.url);
const read=p=>readFileSync(new URL(p,source),'utf8');
mkdirSync(dest,{recursive:true});
const manifest=JSON.parse(read('.migration-candidate/manifest.json'));
for(const file of manifest.files){if(['index.html','app.js'].includes(file.path))continue;const target=new URL(file.path,dest);mkdirSync(new URL('./',target),{recursive:true});cpSync(new URL('.migration-candidate/public/'+file.path,source),target,{recursive:true});}
let app=read('app.js');
app=app.slice(0,app.indexOf('function audit(){'))+app.slice(app.indexOf('function scheduleAt('));
app=app.replace("doneForYou,audit,contact,terms","doneForYou,contact,terms");
app=app.replace("location.hash.slice(1)||'home'","releaseRoute()").replace('Preview · no payment','One payment').replace(' · Mockup','');
app=app.replaceAll('Transfer and cancellation terms must be confirmed before launch.','Contact the team before booking if you need help choosing your date.').replaceAll('Proposal detail to confirm: session frequency, length and support between sessions. Those are not promised in this preview.','Mentorship enrolment is not open yet. Ask the team about availability.');
app=app.replaceAll("'assets/","'/esa/assets/").replaceAll('"assets/','"/esa/assets/').replaceAll('"media/','"/esa/media/');
const boot="window.addEventListener('hashchange',render);render();setInterval(tick,1000);";
assert.ok(app.endsWith(boot+'\n')||app.endsWith(boot));app=app.slice(0,app.lastIndexOf(boot));
const overrides=readFileSync(new URL('production.js',import.meta.url),'utf8');
const payment=readFileSync(new URL('payments.js',import.meta.url),'utf8').replace('PAYMENT PREVIEW · LIVE PAYMENTS DISABLED','SECURE YOCO CHECKOUT');
const program=payment+'\n'+app+'\n'+overrides;
const pixel=`\nif(!window.fbq){const n=window.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments);};if(!window._fbq)window._fbq=n;n.push=n;n.loaded=true;n.version='2.0';n.queue=[];const script=document.createElement('script');script.async=true;script.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(script);n('init','2082331702411905');n('track','PageView');}`;
writeFileSync(new URL('app.js',dest),program+'\n'+boot+pixel);
const context=vm.createContext({document:{getElementById(){return {};}}});
vm.runInContext(program,context);
const paths=vm.runInContext('releasePaths',context);
let shell=read('index.html').replace(/<div class="review-bar">.*?<\/div>\n/,'').replace('<a href="#audit">Proposal & audit</a>','').replace('<small>Local review only. No payments, tracking or personal data collected.</small>','<small>Ecom SA · South African e-commerce education &amp; support.</small>').replace('href="style.css"','href="/esa/style.css"').replace('src="app.js"','src="/esa/app.js"');
shell=shell.replace('Private Ecom SA redesign proposal. No payments or data collection.','Practical e-commerce training, community and store-building help for South Africans.').replace('<meta name="robots" content="noindex,nofollow">','');
for(const [route,path] of Object.entries(paths)){
  const body=vm.runInContext(route.startsWith('checkout-')?`checkout(${JSON.stringify(route.slice(9))})`:`pages[${JSON.stringify(route)}]()`,context);
  let html=shell.replace('<main id="content" tabindex="-1"></main>',`<main id="content" tabindex="-1">${body}</main>`);
  html=html.replaceAll('assets/','/esa/assets/').replaceAll('media/','/esa/media/').replaceAll('/esa//esa/','/esa/');
  html=html.replace(/href="#([a-z-]+)"/g,(match,key)=>paths[key]?`href="${paths[key]}"`:match);
  if(route==='home')html=html.replace('<a class="header-cta" href="/mastermind/">Start here <span>↗</span></a>','<a class="header-cta" href="/checkout/community/">Get Community Access <span>↗</span></a>');
  html=html.replace('Ecom SA · Revamp proposal',`Ecom SA · ${route==='home'?'Start something of your own':route.replaceAll('-',' ')}`);
  html=html.replace('</head>',`<link rel="canonical" href="https://joinecomsa.co.za${path}"><link rel="icon" href="/favicon.png"><meta name="facebook-domain-verification" content="0msmmw8u8vxii731odsezg77r9om7b"><meta property="og:image" content="https://joinecomsa.co.za/og.png">${route.startsWith('checkout-')?'<meta name="robots" content="noindex,nofollow">':''}</head>`);
  assert.ok(!html.includes('PROPOSAL · NOT LIVE'));assert.ok(!html.includes('DRAFT DISCLOSURES'));
  writeFileSync(new URL(route+'.txt',dest),html);
}
console.log('Prepared production pages and selected assets: '+Object.keys(paths).length+' routes.');
