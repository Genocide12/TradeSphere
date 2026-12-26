// Standalone, single-user edition. Only bind to the local computer.
import {createServer} from "node:http";
import {readFileSync,mkdirSync} from "node:fs";
import {DatabaseSync} from "node:sqlite";
import {workspace, readSql} from "../src/api.mjs";

export function openStorage(path) {
  const db=new DatabaseSync(path);
  db.exec("CREATE TABLE IF NOT EXISTS workspaces(owner TEXT PRIMARY KEY NOT NULL,revision INTEGER NOT NULL,document TEXT NOT NULL)");
  return {
    get:id=>db.prepare(readSql).get(id),
    commit:(sql,params)=>db.prepare(sql).run(...params).changes===1,
    close:()=>db.close()
  };
}
export function localServer(port,db) {
  const host="127.0.0.1:"+port;
  const assets={"/":["index.html","text/html; charset=utf-8"],"/app.js":["app.js","text/javascript"],"/app.css":["app.css","text/css"],"/favicon.svg":["favicon.svg","image/svg+xml"]};
  return createServer(async(req,res)=>{
    const end=(code,msg="")=>{res.writeHead(code);res.end(msg);};
    try {
      if(req.headers.host!==host) return end(403);
      res.setHeader("X-Frame-Options","DENY");
      res.setHeader("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
      res.setHeader("Cache-Control","no-store");
      if(req.url==="/api/workspace") {
        if(!["GET","POST"].includes(req.method)) return end(405);
        let body="";
        req.setEncoding("utf8");
        for await(const part of req) {
          body+=part;
          if(body.length>12000) return end(413);
        }
        const request=new Request("http://"+host+req.url,{method:req.method,headers:req.headers,
          body:req.method==="POST"?body:undefined});
        const r=await workspace(request,"local",db);
        res.writeHead(r.status,Object.fromEntries(r.headers));res.end(await r.text());return;
      }
      if(req.method!=="GET" || !Object.hasOwn(assets,req.url)) return end(404);
      const [file,type]=assets[req.url];
      res.setHeader("Content-Type",type);
      end(200,readFileSync(new URL("../dist/"+file,import.meta.url)));
    } catch { end(500,"Local server error"); }
  });
}
if(process.argv[1] && (await import("node:url")).pathToFileURL(process.argv[1]).href===import.meta.url) {
  const port=Number(process.env.PORT||4173);
  mkdirSync("private",{recursive:true,mode:0o700});
  localServer(port,openStorage("private/tradesphere.sqlite")).listen(port,"127.0.0.1",()=>console.log("http://127.0.0.1:"+port));
}
