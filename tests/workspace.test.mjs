import test from "node:test";
import assert from "node:assert/strict";
import {openStorage} from "../local/server.mjs";
import {starter} from "../src/catalog.mjs";
import {workspace} from "../src/api.mjs";
import {apply,calc,median,today} from "../src/domain.mjs";
import {quote} from "../src/pricing.mjs";

const seed=()=>{const s=starter();s.products[0].stock=1;return s;};
const order={type:"order",product:"mp114",store:"main",values:{qty:1,price:5595}};
function change(s,status) {return apply(s,{type:"status",id:s.orders[0].id,values:{status}});}
test("basis points do not cause off by one ruble",()=>{
  assert.equal(quote({cost:80,margin:.2,market:100,discount:.29}).floor,100);
  assert.equal(quote({cost:100,margin:.2,market:1000,discount:.71}).price,290);
  assert.equal(quote({cost:0,market:1,discount:.99}).price,1);
  assert.throws(()=>quote({cost:1,market:0}));
});
test("floor holds including commission rounded up to kopecks",()=>{
  for(const cost of [10.01,49,71.99,3500]) for(const fee of [.0315,.08,.23]) {
    const q=quote({cost,market:2,margin:.15,fee});
    assert.ok(q.margin>=.15);
    assert.ok(q.limited);
    assert.ok(!q.competitive);
  }
});
test("promo blocked below floor, expires at Moscow midnight",()=>{
  const s=seed(),p=s.products[0],store={...s.stores[0],ends:"2026-03-10",promo:50};
  assert.equal(calc(p,store,"2026-03-10").blocked,true);
  store.promo=10;
  assert.equal(calc(p,store,"2026-03-10").price,5035);
  assert.equal(calc(p,store,today(Date.parse("2026-03-10T21:00:00Z"))).price,5595);
});
test("no double reservation and cancellation only once",()=>{
  const s=apply(seed(),order);
  assert.equal(s.products[0].stock,0);
  assert.throws(()=>apply(s,order),/stock/);
  const c=change(s,"cancelled");
  assert.equal(c.products[0].stock,1);
  assert.throws(()=>change(c,"cancelled"),/transition/);
});
test("shipment, delivery and a single return preserve order price",()=>{
  let s=apply(seed(),order);
  s=apply(s,{type:"store",id:"main",values:{...s.stores[0],discount:45}});
  assert.equal(s.orders[0].price,5595);
  const delivered=change(change(s,"shipped"),"delivered");
  assert.throws(()=>apply(delivered,{type:"deleteProduct",id:"mp114"}),/reserved/);
  const r=change(delivered,"returned");
  assert.equal(r.products[0].stock,1);
  assert.throws(()=>change(r,"returned"));
});
test("rejects price tampering, zero quantities, negative and duplicate data",()=>{
  assert.throws(()=>apply(seed(),{...order,values:{qty:1,price:1}}),/repriced/);
  for (const qty of [0,-1,.1,"1",NaN]) assert.throws(()=>apply(seed(),{...order,values:{qty,price:5595}}));
  assert.throws(()=>apply(seed(),{type:"product",values:seed().products[0]}),/duplicate/);
  assert.throws(()=>apply(seed(),{type:"store",values:{...seed().stores[0],name:"Other",promo:-1}}),/rates/);
});
test("manual market links cannot execute code or accept future dates",()=>{
  const values=seed().products[0].sources[0];
  assert.throws(()=>apply(seed(),{type:"source",product:"mp114",values:{...values,url:"javascript:alert(1)"}}),/link/);
  assert.throws(()=>apply(seed(),{type:"source",product:"mp114",values:{...values,date:"2999-01-01"}}),/date/);
  assert.equal(median(seed().products[0].sources),5890);
  assert.equal(median([{price:10},{price:15}]),12.5);
});
test("supplier choice changes actual landed costs only for that product",()=>{
  let s=apply(seed(),{type:"offer",product:"mp114",values:{name:"Test",price:125,shipping:10,duty:5,moq:2,date:today()}});
  const p=s.products[0];
  s=apply(s,{type:"useOffer",product:p.id,id:p.offers[0].id});
  assert.equal(s.products[0].cost,125);
  assert.equal(s.products[0].sample,false);
  assert.equal(p.cost,2600);
});
function req(revision,action,headers={}) {
  if(revision===undefined)return new Request("https://example.test/api/workspace");
  return new Request("https://example.test/api/workspace",{method:"POST",
    headers:{"X-TradeSphere":"1","Content-Type":"application/json",...headers},
    body:JSON.stringify({revision,action})});
}
test("owner scoped records, request origin and missing identity",async t=>{
  const db=openStorage(":memory:");t.after(()=>db.close());
  assert.equal((await workspace(req(),null,db)).status,401);
  assert.equal((await workspace(req(0,order,{origin:"https://other.invalid"}),"one",db)).status,403);
  assert.equal((await workspace(req(0,order,{"X-TradeSphere":""}),"one",db)).status,403);
  const p=seed().products[0];
  assert.equal((await workspace(req(0,{type:"product",values:p,id:p.id}),"one",db)).status,200);
  assert.equal((await(await workspace(req(),"two",db)).json()).data.products[0].stock,0);
});
test("concurrent checkout from two stores gets one success and one conflict",async t=>{
  const db=openStorage(":memory:");t.after(()=>db.close());
  const call=(rev,action)=>workspace(req(rev,action),"owner",db);
  const state=seed(),p=state.products[0];
  await call(0,{type:"product",id:p.id,values:p});
  const s=await(await call(1,{type:"store",values:{...state.stores[0],name:"Store 2"}})).json();
  const results=await Promise.all([call(2,order),call(2,{...order,store:s.data.stores[1].id})]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  assert.equal((await call(3,order)).status,422);
  const final=await (await call()).json();
  assert.equal(final.revision,3); assert.equal(final.data.orders.length,1);assert.equal(final.data.products[0].stock,0);
});
