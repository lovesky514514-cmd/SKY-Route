/* Browser-only service adapter. No data or credentials leave this origin. */
(function(root){
'use strict';
const DB='skyroute-web-backup-v1', STORE='snapshots', LIMIT=20;
let dbPromise;
function open(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('请关闭其他旧版本页面'));}).catch(e=>{dbPromise=null;throw e});return dbPromise;}
function valid(d){return d&&['tasks','classes','vacations','makeups','sessions'].every(k=>Array.isArray(d[k]))&&d.profile&&typeof d.profile==='object'&&!Array.isArray(d.profile)&&typeof d.termStart==='string';}
function transaction(db,write,fn){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,write?'readwrite':'readonly'),store=tx.objectStore(STORE);let result;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error('备份事务失败'));tx.onerror=()=>reject(tx.error);const req=store.get('state');req.onsuccess=()=>{try{const state=req.result||{latest:null,history:[]};result=fn(state);if(write)store.put(state,'state');}catch(e){reject(e);tx.abort();}};});}
const response=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
async function request(path,opts={}){try{
 const method=opts.method||'GET';
 if(path==='/api/backup'&&method==='GET')return response(200,await transaction(await open(),false,s=>s.latest?{at:s.latest.at,data:s.latest.data}:{at:null,data:null}));
 if(path==='/api/backup'&&method==='POST'){
  if(typeof opts.body!=='string'||opts.body.length>8000000)return response(413,{error:'备份超过大小限制'});
  let d;try{d=JSON.parse(opts.body)}catch{return response(400,{error:'备份格式不合法'})}if(!valid(d))return response(400,{error:'备份格式不合法'});
  return response(200,await transaction(await open(),true,s=>{const fingerprint=JSON.stringify(d);if(s.latest?.fingerprint===fingerprint)return {at:s.latest.at};if(s.latest){const {id,at,data}=s.latest;s.history.unshift({id,at,data});s.history=s.history.slice(0,LIMIT);}const at=new Date().toISOString();s.latest={id:crypto.randomUUID(),at,data:d,fingerprint};return {at};}));
 }
 if(path==='/api/backups'&&method==='GET')return response(200,await transaction(await open(),false,s=>({items:s.history.map(({id,at})=>({id,at}))})));
 if(path.startsWith('/api/backups/')&&method==='GET'){const id=decodeURIComponent(path.slice(13));const d=await transaction(await open(),false,s=>s.history.find(x=>x.id===id)?.data);return d?response(200,d):response(404,{error:'备份不存在'});}
 if(path==='/api/course-recognize')return response(501,{error:'网页版暂不支持图片、PDF 和旧 XLS 本地识别；请使用 XLSX、CSV、HTML 或手动补充，或在独立本地版识别后导出。文件没有上传。'});
 if(path.startsWith('/api/ai/')||path==='/api/plan'||path.startsWith('/api/model'))return response(501,{error:'网页版使用本地成长方向模型和规则建议；外部模型连接仅在本地服务版提供。'});
 return response(404,{error:'网页版不支持此服务'});
 }catch(e){return response(503,{error:'浏览器备份不可用，请导出文件并检查存储权限或剩余空间。'});}}
root.SkyWeb={request};
})(globalThis);
