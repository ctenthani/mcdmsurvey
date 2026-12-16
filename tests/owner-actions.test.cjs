const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('delete button is wired, validates on the server and cancelling does not request permanent deletion',async()=>{
 const elements=new Map(),events={},calls=[];
 const element=id=>{if(!elements.has(id))elements.set(id,{value:'',classList:{toggle(){}},addEventListener:(type,fn)=>events[id+':'+type]=fn,querySelectorAll:()=>[]});return elements.get(id);};
 const c=vm.createContext({document:{getElementById:element},window:{confirm:()=>false},localStorage:{removeItem(){}},setInterval(){},Date,Set,console,fetch:async(url,options)=>{if(options?.method==='DELETE')calls.push(JSON.parse(options.body));return{ok:true,json:async()=>options?.method==='DELETE'?{validated:1}:{submissions:[]}};}});
 vm.runInContext(fs.readFileSync('dist/owner/owner.js','utf8'),c);
 await new Promise(r=>setImmediate(r));
 assert.equal(typeof events['deleteSelected:click'],'function');
 vm.runInContext("selectedResponses.add('a');liveResponses=[{id:'a',data:{respondent_code:'MWPV-000001'}}]",c);
 await events['deleteSelected:click']();
 assert.equal(calls.length,1);assert.equal(calls[0].dryRun,true);assert.equal(element('selectionStatus').textContent,'Deletion cancelled. No responses removed.');
});
