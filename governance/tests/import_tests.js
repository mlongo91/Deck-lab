// Harness tests for the DLAB import path (parseDecklist, mtgoCommanderBlock,
// detectDeckSource, archidektToText). Run: node governance/tests/import_tests.js
const fs=require('fs'),assert=require('assert');
const path=require('path');const root=path.join(__dirname,'..','..');
const src=fs.readFileSync(path.join(root,'index.html'),'utf8');
const grab=n=>src.match(new RegExp('function '+n+'\\([^)]*\\)\\{[\\s\\S]*?\\n\\}'))[0];
const MOXFIELD_GUIDE="guide";
eval([grab('parseDecklist'),grab('mtgoCommanderBlock'),grab('detectDeckSource'),grab('archidektToText')].join('\n'));
let pass=0;const t=(n,f)=>{f();pass++;console.log('ok',n)};
const sum=e=>e.reduce((a,x)=>a+x.qty,0), cm=e=>e.filter(x=>x.commander).map(x=>x.name);
// Moxfield/MTGO download (E-04)
const w=parseDecklist(fs.readFileSync(path.join(root,'governance/fixtures/moxfield_wyleth_download.txt'),'utf8'));
t('wyleth 100 cards',()=>assert.equal(sum(w),100));
t('wyleth commander',()=>assert.deepEqual(cm(w),['Wyleth, Soul of Steel']));
t('wyleth sideboard excluded',()=>assert(!w.some(x=>x.name==='Abrade')));
t('split name normalized',()=>assert(w.some(x=>x.name==='Wear // Tear')&&w.some(x=>x.name==='Response // Resurgence')));
// partners in trailing block
const p=parseDecklist("1 Sol Ring\n\nSIDEBOARD:\n1 Abrade\n\n1 Tymna the Weaver\n1 Thrasios, Triton Hero\n");
t('trailing partners',()=>assert.deepEqual(cm(p),['Tymna the Weaver','Thrasios, Triton Hero']));
// sideboard with no trailing block: last sideboard cards must NOT become commanders
const ns=parseDecklist("1 Atraxa *CMDR*\n1 Sol Ring\n\nSIDEBOARD:\n1 Abrade\n1 Bonesplitter\n1 Condemn\n");
t('no false trailing commander',()=>{assert.deepEqual(cm(ns),['Atraxa']);assert.equal(sum(ns),2);});
const ns2=parseDecklist("1 Sol Ring\n\nSIDEBOARD:\n1 Abrade\n");   // sideboard block directly after header
t('sideboard right after header not commander',()=>assert.deepEqual(cm(ns2),[]));
const big=parseDecklist("1 Sol Ring\n\nSIDEBOARD:\n1 Abrade\n\n4 Plains\n");
t('qty>1 trailing not commander',()=>assert.deepEqual(cm(big),[]));
// regressions on existing formats
const r1=parseDecklist("1 Zimone, Infinite Analyst *CMDR*\n1 Sol Ring (CMM) 464\n1x Cultivate [Ramp]\n");
t('regression *CMDR* + set codes',()=>{assert.deepEqual(cm(r1),['Zimone, Infinite Analyst']);assert.deepEqual(r1.map(x=>x.name),['Zimone, Infinite Analyst','Sol Ring','Cultivate']);});
const r2=parseDecklist("// Commander\n1 Lathril, Blade of the Elves\n// Mainboard\n1 Llanowar Elves\n// Maybeboard\n1 Elvish Mystic\n");
t('regression // headers',()=>{assert.deepEqual(cm(r2),['Lathril, Blade of the Elves']);assert.equal(sum(r2),2);});
const r3=parseDecklist("1 Darkbore Pathway // Slitherbore Pathway\n");
t('regression DFC name intact',()=>assert.equal(r3[0].name,'Darkbore Pathway // Slitherbore Pathway'));
// Archidekt contract C-ARCH-01
const fx=JSON.parse(fs.readFileSync(path.join(root,'governance/fixtures/archidekt_6182278.min.json'),'utf8'));
const a=parseDecklist(archidektToText(fx));
t('archidekt fixture 100',()=>assert.equal(sum(a),100));
t('archidekt fixture commander',()=>assert.deepEqual(cm(a),['Lathril, Blade of the Elves']));
t('archidekt fixture 80 entries',()=>assert.equal(a.length,80));
const syn={private:false,categories:[{name:'Commander',includedInDeck:true,isPremier:true},{name:'Ramp',includedInDeck:true,isPremier:false},{name:'Maybeboard',includedInDeck:false,isPremier:false}],
 cards:[{quantity:1,categories:['Commander'],card:{oracleCard:{name:'Tymna the Weaver'}}},{quantity:1,categories:['Commander'],card:{oracleCard:{name:'Thrasios, Triton Hero'}}},
 {quantity:1,categories:['Ramp'],card:{oracleCard:{name:'Sol Ring'}}},{quantity:1,categories:['Maybeboard'],card:{oracleCard:{name:'Mana Crypt'}}},
 {quantity:1,categories:['Ramp'],deletedAt:'2026-01-01',card:{oracleCard:{name:'Mana Vault'}}},{quantity:1,categories:['Ramp','Maybeboard'],card:{oracleCard:{name:'Arcane Signet'}}}]};
const sa=parseDecklist(archidektToText(syn));
t('archidekt partners',()=>assert.deepEqual(cm(sa),['Tymna the Weaver','Thrasios, Triton Hero']));
t('archidekt maybeboard + deleted excluded, primary category rules',()=>assert.deepEqual(sa.map(x=>x.name),['Tymna the Weaver','Thrasios, Triton Hero','Sol Ring','Arcane Signet']));
t('archidekt private throws',()=>assert.throws(()=>archidektToText({private:true,cards:[]}),/private/));
t('archidekt junk throws',()=>assert.throws(()=>archidektToText({detail:'Not found'}),/isn/));
// source detection
t('detect archidekt',()=>assert.deepEqual(detectDeckSource('https://archidekt.com/decks/6182278/golgari_elf_tribal'),{kind:'archidekt',id:'6182278'}));
t('detect archidekt www',()=>assert.equal(detectDeckSource(' https://www.archidekt.com/decks/42 ').id,'42'));
t('detect moxfield',()=>assert.equal(detectDeckSource('https://moxfield.com/decks/7HGwyHiwzE27ue2Jadlwdg').kind,'moxfield'));
t('detect other url',()=>assert.equal(detectDeckSource('https://example.com/deck/1').kind,'unsupported'));
t('detect text',()=>assert.equal(detectDeckSource('1 Sol Ring\n1 Cultivate').kind,'text'));
t('detect text with url inside list',()=>assert.equal(detectDeckSource('1 Sol Ring\nhttps://archidekt.com/decks/1').kind,'text'));
const bl=parseDecklist("1 Sol Ring\n\nSIDEBOARD:\n\n1 Abrade\n1 Condemn\n");
t('blank after SIDEBOARD header is not a commander block',()=>assert.deepEqual(cm(bl),[]));
console.log('PASS',pass);
