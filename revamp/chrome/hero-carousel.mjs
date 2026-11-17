import {readFileSync} from 'node:fs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const play='<svg class="i" aria-hidden="true"><use href="#i-play"/></svg>';
// The film stage in the home hero: one player, and a playlist the visitor
// chooses from. Nothing plays by itself and one film never rolls into the next.
// The films, their order and their captions come from hero-videos.json; the
// first one is the film shown before anything is chosen.
export function heroCarousel(){
 const videos=JSON.parse(readFileSync('revamp/chrome/hero-videos.json','utf8'));
 const meta=v=>`${v.detail} · ${v.duration}`;
 const [first]=videos;
 return `<div class="stage green" data-stories aria-label="Meet Joshua and hear from students">
 <div class="player" data-story-player data-src="${esc(first.url)}">
 <img src="${esc(first.poster)}" width="960" height="540" alt="${esc(first.title)}" fetchpriority="high">
 <video controls playsinline preload="none" aria-label="Selected film"></video>
 <button class="player__ui" type="button" data-story-play aria-label="Watch ${esc(first.title)}"><span class="player__play">${play}</span><span class="player__cap"><strong data-story-title>${esc(first.title)}</strong><span data-story-meta>${esc(meta(first))}</span></span></button>
 </div>
 <div class="playlist" role="group" aria-label="Choose a film">${videos.map((v,i)=>`<button class="story" type="button" data-story aria-pressed="${i===0}" data-title="${esc(v.title)}" data-meta="${esc(meta(v))}" data-src="${esc(v.url)}" data-poster="${esc(v.poster)}"><img src="${esc(v.poster)}" width="72" height="44" alt="" loading="lazy"><span><strong>${esc(v.title)}</strong><small>${esc(meta(v))}</small></span></button>`).join('')}</div>
 <p class="fine stage__note">Real people, in their own words. Individual experiences vary. <span data-story-error hidden>Film not loading? <a href="${esc(first.url)}" target="_blank" rel="noopener">Open it directly</a>.</span></p>
 </div>`;
}
