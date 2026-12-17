const fs=require('node:fs'),p=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const home=os.homedir(),dir=p.resolve(process.env.DSH_HOME||p.join(home,'.dsh'),'profiles','desktop');
const file=p.join(dir,'cordis.patch.yml'),dest=p.join(dir,'local-codex-portable'),script=p.join(dest,'codex.cjs');
const read=f=>fs.readFileSync(f,'utf8'), exists=fs.existsSync, q=JSON.stringify;
const fail=s=>{throw Error(s)};
function findCodex(){
 const win=process.platform==='win32';
 const candidates=process.env.CODEX_BIN?[process.env.CODEX_BIN]:[
 ...['/Applications',p.join(home,'Applications')].flatMap(root=>[root+'/ChatGPT.app/Contents/Resources/codex-cli/bin/codex',root+'/Codex.app/Contents/Resources/codex']),
 ...(process.env.PATH||'').split(p.delimiter).filter(Boolean).map(x=>p.resolve(x,win?'codex.exe':'codex'))];
 for(const f of candidates){
 if(!p.isAbsolute(f)||!exists(f))continue;
 const run=args=>cp.spawnSync(f,args,{encoding:'utf8',timeout:15000});
 if(run(['app-server','--help']).status!==0)continue;
 if(run(['login','status']).status!==0)fail('请先在目标电脑登录 Codex，再重试。');
 console.log('Codex',f);return f;
 }
 fail('找不到可运行的 Codex。请设置 CODEX_BIN 为 codex 或 codex.exe 的绝对路径。');
}
function configure(old,exe){
 const nl=old.includes('\r\n')?'\r\n':'\n';
 const lines=old.split(/\r?\n/);
 const base=['- id: mcp-manager','  name: "@deepseek-ai/dsh-mcp-manager"','  config:','    servers:'];
 const block=['      codex:','        transport: stdio','        command: '+q(process.execPath),'        args:','          - '+q(script),'          - '+q(exe),'        cwd: '+q(p.join(dest,'workspace')),'        toolCallTimeoutMs: 300000'];
 const clean=s=>s.trim().replace(/\s+#.*$/,'').trim();
 const visible=lines.filter(s=>clean(s)&&!s.trim().startsWith('#'));
 const stop=()=>fail('已有同名服务或配置格式特殊，未覆盖。请按 README 手动添加。');
 if(visible.length===1&&clean(visible[0])==='[]')return lines.map(s=>s===visible[0]?[...base,...block].join(nl):s).join(nl);
 if(visible.length&&!/^\s*- /.test(visible[0]))stop();
 const ids=lines.map((s,i)=>/^\- id:\s*['"]?mcp-manager['"]?$/.test(clean(s))?i:-1).filter(i=>i>=0);
 if(!ids.length){
 if(visible.some(s=>s.includes('mcp-manager')))stop();
 return old+nl+[...base,...block,''].join(nl);
 }
 if(ids.length!==1)stop();
 const start=ids[0];let end=start+1;
 while(end<lines.length&&!/^\S/.test(lines[end].replace(/^#.*/,'')))end++;
 const part=lines.slice(start,end);
 if(part.some(s=>/^\s*['"]?codex['"]?\s*:/.test(s)||/disabled:\s*true/.test(s)))stop();
 const index=part.findIndex(s=>/^    servers:\s*(#.*)?$/.test(s));
 if(index<0||!part.some(s=>/^  config:\s*$/.test(s)))stop();
 lines.splice(start+index+1,0,...block);
 return lines.join(nl);
}
function save(before,after){
 const tmp=file+'.local-codex-'+Date.now();
 fs.writeFileSync(tmp,after,{flag:'wx',mode:0o600});
 if(read(file)!==before)fail('配置正在变化，请退出 DSH 后重试。');
 fs.renameSync(tmp,file);
}
function test(){
 const {exe}=JSON.parse(read(p.join(dest,'state.json')));
 const child=cp.spawn(process.execPath,[script,exe],{cwd:p.join(dest,'workspace'),stdio:['pipe','pipe','inherit']});
 const timer=setTimeout(()=>{child.kill();process.exitCode=1},285000);
 const send=(id,method,params)=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n');
 let ok=false;
 child.on('exit',()=>{clearTimeout(timer);if(!ok)process.exitCode=1});
 require('node:readline').createInterface({input:child.stdout}).on('line',line=>{
 const m=JSON.parse(line);
 if(m.id===1&&m.result)send(2,'tools/call',{name:'ask',arguments:{prompt:'Do not use tools. Reply with only the product of 37 and 19.'}});
 else {const reply=m.result?.content?.[0]?.text;ok=!m.result?.isError&&reply?.trim()==='703';console.log(ok?'Codex 测试通过':'请检查回复',reply||line);child.stdin.end()}
 });
 send(1,'initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'test',version:'1'}});
}
function main(){
 if(!exists(file))fail('请先启动一次 DSH Desktop，再完全退出。未找到 '+file);
 const old=read(file),mode=process.argv[2]||'install';
 if(mode==='test')return test();
 if(mode==='uninstall'){
 if(old!==read(p.join(dest,'after.yml')))fail('安装后配置已变化。请手动移除 codex 服务，以保留其他改动。');
 save(old,read(p.join(dest,'before.yml')));
 fs.renameSync(dest,dest+'.backup-'+Date.now());console.log('已恢复安装前配置，旧目录已归档。');return;
 }
 if(mode!=='install')fail('install | test | uninstall');
 if(exists(dest))fail('安装目录已存在，请先检查 '+dest);
 const exe=findCodex(),next=configure(old,exe);
 fs.mkdirSync(dest,{mode:0o700});
 fs.mkdirSync(p.join(dest,'workspace'),{mode:0o700});
 fs.copyFileSync(p.join(__dirname,'codex.cjs'),script);
 for(const [name,value] of Object.entries({'before.yml':old,'after.yml':next,'state.json':q({exe})}))fs.writeFileSync(p.join(dest,name),value,{mode:0o600});
 save(old,next);console.log('已安装 mcp__codex__ask，请重新打开 DSH。备份目录',dest);
}
try{main()}catch(e){console.error(e.message);process.exitCode=1}
