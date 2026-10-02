import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
test('deployment does not shadow domain-specific Worker routes with shared HTML',()=>{
 for(const path of ['index.html','done-for-you.html','community/index.html','store-build/index.html','checkout/community/index.html'])assert.equal(existsSync('dist/client/'+path),false,path);
 for(const path of ['esa/affordable/home.html','esa/affordable/done-for-you.html','esa/growth/home.html','esa/growth/store-build.html'])assert.equal(existsSync('dist/client/'+path),true,path);
});
