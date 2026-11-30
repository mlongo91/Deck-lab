// NOTE (D-28): these tests target build 19's per-route Archidekt diagnostics (commit b081735). The root
// index.html on main is build 18, so they fail against it by design. Check out b081735 to run them.
// Unit-test fetchArchidekt's route handling with a stubbed fetch.
const fs=require('fs'),assert=require('assert');const src=fs.readFileSync(require('path').join(__dirname,'..','..','index.html'),'utf8');
const grab=n=>src.match(new RegExp('(async )?function '+n+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'))[0];
eval([grab('archidektToText'),grab('fetchArchidekt')].join('\n'));
const fx=JSON.parse(fs.readFileSync(require('path').join(__dirname,'..','..','tests','fixtures','archidekt_6182278.min.json'),'utf8'));
const resp=(st,body)=>({status:st,ok:st>=200&&st<300,json:async()=>{if(body===undefined)throw new Error('x');return body;}});
(async()=>{
 global.fetch=async u=>{ if(u.startsWith('https://archidekt')) throw new TypeError('Load failed'); if(u.includes('corsproxy')) return resp(401); throw new TypeError('Load failed'); };
 await assert.rejects(fetchArchidekt('6182278'),e=>{console.log('msg:',e.message);return /direct: blocked · relay 1: HTTP 401 · relay 2: blocked/.test(e.message);});
 global.fetch=async u=>{ if(u.startsWith('https://archidekt')) throw new TypeError('x'); return resp(200,fx); };
 const t=await fetchArchidekt('6182278'); assert(t.includes('Lathril, Blade of the Elves *CMDR*')); console.log('relay success ok');
 global.fetch=async u=>resp(404);
 await assert.rejects(fetchArchidekt('1'),/couldn’t find/); console.log('404 ok');
 global.fetch=async u=>resp(200,{private:true,cards:[]});
 await assert.rejects(fetchArchidekt('1'),/private/); console.log('private ok');
 console.log('FETCH TESTS PASS');
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
