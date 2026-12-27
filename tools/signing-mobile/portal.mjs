import { createServer, request } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const ports = {admin:18099, fe:18097};
const host = '127.0.0.1';
const backendPort = 18096;
const fixed = {
  'Cache-Control':'no-store',
  'Referrer-Policy':'same-origin',
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
const files = new Map();
for (const file of ['index.html','assets/api.mjs','assets/app.mjs','assets/lms-model.mjs','assets/lms-view.mjs','assets/lms.mjs','assets/view.mjs','assets/style.css']) {
  const type = file.endsWith('.css') ? 'text/css' : file.endsWith('.mjs') ? 'text/javascript' : 'text/html';
  const data = readFileSync(new URL('../../lms-frontend/dist/'+file, import.meta.url));
  files.set('/'+file,{type:type+'; charset=utf-8',data});
}

function reject(res, status) {
  if (res.headersSent || res.destroyed) return res.destroy();
  res.writeHead(status, {...fixed,'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify({status,error_code:status===503?'BACKEND_UNAVAILABLE':'PORTAL_REJECTED',
    detail:status===503?'Backend staging chưa sẵn sàng.':'Yêu cầu nằm ngoài phạm vi cổng này.'}));
}

export function permits(role, path) {
  if (!/^\/api\/v[23]\//.test(path) || /[\\%;#]|\/\/|\/(?:\.{1,2})(?:\/|$)/.test(path)) return false;
  const admin = /^\/api\/(?:v2\/admin|v3\/(?:admin|lms\/admin))(?:\/|$)/i.test(path);
  return role==='admin' ? admin : role==='fe' && !admin;
}

function proxy(req,res,role) {
  const orig = role==='admin' ? 'AUTHSHIELD_SM_ADMIN_SESSION' : 'AUTHSHIELD_SM_USER_SESSION';
  const local = 'PORTAL_'+orig;
  const headers = {};
  for (const name of ['accept','content-type','content-length','x-csrf-token']) {
    if (req.headers[name]!==undefined) headers[name]=req.headers[name];
  }
  // Browser cookies can span localhost ports. Never pass another portal's or the embedded UI's session.
  const cookie=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(local+'='));
  if (cookie) headers.cookie=orig+cookie.slice(local.length);
  const up=request({hostname:host,port:backendPort,path:req.url,method:req.method,headers}, response=>{
    const next={...fixed};
    for(const key of ['content-type','content-disposition','retry-after']) {
      if(response.headers[key]) next[key]=response.headers[key];
    }
    const issued=(response.headers['set-cookie']||[]).filter(s=>s.startsWith(orig+'=')).map(s=>local+s.slice(orig.length));
    if(issued.length) next['Set-Cookie']=issued;
    res.writeHead(response.statusCode,next);
    response.on('error',()=>res.destroy());
    response.pipe(res);
  });
  up.setTimeout(req.url==='/api/v2/ai/chat'?68000:20000,()=>up.destroy(new Error('Timeout')));
  up.on('error',()=>reject(res,503));
  req.on('error',()=>up.destroy());
  res.once('close',()=>{if(!res.writableEnded)up.destroy()});
  req.pipe(up);
}

export function createPortal(role) {
  if(!['fe','admin'].includes(role)) throw Error('Expected admin or fe');
  const admin=role==='admin';
  const origin='http://'+host+':'+ports[role];
  const entry=admin?'/admin/login':'/login';
  return createServer((req,res)=>{
    if(req.headers.host!==origin.slice(7) || (req.headers.origin && req.headers.origin!==origin)) return reject(res,403);
    const path=req.url.split('?')[0];
    if(path.startsWith('/api/')) {
      if(!permits(role,path)) return reject(res,403);
      if(!['GET','HEAD','POST','PATCH','PUT','DELETE'].includes(req.method)) return reject(res,405);
      if(!['GET','HEAD'].includes(req.method) && req.headers.origin!==origin) return reject(res,403);
      return proxy(req,res,role);
    }
    if(!['GET','HEAD'].includes(req.method)) return reject(res,405);
    const redirect=to=>{
      const rec=new URLSearchParams(req.url.split('?')[1]||'').get('recording')==='1';
      res.writeHead(302,{...fixed,Location:to+(rec?'?recording=1':'')});
      res.end();
    };
    if(path==='/') return redirect(entry);
    if(path===(admin?'/login':'/admin/login')) return redirect('http://'+host+':'+ports[admin?'fe':'admin']+path);
    const main=path===entry || path===(admin?'/admin':'/workspace');
    const asset=files.get(main?'/index.html':path.startsWith('/assets/')?path:'');
    if(!asset) return reject(res,404);
    res.writeHead(200,{...fixed,'Content-Type':asset.type});
    res.end(req.method==='HEAD'?undefined:asset.data);
  });
}

export function startPortal(role) {
  const server=createPortal(role);
  return server.listen(ports[role],host,()=>console.log(role+' http://'+host+':'+ports[role]+'  BE http://'+host+':'+backendPort));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const server=startPortal(process.argv[2]);
  process.once('SIGINT',()=>server.close());
}
