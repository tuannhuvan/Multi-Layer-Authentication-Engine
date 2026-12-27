import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPortal,permits} from './portal.mjs';
import {once} from 'node:events';
import {get} from 'node:http';

test('The 69 documented API routes each belong to one portal',()=>{
  const spec=JSON.parse(readFileSync(new URL('../../api/signing-mobile-openapi.json',import.meta.url),'utf8'));
  const paths=Object.keys(spec.paths);
  assert.equal(paths.length,69);
  for(const path of paths) {
    const admin=path.split('/').includes('admin');
    assert.equal(permits('admin',path),admin,path);
    assert.equal(permits('fe',path),!admin,path);
  }
});
test('Refuse ambiguous paths and unknown roles',()=>{
  for(const role of ['admin','fe']) {
    for(const path of ['/','/assets/app.mjs','/api/v3//lms/catalog','/api/v3/lms/../admin','/api/v2/admin/%2F']) {
      assert.equal(permits(role,path),false);
    }
  }
  assert.throws(()=>createPortal('other'));
});
for(const [role,port,entry,other,blocked] of [
  ['admin',18099,'/admin/login','/workspace','/api/v2/auth/me'],
  ['fe',18097,'/login','/admin','/api/v3/admin/accounts']
]) {
  test(role+' has its own entry page, routes and origin',async t=>{
    const s=createPortal(role).listen(0,'127.0.0.1');
    t.after(()=>s.close());
    await once(s,'listening');
    const fetchPage=(path,headers={})=>new Promise((resolve,reject)=>{
      get({hostname:'127.0.0.1',port:s.address().port,path,headers:{host:'127.0.0.1:'+port,...headers}},r=>{
        r.resume();r.once('end',()=>resolve(r));
      }).once('error',reject);
    });
    assert.equal((await fetchPage('/')).headers.location,entry);
    assert.equal((await fetchPage('/?recording=1')).headers.location,entry+'?recording=1');
    assert.equal((await fetchPage(entry)).statusCode,200);
    assert.equal((await fetchPage('/assets/app.mjs')).statusCode,200);
    assert.equal((await fetchPage(other)).statusCode,404);
    assert.equal((await fetchPage(blocked)).statusCode,403);
    assert.equal((await fetchPage('/',{host:'unknown.invalid'})).statusCode,403);
    assert.equal((await fetchPage('/',{origin:'https://unknown.invalid'})).statusCode,403);
  });
}
