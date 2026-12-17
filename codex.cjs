const {spawn}=require('node:child_process'), rl=require('node:readline'), fs=require('node:fs');
const exe=process.argv[2] || 'codex';
const active=new Map();
function ask({prompt,cwd=process.cwd()},id){
 if(typeof prompt!=='string'||!prompt.trim()||typeof cwd!=='string'||!require('node:path').isAbsolute(cwd)||!fs.statSync(cwd).isDirectory()) throw Error('Provide a prompt and an existing absolute directory');
 return new Promise((resolve,reject)=>{
 const p=spawn(exe,['app-server','--stdio'],{cwd,stdio:['pipe','pipe','ignore']});
 let answer='',done=false,threadId;
 function finish(error){
  if(done)return;
  done=true; clearTimeout(timer);active.delete(id);p.stdin.end();p.kill();
  error?reject(Error(error)):resolve(answer);
 }
 const timer=setTimeout(()=>finish('Codex timed out'),270000);
 active.set(id,()=>finish('Cancelled'));
 p.on('error',e=>finish(e.message));p.on('exit',c=>finish('Codex exited '+c));p.stdin.on('error',e=>finish(e.message));
 const send=x=>p.stdin.write(JSON.stringify(x)+'\n');
 const call=(id,method,params)=>send({id,method,params});
 call(1,'initialize',{clientInfo:{name:'dsh_local',version:'1.0.0'}});
 rl.createInterface({input:p.stdout}).on('line',line=>{
  if(done)return;
  try{
   const {id,method,params:q,result,error}=JSON.parse(line);
   if(error)return finish(error.message);
   if(method&&id!=null)return send({id,error:{code:-32601,message:'Interactive requests unavailable'}});
   if(id===1){
    send({method:'initialized',params:{}});
    call(2,'thread/start',{cwd,ephemeral:true,sandbox:'read-only',approvalPolicy:'never',developerInstructions:'Answer the delegated question directly. Do not modify files or use external integrations.'});
   }else if(id===2){
    threadId=result.thread.id;
    call(3,'turn/start',{threadId,input:[{type:'text',text:prompt}]});
   }else if(q?.threadId===threadId&&threadId){
    if(method==='item/completed'&&q.item.type==='agentMessage')answer=q.item.text;
    if(method==='error'&&!q.willRetry)finish(q.error.message);
    if(method==='turn/completed')finish(q.turn.status==='completed'&&answer?null:q.turn.error?.message||'No answer');
   }
  }catch(e){finish(e.message)}
 });
 });
}
const tool={name:'ask',description:'Delegate a read-only question or code review to local Codex via ChatGPT. Explicitly include all context and absolute project directory when needed. Each request starts a fresh session.',inputSchema:{type:'object',properties:{prompt:{type:'string'},cwd:{type:'string',description:'Absolute project directory'}},required:['prompt'],additionalProperties:false}};
const input=rl.createInterface({input:process.stdin});
input.on('close',()=>{for(const cancel of active.values())cancel()});
input.on('line',async line=>{
 let msg;try{msg=JSON.parse(line)}catch{return}
 const {id,method,params}=msg;
 if(method==='notifications/cancelled')active.get(params.requestId)?.();
 if(id==null)return;
 const respond=x=>console.log(JSON.stringify({jsonrpc:'2.0',id,...x}));
 let result;
 if(method==='initialize')result={protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'local-codex',version:'1.0.0'}};
 else if(method==='ping')result={};
 else if(method==='tools/list')result={tools:[tool]};
 else if(method==='tools/call'&&params.name==='ask'){
  try{result={content:[{type:'text',text:await ask(params.arguments,id)}]}}
  catch(e){result={isError:true,content:[{type:'text',text:e.message}]}}
 }else return respond({error:{code:-32601,message:'Unknown method'}});
 respond({result});
});
