import {readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync} from 'node:fs';
import {resolve, relative, basename, extname} from 'node:path';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {parse, serialize, parseFragment} from 'parse5';
import {build, transform} from 'esbuild';
import sharp from 'sharp';

const publicRoot = resolve('public');
const output = resolve(publicRoot, 'esa/perf');
mkdirSync(output, {recursive:true});
const cache = new Map();
const report = {pages:[], images:[]};
const attr = (node, name) => node.attrs?.find(item => item.name === name)?.value;
function set(node, name, value) {
  const existing = node.attrs.find(item => item.name === name);
  if (existing) existing.value = String(value);
  else node.attrs.push({name, value:String(value)});
}
function all(node) { return [node, ...(node.childNodes || []).flatMap(all)]; }
function append(head, markup) {
  const node = parseFragment(markup).childNodes[0];
  node.parentNode = head;
  head.childNodes.push(node);
}
function localFile(url) {
  if (!url?.startsWith('/esa/') || url.startsWith('/esa/cached/')) return null;
  const path = resolve(publicRoot, '.' + url.split('?')[0]);
  return path.startsWith(publicRoot + '/') || path.startsWith(publicRoot + '\\') ? path : null;
}
// A page that no build step rewrites (a retired page, a hand-kept one) is
// committed with the hashed links an earlier build gave it. Left alone, it
// would depend on files that exist only where older builds have run, and a
// clean checkout would fail to build or would publish dead links. Such a link
// is pointed back at its source, so every build bundles what its pages link.
function sourceOf(url) {
  const sheet = /^\/esa\/cached\/([a-z0-9-]+)-[A-Z0-9]{8}\.css$/.exec(url || '');
  const script = /^\/esa\/cached\/([a-z0-9-]+)-[a-f0-9]{16}\.js$/.exec(url || '');
  const candidates = sheet ? [`/esa/chrome/${sheet[1]}.css`, `/esa/v2/${sheet[1]}.css`]
    : script ? [`/esa/chrome/${script[1]}.js`, `/esa/v2/${script[1]}.js`, `/esa/${script[1]}.js`] : [];
  return candidates.find(candidate => existsSync(resolve(publicRoot, '.' + candidate))) || url;
}
function emit(name, bytes, extension) {
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0,16);
  const file = `${name}-${hash}${extension}`;
  writeFileSync(resolve(output, file), bytes);
  return '/esa/cached/' + file;
}
async function stylesheet(source, name, resolveDir = publicRoot) {
  const key = 'css:' + source;
  if (cache.has(key)) return cache.get(key);
  const result = await build({
    stdin:{contents:source, loader:'css', resolveDir}, bundle:true, minify:true,
    outdir:output, entryNames:`${name}-[hash]`, assetNames:'[name]-[hash]',
    publicPath:'/esa/cached', loader:{'.woff2':'file','.png':'file','.webp':'file','.jpg':'file'},
    write:false, logLevel:'silent',
    plugins:[{name:'public-assets', setup(builder) {
      builder.onResolve({filter:/^\/esa\//}, args => ({path:resolve(publicRoot,'.'+args.path)}));
    }}],
  });
  let url;
  for (const file of result.outputFiles) {
    writeFileSync(file.path,file.contents);
    if (file.path.endsWith('.css')) url='/esa/cached/'+basename(file.path);
  }
  cache.set(key,url);
  return url;
}
async function scriptAsset(path) {
  if (cache.has(path)) return cache.get(path);
  const result = await transform(readFileSync(path,'utf8'), {loader:'js',minify:true,target:'es2020'});
  const url = emit(basename(path,'.js'),result.code,'.js');
  cache.set(path,url);
  return url;
}
async function imageAsset(path, width, quality) {
  const key=`${path}:${width}:${quality}`;
  if (cache.has(key)) return cache.get(key);
  const bytes=await sharp(path).rotate().resize({width,withoutEnlargement:true}).webp({quality,effort:5}).toBuffer();
  const url=emit(`${basename(path,extname(path))}-${width}`,bytes,'.webp');
  cache.set(key,url);
  report.images.push({source:relative(publicRoot,path).replaceAll('\\','/'),width,originalBytes:readFileSync(path).length,bytes:bytes.length,url});
  return url;
}

async function optimise(path) {
  const before=readFileSync(path);
  const document=parse(before.toString());
  const nodes=all(document), head=nodes.find(node=>node.tagName==='head');
  if (!head) throw new Error('Missing document head: '+path);
  if (!nodes.some(node => node.tagName === 'script' && (attr(node,'src') || '').includes('nov2-countdown'))) {
    append(head, `<script defer src="${await scriptAsset(resolve(publicRoot,'esa/nov2-countdown.js'))}"></script>`);
  }
  const fonts=new Set();
  // Keep functional scripts ahead of remote analytics in the deferred queue.
  const scripts=[];
  for (const node of nodes) {
    if (node.tagName==='style' && node.childNodes.some(child=>child.value?.includes('@font-face'))) {
      const source=node.childNodes.map(child=>child.value||'').join('');
      const href=await stylesheet(source,'site');
      node.tagName=node.nodeName='link'; node.attrs=[{name:'rel',value:'stylesheet'},{name:'href',value:href}]; node.childNodes=[];
    } else if (node.tagName==='link' && attr(node,'rel')==='stylesheet') {
      set(node,'href',sourceOf(attr(node,'href')));
      const path=localFile(attr(node,'href'));
      if (path) set(node,'href',await stylesheet(`@import ${JSON.stringify(attr(node,'href').split('?')[0])};`,basename(path,'.css')));
    }
    if (node.tagName==='link' && attr(node,'rel')==='stylesheet' && attr(node,'href')?.startsWith('/esa/cached/')) {
      const css=readFileSync(resolve(output,basename(attr(node,'href'))),'utf8');
      // esbuild emits a stable list of hashed font URLs; preload the two first-paint faces only.
      for (const url of css.match(/\/esa\/cached\/[^)"'\s]+\.woff2/g)||[]) fonts.add(url);
    }
    if (node.tagName==='script' && attr(node,'src')) {
      set(node,'src',sourceOf(attr(node,'src')));
      const source=attr(node,'src'), path=localFile(source);
      if (path && !source.startsWith('/esa/track.js')) set(node,'src',await scriptAsset(path));
      if (attr(node,'defer')!==undefined) scripts.push(node);
    }
    if (node.tagName==='img') {
      const path=localFile(attr(node,'src'));
      if (!path || !/\.(png|jpe?g|webp)$/i.test(path)) continue;
      const meta=await sharp(path).metadata();
      const portrait=Number(attr(node,'width'))<=140 && attr(node,'width');
      const background=(attr(node,'class')||'').includes('esa-hero-image');
      const widths=[...new Set((portrait?[192,288]:background?[480,960,1600]:[480,960,1280]).map(width=>Math.min(width,meta.width)))];
      const sources=[];
      for(const width of widths) sources.push({width,url:await imageAsset(path,width,background?70:82)});
      set(node,'src',sources.at(-1).url);
      set(node,'srcset',sources.map(item=>`${item.url} ${item.width}w`).join(', '));
      set(node,'sizes',portrait?attr(node,'width')+'px':background?'100vw':'(max-width: 700px) calc(100vw - 40px), 680px');
      if (!attr(node,'width')) set(node,'width',meta.width);
      if (!attr(node,'height')) set(node,'height',meta.height);
      set(node,'decoding','async');
      if (background) set(node,'fetchpriority','low');
    }
    if (node.tagName==='video' && attr(node,'poster')) {
      const path=localFile(attr(node,'poster'));
      if (path) set(node,'poster',await imageAsset(path,960,82));
    }
  }
  // Put styles in the head so scanning discovers them before the body.
  for(const node of nodes.filter(node=>node.tagName==='link'&&attr(node,'rel')==='stylesheet'&&node.parentNode!==head)) {
    node.parentNode.childNodes=node.parentNode.childNodes.filter(child=>child!==node);
    node.parentNode=head; head.childNodes.push(node);
  }
  const existingPreloads=nodes.filter(node=>node.tagName==='link'&&attr(node,'rel')==='preload'&&attr(node,'as')==='font');
  for (const node of existingPreloads) node.parentNode.childNodes=node.parentNode.childNodes.filter(child=>child!==node);
  const preferred=[...fonts].sort((a,b)=>Number(!/bricolage|regular/.test(a))-Number(!/bricolage|regular/.test(b))).slice(0,2);
  for(const font of preferred) append(head,`<link rel="preload" as="font" type="font/woff2" href="${font}" crossorigin>`);
  if (!nodes.some(node=>node.tagName==='link'&&attr(node,'rel')==='preconnect'&&attr(node,'href')==='https://members.joinecomsa.co.za')) append(head,'<link rel="preconnect" href="https://members.joinecomsa.co.za" crossorigin>');
  for(const node of scripts) node.parentNode.childNodes=node.parentNode.childNodes.filter(child=>child!==node);
  scripts.sort((a,b)=>Number(/track\.js|storefront-traffic/.test(attr(a,'src')))-Number(/track\.js|storefront-traffic/.test(attr(b,'src'))));
  for (const node of scripts) {node.parentNode=head;head.childNodes.push(node);}
  const after=Buffer.from(serialize(document));
  writeFileSync(path,after);
  report.pages.push({path:relative(publicRoot,path).replaceAll('\\','/'),before:before.length,after:after.length,gzipBefore:gzipSync(before).length,gzipAfter:gzipSync(after).length});
}
for (const directory of ['esa/chrome','esa/growth','esa/affordable']) {
  for (const name of readdirSync(resolve(publicRoot,directory))) {
    if (/\.(html|txt)$/.test(name) && !name.includes('license')) await optimise(resolve(publicRoot,directory,name));
  }
}
// The v2 document pages (revamp/build-v2-pages.mjs) and the copies
// build-fast-pages makes of them. They are rebuilt from source on every build,
// so their links always start as source paths.
for (const page of ['esa/mastermind.txt','esa/contact.txt','esa/terms.txt','esa/checkout-mastermind.txt','esa/booked.txt','mastermind/index.html','contact/index.html','terms/index.html','checkout/mastermind/index.html','webinar/index.html','growth-privacy/index.html']) {
  await optimise(resolve(publicRoot,page));
}
mkdirSync('outputs',{recursive:true});
// Go-live pages are served before chrome routes; they need their own emitted
// CSS/font assets, including on a clean checkout with no historical cache.
await optimise(resolve(publicRoot,'buy/index.html'));
for(const entry of readdirSync(resolve(publicRoot,'buy'),{withFileTypes:true})) {
  if(entry.isDirectory())await optimise(resolve(publicRoot,'buy',entry.name,'index.html'));
}
writeFileSync('outputs/performance-build.json',JSON.stringify(report,null,2));
console.log(`Optimised ${report.pages.length} pages with reusable fonts, versioned assets and responsive images.`);

// Also emit the virtual cached URLs as physical assets for static previews.
// Production still uses the existing immutable asset handler.
mkdirSync(resolve(publicRoot,'esa/cached'),{recursive:true});
for(const file of readdirSync(output)) copyFileSync(resolve(output,file),resolve(publicRoot,'esa/cached',file));
