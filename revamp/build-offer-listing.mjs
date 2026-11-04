import {readFileSync,writeFileSync,copyFileSync,readdirSync} from 'node:fs';
import {parse,parseFragment,serialize} from 'parse5';
const path='public/buy/index.html';
// Imported go-live pages once referenced an orphaned hashed stylesheet.
// Restore source CSS before every build so optimization emits the asset again.
for(const file of [path,...readdirSync('public/buy',{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>`public/buy/${e.name}/index.html`)]){
 const html=readFileSync(file,'utf8').replace(/\/esa\/cached\/purchase-[a-zA-Z0-9]+\.css/g,'/esa/chrome/purchase.css');
 writeFileSync(file,html);
}
const doc=parse(readFileSync(path,'utf8'));
const all=n=>[n,...(n.childNodes||[]).flatMap(all)];
const attr=(n,key)=>n.attrs?.find(a=>a.name===key)?.value;
const hasClass=(n,name)=>(attr(n,'class')||'').split(' ').includes(name);
const nodes=all(doc),catalog=nodes.find(n=>n.tagName==='section'&&hasClass(n,'purchase-catalog'));
const card=tier=>{
 const found=nodes.find(n=>n.tagName==='li'&&hasClass(n,'purchase-offer')&&all(n).some(c=>c.tagName==='a'&&attr(c,'href')===`/buy/${tier}/`));
 if(!found)throw new Error('Missing offer '+tier);
 return serialize({nodeName:'#document-fragment',childNodes:[found]});
};
const community=`<li class="purchase-offer offer-community"><div class="purchase-offer-top"><span>Learn with the community</span></div><h2>Community access</h2><p class="purchase-offer-description">Practical lessons, store tools and a South African community to help you build.</p><p class="purchase-offer-price" data-tier-price="community">R2,500</p><p class="purchase-period">Once off. No monthly community fee.</p><ul class="purchase-points"><li>Lessons and member dashboard</li><li>AI tools for your store</li><li>WhatsApp and Discord community</li></ul><a class="purchase-button" href="/checkout/community/">View community access ↗</a><p class="offer-scope">Personal mentorship and store builds are separate.</p></li>`;
const groups=[
 ['learn','Learn and get support','Choose self-paced lessons, community access or a defined mentorship period.',community+card('course')+card('mentorship-1')+card('mentorship-2')+card('mentorship-3')],
 ['build','Get your store built','Compare the build, support and management included in each package.',card('store')+card('store-5000')+card('launch')],
 ['improve','Review or manage your store','Already have a store? Get a second opinion or ongoing help.',card('store-review')+card('store-management')]
];
const groupsHtml=groups.map(([id,title,description,cards])=>`<section class="offer-group" id="${id}" aria-labelledby="${id}-title"><div class="offer-group-heading"><h2 id="${id}-title">${title}</h2><p>${description}</p></div><ul class="purchase-offers">${cards}</ul></section>`).join('');
catalog.childNodes=catalog.childNodes.filter(n=>!(n.tagName==='ul'&&hasClass(n,'purchase-offers'))&&!hasClass(n,'offer-group'));
const sections=parseFragment(groupsHtml).childNodes;sections.forEach(n=>n.parentNode=catalog);catalog.childNodes.unshift(...sections);
const intro=nodes.find(n=>hasClass(n,'purchase-intro'));
intro.childNodes=intro.childNodes.filter(n=>!hasClass(n,'offer-shortcuts'));
const shortcuts=parseFragment('<nav class="offer-shortcuts" aria-label="Find a package"><a href="#learn">Learn &amp; get support</a><a href="#build">Get a store built</a><a href="#improve">Review &amp; manage</a></nav>').childNodes;shortcuts.forEach(n=>n.parentNode=intro);intro.childNodes.push(...shortcuts);
const head=nodes.find(n=>n.tagName==='head');
for(const node of nodes)if(node.tagName==='link'&&/\/esa\/cached\/offers-[a-zA-Z0-9]+\.css/.test(attr(node,'href')||''))node.attrs.find(a=>a.name==='href').value='/esa/chrome/offers.css?v=20261104-offers';
if(!nodes.some(n=>attr(n,'href')?.includes('/esa/chrome/offers.css'))) {
 const link=parseFragment('<link rel="stylesheet" href="/esa/chrome/offers.css?v=20261104-offers">').childNodes[0];link.parentNode=head;head.childNodes.push(link);
}
copyFileSync('revamp/chrome/offers.css','public/esa/chrome/offers.css');
writeFileSync(path,serialize(doc));
console.log('Grouped current offers and restored community discovery. Checkout tiers unchanged.');
