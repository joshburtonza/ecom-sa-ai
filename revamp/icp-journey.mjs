import {readFileSync,writeFileSync} from 'node:fs';
const changes=[
 ['Start with the R399 live Mastermind to understand the products, costs and first steps. It is a separate booking, not included in community access.','Ask us which route fits your situation before you pay. Tell us what you have tried, what you are unsure about and whether you want to learn the setup or get help building it.'],
 ['See everything included ↗</a>','See everything included ↗</a><p class="fine">Prefer help with the technical setup? <a href="/done-for-you">Compare store-build services</a>.</p>'],
 ['<summary>What if I’m not ready to join?</summary>','<summary>What if I am not sure this is right for me?</summary>'],
 ['<summary>Can you promise I’ll make money?</summary>','<summary>Will joining guarantee sales?</summary>'],
 ['<h2>Everything you get</h2>','<h2>Help for your next step</h2>']
];
for(const file of ['public/esa/home.txt','public/esa/app.js','revamp/storefront.js']){
 let source=readFileSync(file,'utf8');
 for(const [a,b] of changes)source=source.replaceAll(a,b);
 writeFileSync(file,source);
}
