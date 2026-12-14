const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../dist');
http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/.netlify/functions/respondent-code'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({code:'MWPV-000000'}));return;}
 if(req.method!=='GET'){res.writeHead(405);res.end('Local preview does not accept survey submissions.');return;}
 const requested=pathname.endsWith('/')?pathname+'index.html':pathname;
 const target=path.resolve(root,'.'+requested);
 if(!target.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 fs.readFile(target,(error,bytes)=>{if(error){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':{'.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(target)]||'application/octet-stream','Cache-Control':'no-store'});res.end(bytes);});
}).listen(8770,'127.0.0.1',()=>console.log('Local test preview: http://127.0.0.1:8770 (mock respondent code; submissions disabled)'));
