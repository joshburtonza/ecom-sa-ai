import {readFileSync,existsSync} from 'node:fs';
import ts from 'typescript';

// Reuse the approved gallery data, rather than maintaining a second set of claims.
const source=ts.createSourceFile('app.js',readFileSync('public/esa/app.js','utf8'),ts.ScriptTarget.Latest,true);
const declaration=source.statements.filter(ts.isVariableStatement).flatMap(s=>s.declarationList.declarations).find(d=>d.name.getText(source)==='memberWins');
if(!declaration?.initializer)throw Error('Approved member result gallery is missing');
export const memberProof=JSON.parse(declaration.initializer.getText(source));
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function expandedProof(){
 const first=[],updates=[],seen=new Set();
 memberProof.forEach((item,index)=>{
  if(!existsSync('public'+item.src))throw Error('Missing approved proof asset: '+item.file);
  const card=`<figure class="result-item"><a href="${escape(item.src)}" data-proof-index="${index}"><img src="${escape(item.src)}" loading="lazy" decoding="async" alt="${escape(item.alt)}"></a><figcaption><div class="result-heading"><strong>${escape(item.name)}</strong><span>${item.role==='operator'?'Operator result':'Member-shared example'}</span></div><p>${escape(item.alt)}</p><a class="text-link" href="${escape(item.src)}" data-proof-index="${index}">View full screenshot <span aria-hidden="true">&#8599;</span></a></figcaption></figure>`;
  if(seen.has(item.name))updates.push(card);else{seen.add(item.name);first.push(card);}
 });
 return `<section class="band proof result-wall"><div class="wrap"><div class="section-heading"><div><p class="eyebrow">Inside the ESA community</p><h2>Real businesses.<br>Real work.</h2><p class="result-count">${memberProof.length} shared screenshots &middot; ${seen.size} people</p></div><p>Orders, sales reports and fulfilment from the ESA community. Open the original screenshots and see the context for yourself.</p></div><div class="results-grid">${first.join('')}</div><details class="proof-more"><summary>More updates from these members &middot; ${updates.length} screenshots <span aria-hidden="true">+</span></summary><div class="results-grid">${updates.join('')}</div></details><p class="fine">Member-supplied examples, not independently audited or typical results. Operator examples are labelled. Sales are not profit. Some screenshots cover overlapping periods; do not add them together. These are not evidence of results from the new premium package.</p></div></section>`;
}
