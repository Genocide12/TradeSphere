import {quote} from "./pricing.mjs";

export function today(now = Date.now()) {
  // All promotion windows and observation dates use Moscow time.
  return new Date(now + 3*3600000).toISOString().slice(0,10);
}
export function promoActive(store,date=today()) {
  return store.promo > 0 && (!store.ends || store.ends >= date);
}
export function calc(p,s,date=today()) {
  return quote({cost:p.cost, fixed:p.shipping+p.duty+p.other,
    fee:p.fee/100, margin:p.margin/100, market:p.market,
    discount:s.discount/100, promo:promoActive(s,date)?s.promo/100:0});
}
export function median(points) {
  if (!points.length) return null;
  const a=points.map(p=>p.price).sort((a,b)=>a-b);
  return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2;
}
export class Invalid extends Error {}
function check(ok,code="invalid"){ if (!ok) throw new Invalid(code); }
function field(v,max=80,optional=false) {
  check(typeof v==="string" && v.trim().length<=max && (optional || v.trim()) && !/[\x00-\x1F]/.test(v));
  return v.trim();
}
function link(v) {
  if (!v) return "";
  const s=field(v,500);
  let u;
  try { u=new URL(s); } catch { throw new Invalid("link"); }
  check(["https:","http:"].includes(u.protocol) && !u.username && !u.password,"link");
  return u.href;
}
function date(v) {
  check(typeof v==="string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v))
    && new Date(v).toISOString().slice(0,10)===v,"date");
  return v;
}
function n(v,min=0,max=100000000) {
  check(Number.isSafeInteger(v) && v>=min && v<=max,"number");
  return v;
}
function percent(v) {
  check(Number.isFinite(v) && v>=0 && v<=99 && Math.abs(v*100-Math.round(v*100))<1e-6,"rates");
  return v;
}
function find(arr,id) {
  const record=arr.find(x=>x.id===id);
  check(record,"missing");
  return record;
}
function unique(arr,key,value,id) {
  check(!arr.some(x=>x.id!==id && x[key].toLowerCase()===value.toLowerCase()),"duplicate");
}
function uuid(id) { return id || crypto.randomUUID(); }
function collection(arr,id,fields,max) {
  if (id) Object.assign(find(arr,id),fields);
  else { check(arr.length<max,"limit"); arr.push({id:uuid(), ...fields}); }
}
export function apply(state,action,now=Date.now()) {
  check(action && typeof action==="object");
  const next=structuredClone(state);
  const {products,stores,orders}=next;
  const {type,id,product,store}=action;
  const v=action.values || {};
  const d=today(now);
  switch(type) {
    case "product": {
      const current=id?find(products,id):null;
      const sku=field(v.sku,32);
      unique(products,"sku",sku,id);
      const data={name:field(v.name),sku,stock:n(v.stock,0,1000000),cost:n(v.cost,1),
        shipping:n(v.shipping),duty:n(v.duty),other:n(v.other),fee:percent(v.fee),
        margin:percent(v.margin),market:n(v.market,1)};
      check(data.fee+data.margin<=99,"rates");
      check(!current || !orders.some(x=>x.product===id && ["reserved","shipped"].includes(x.status))
        || current.sku===sku,"reserved");
      if (current && sku!==current.sku) check(!current.sources.length && !current.offers.length,"sku");
      const sameCost=current && ["cost","shipping","duty"].every(k=>current[k]===data[k]);
      data.sample=!!current?.sample && sameCost;
      data.supplier=sameCost?current.supplier:"";
      if (!current) Object.assign(data,{sources:[],offers:[]});
      collection(products,id,data,250); break;
    }
    case "deleteProduct": {
      const p=find(products,id);
      check(!p.stock && !orders.some(o=>o.product===id && ["reserved","shipped","delivered"].includes(o.status)),"reserved");
      next.products=products.filter(p=>p.id!==id); break;
    }
    case "store": {
      const name=field(v.name,45);
      unique(stores,"name",name,id);
      const promo=percent(v.promo), ends=promo && v.ends?date(v.ends):"";
      collection(stores,id,{name,theme:n(v.theme,0,4),discount:percent(v.discount),promo,ends},50);
      break;
    }
    case "deleteStore": {
      find(stores,id);
      check(stores.length>1,"last");
      check(!orders.some(o=>o.store===id && ["reserved","shipped"].includes(o.status)),"reserved");
      next.stores=stores.filter(x=>x.id!==id); break;
    }
    case "offer": case "source": {
      const p=find(products,product);
      const row={name:field(v.name),price:n(v.price,1),url:link(v.url),
        date:date(v.date),note:field(v.note||"",100,true)};
      check(row.date<=d,"date");
      const supplier=type==="offer";
      if (supplier) Object.assign(row,{shipping:n(v.shipping),duty:n(v.duty),moq:n(v.moq,1,1000000)});
      const list=supplier?p.offers:p.sources;
      unique(list,"name",row.name,id);
      collection(list,id,row,100);
      if (supplier && p.supplier===id) p.supplier="";
      break;
    }
    case "deleteOffer": case "deleteSource": {
      const p=find(products,product);
      const key=type==="deleteOffer"?"offers":"sources";
      find(p[key],id); p[key]=p[key].filter(x=>x.id!==id);
      if (key==="offers" && p.supplier===id) p.supplier="";
      break;
    }
    case "useOffer": {
      const p=find(products,product), o=find(p.offers,id);
      Object.assign(p,{cost:o.price,shipping:o.shipping,duty:o.duty,supplier:id,sample:false});
      break;
    }
    case "usePrice": {
      const p=find(products,product);
      p.market=find(p.sources,id).price;
      break;
    }
    case "order": {
      const p=find(products,product), s=find(stores,store);
      const qty=n(v.qty,1,100000);
      check(qty<=p.stock,"stock");
      const q=calc(p,s,d);
      check(q.price===v.price,"repriced");
      check(orders.length<1500 && Number.isSafeInteger(q.price*qty*100),"limit");
      p.stock-=qty;
      orders.unshift({id:uuid(),serial:orders.length+1,product,store,qty,
        name:p.name,sku:p.sku,shop:s.name,price:q.price,contribution:q.contribution,
        status:"reserved",created:now,updated:now});
      break;
    }
    case "status": {
      const o=find(orders,id), status=v.status;
      check(({reserved:["shipped","cancelled"],shipped:["delivered","returned"],delivered:["returned"]})[o.status]?.includes(status),"transition");
      if (["cancelled","returned"].includes(status)) {
        const p=find(products,o.product);
        p.stock=n(p.stock+o.qty,0,1000000);
      }
      o.status=status; o.updated=now; break;
    }
    default: throw new Invalid("invalid");
  }
  check(new TextEncoder().encode(JSON.stringify(next)).length < 800000,"limit");
  return next;
}
