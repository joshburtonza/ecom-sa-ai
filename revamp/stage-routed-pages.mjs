import {mkdirSync, renameSync, existsSync} from 'node:fs';
// Sites may serve exact static paths before invoking the Worker. Keep the
// generated HTML available as assets without shadowing domain-aware routes.
const root = new URL('../dist/client/', import.meta.url);
mkdirSync(new URL('esa/routed/', root), {recursive: true});
for (const name of ['buy','checkout','community','contact','terms','store-build','webinar','esa/identity']) {
  const source = new URL(name, root);
  if (existsSync(source)) {
    const target = new URL('esa/routed/' + name, root);
    mkdirSync(new URL('./', target), {recursive: true});
    renameSync(source, target);
  }
}
console.log('Staged marketing HTML behind domain-aware Worker routes.');
