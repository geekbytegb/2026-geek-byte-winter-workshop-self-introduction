const {test} = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const vm = require('node:vm');
const fs = require('node:fs');

function backend() {
  const rows = [];
  const secrets = {SCREEN_PASSWORD:'stage',WINTER_INPUT_PASSWORD:'member'};
  const script = fs.readFileSync('apps-script/Winter.js','utf8').replace('WINTER_NAMES = []','WINTER_NAMES = ["가","나"]');
  const fail = code => {throw new Error(code)};
  const context = vm.createContext({
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>secrets[k]})},
    CacheService:{getScriptCache:()=>({get(){},put(){},remove(){}})},
    Utilities:{getUuid:crypto.randomUUID},
    SESSION_TTL:3600000,
    signature_:v=>crypto.createHmac('sha256','dummy').update(v).digest('hex'),
    same_:(a,b)=>a===b, isId_:v=>v?.length===36, withLock_:fn=>fn(),
    requireRole_:(a,b)=>{if(a!==b)fail('AUTH')}, fail_:fail,
    field_:(v,n)=>{if(!v.trim()||v.length>n)fail('INVALID');return v.trim()},
    sheetText_:v=>/^[=+@'-]/.test(v)?"'"+v:v,
    SpreadsheetApp:{flush(){}},
    book_:()=>({getSheetByName:()=>({
      deleteRow:n=>rows.splice(n-2,1),
      getLastRow:()=>rows.length+1,
      getRange:n=>({getValues:()=>rows,setNumberFormat(){},setValues:values=>{rows[n-2]=values[0]}})
    })})
  });
  vm.runInContext(script,context);
  const login=(role,password)=>context.winter_({action:'login',role,password}).token;
  const token=login('input','member'), host=login('screen','stage');
  const input=q=>context.winter_({role:'input',token,...q});
  const list=()=>context.winter_({role:'screen',action:'list',token:host}).items;
  return {input,login,list,rows,secrets};
}

test('roles, roster, name selection and revocation',()=>{
  const {input,login,list,secrets}=backend();
  assert.throws(()=>login('screen','member'),/PASSWORD/);
  assert.throws(()=>input({action:'list'}),/AUTH/);
  assert.throws(()=>input({action:'list',role:'screen'}),/AUTH/);
  assert.throws(()=>input({action:'read',name:'guest'}),/INVALID/);
  const q={action:'save',name:'가',line:'test'};
  for(const line of ['  ','a'.repeat(61)])assert.throws(()=>input({...q,line}),/INVALID/);
  input(q);
  assert.equal(input({...q,action:'read'}).line,'test');
  const fresh = login('input','member');
  input({...q,token:fresh,line:'edited'});
  assert.equal(list()[0].line,'edited');
  assert.equal(input({action:'delete',name:q.name,token:fresh}).deleted,true);
  assert.equal(input({action:'delete',name:q.name,token:fresh}).deleted,false);
  secrets.WINTER_INPUT_PASSWORD='changed';
  assert.throws(()=>input({action:'names'}),/AUTH/);
  assert.equal(list().length,0);
});
test('first submission fixes sequence and time, even if rows are re-sorted',()=>{
  const {rows,input,list}=backend();
  const q={action:'save',name:'나',line:'first'};
  input(q);
  const first=rows[0][3];
  input({...q,name:'가',line:'second'});
  rows.reverse();
  input({...q,line:'edited'});
  assert.equal(rows[1][3],first);
  assert.equal(rows.length,2);
  assert.equal(JSON.stringify(list()),JSON.stringify([{order:1,name:'나',line:'edited'},{order:2,name:'가',line:'second'}]));
  input({...q,line:'=1+1'});
  assert.equal(rows[1][2],"'=1+1");
});

