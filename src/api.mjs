import {starter} from "./catalog.mjs";
import {apply,Invalid,today} from "./domain.mjs";

export const readSql="SELECT revision, document FROM workspaces WHERE owner = ?";
export const newSql="INSERT INTO workspaces(owner,revision,document) VALUES(?,1,?) ON CONFLICT(owner) DO NOTHING";
export const editSql="UPDATE workspaces SET document = ?, revision = revision + 1 WHERE owner = ? AND revision = ?";
export function updateArgs(user,revision,document) {
  const json=JSON.stringify(document);
  return revision===0?[newSql,[user,json]]:[editSql,[json,user,revision]];
}
const json=(body,status=200)=>Response.json(body,{status,headers:{
  "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"
}});
export async function workspace(request,owner,storage) {
  if (!owner) return json({error:"auth"},401);
  try {
    let payload;
    if (request.method==="POST") {
      const origin=request.headers.get("origin");
      if (request.headers.get("x-tradesphere")!=="1" ||
          request.headers.get("content-type")?.split(";")[0]!=="application/json" ||
          (origin && new URL(request.url).origin!==origin)) return json({error:"origin"},403);
      if (Number(request.headers.get("content-length"))>12000) return json({error:"limit"},413);
      const raw=await request.text();
      if(raw.length>12000) return json({error:"limit"},413);
      try { payload=JSON.parse(raw); } catch {return json({error:"invalid"},400);}
      if (!Number.isSafeInteger(payload?.revision)) return json({error:"invalid"},400);
    } else if (request.method!=="GET") return json({error:"method"},405);
    const row=await storage.get(owner);
    let revision=row?.revision || 0;
    let data=row?JSON.parse(row.document):starter();
    if (payload) {
      if (revision!==payload.revision) return json({error:"stale"},409);
      data=apply(data,payload.action);
      if (!await storage.commit(...updateArgs(owner,revision,data))) return json({error:"stale"},409);
      revision++;
    }
    return json({data,revision,date:today()});
  } catch(e) {
    if (e instanceof Invalid) return json({error:e.message},422);
    return json({error:"storage"},500);
  }
}
