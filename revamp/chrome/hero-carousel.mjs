import {readFileSync} from 'node:fs';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function heroCarousel(){
 const videos=JSON.parse(readFileSync('revamp/chrome/hero-videos.json','utf8'));
 return `<section class="esa-story-carousel" aria-label="Meet ESA and hear from students" aria-roledescription="carousel" data-story-carousel>
 <div class="esa-story-stage">${videos.map((v,i)=>`<article class="esa-story-slide" data-story-slide data-title="${esc(v.title)}" data-position="${i===0?'active':i===1?'next':i===videos.length-1?'previous':'hidden'}" ${i>1&&i<videos.length-1?'hidden':''} aria-label="${i+1} of ${videos.length}: ${esc(v.title)}" aria-roledescription="slide">
 <div class="esa-story-frame ${v.kind==='portrait'?'is-portrait':''}"><button type="button" class="esa-story-play" aria-label="Watch ${esc(v.title)}"><img src="${esc(v.poster)}" width="960" height="540" alt="${esc(v.title)}" loading="${i===0?'eager':'lazy'}"><span class="esa-story-play-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></button><video hidden controls playsinline preload="none" poster="${esc(v.poster)}" data-src="${esc(v.url)}" aria-label="${esc(v.title)}"></video></div>
 <div class="esa-story-caption"><strong>${esc(v.title)}</strong><span>${esc(v.detail)} · ${esc(v.duration)}</span></div><p class="esa-story-error" hidden>Video unavailable. <a href="${esc(v.url)}" target="_blank" rel="noopener">Open the video</a></p></article>`).join('')}</div>
 <div class="esa-story-controls"><button type="button" data-story-prev aria-label="Previous video">←</button><div class="esa-story-dots" aria-label="Choose a video">${videos.map((v,i)=>`<button type="button" data-story-index="${i}" aria-label="Select ${esc(v.title)}" aria-pressed="${i===0}"><span></span></button>`).join('')}</div><button type="button" data-story-next aria-label="Next video">→</button></div>
 <p class="esa-story-selection" aria-live="polite" aria-atomic="true" data-story-selection>1 / ${videos.length} · ${esc(videos[0].title)}</p>
 <p class="esa-story-note">Real people, in their own words. Individual experiences vary.</p></section>`;
}
