"use client";
import {useEffect,useState,createContext,useContext,useRef} from "react";
import { LayoutDashboard, Box, Store, ShoppingBag, Truck, ChartNoAxesCombined, CloudCheck, CircleHelp, Menu, X, Globe2, Plus, ChevronDown, Pencil, Trash2, ExternalLink, Download, Check, Tags, PackageOpen, SlidersHorizontal, Calculator, CircleAlert, Layers, Wallet, Target, Search, ShoppingBasket, FileDown, RefreshCw, CircleCheck, Info } from "lucide-react";
import {calc,median,promoActive,today} from "./domain.mjs";
import {downloadCatalog} from "./export.mjs";

const Context=createContext(null);
const useDesk=()=>useContext(Context);
const num=v=>Number(v).toLocaleString("ru-RU",{maximumFractionDigits:2});
const rub=v=>Number(v).toLocaleString("ru-RU",{minimumFractionDigits:Math.round(v*100)%100?2:0,maximumFractionDigits:2})+" ₽";
const pct=v=>num(v)+"%";
const fmtDate=d=>d.split("-").reverse().join(".");
const themes=["#6048e5","#047d76","#305ca6","#a3365b","#263344"];
const sections=[
  ["home",LayoutDashboard,"Обзор","Overview"],["products",Box,"Товары","Products"],
  ["market",ChartNoAxesCombined,"Цены на рынке","Market prices"],["vendors",Truck,"Поставщики","Suppliers"],
  ["shops",Store,"Магазины","Stores"],["orders",ShoppingBag,"Заказы","Orders"],
  ["calculator",Calculator,"Калькулятор","Calculator"]
];
const statuses={
  reserved:["Резерв","Reserved"],shipped:["В пути","Shipped"],delivered:["Доставлен","Delivered"],
  cancelled:["Отменён","Cancelled"],returned:["Возврат","Returned"]
};
const mistakes={
  invalid:["Проверьте поля и длину текста.","Check fields and text lengths."],
  number:["Введите целые суммы и количество в допустимом диапазоне.","Use whole rubles and quantities within limits."],
  rates:["Сумма комиссии и маржи не должна превышать 99%.","Fees plus margin must be 99% or less."],
  link:["Укажите полный адрес сайта с https:// или http://.","Enter an absolute https:// or http:// URL."],
  date:["Проверьте дату. Наблюдение не может быть из будущего.","Check the date. Observations cannot be in the future."],
  duplicate:["Такая запись уже существует. Проверьте название или артикул.","This name or SKU is already in use."],
  reserved:["Проверьте остаток и связанные заказы. Запись используется.","Check stock and related orders. This record is in use."],
  sku:["Для другого артикула создайте отдельный товар.","Create a separate product for a new SKU."],
  last:["Должен остаться хотя бы один магазин.","Keep at least one store."],
  limit:["Достигнут лимит объёма данных или суммы операции.","Workspace or operation limit reached."],
  stock:["Недостаточно товара на складе.","Not enough stock."],
  stale:["Данные изменились в другой вкладке. Обновите страницу перед повтором.","Data changed in another tab. Refresh and retry."],
  repriced:["Цена изменилась. Обновите страницу и проверьте сумму.","Price changed. Refresh and check the amount."],
  auth:["Для доступа войдите в свой аккаунт ChatGPT.","Sign in to your ChatGPT account."],
  storage:["Не удалось подтвердить сохранение. Обновите страницу и проверьте данные.","Could not confirm the save. Refresh and check your data."],
  network:["Сервер недоступен. Проверьте соединение и обновите страницу.","Cannot reach the server. Check your connection and refresh."]
};
function saveFile(filename,mime,body) {
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([body],{type:mime}));a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export default function Dashboard(){
  const [en,language]=useState(false),[page,setPage]=useState("home"),[drawer,toggle]=useState(false);
  const [doc,update]=useState(null), [item,pick]=useState(""), [sid,shop]=useState("");
  const [modal,open]=useState(null), [error,setError]=useState(""), [busy,pending]=useState(false);
  const [toast,notify]=useState(""), [clock,tick]=useState("");
  const t=(ru,eng)=>en?eng:ru;
  const data=doc?.data, p=data?.products.find(x=>x.id===item)||data?.products[0];
  const s=data?.stores.find(x=>x.id===sid)||data?.stores[0];
  const date=clock||doc?.date||today();
  const locking=useRef(false);
  async function request(action) {
    if(locking.current) return false;
    locking.current=true; pending(true);setError("");
    try{
      const response=await fetch("/api/workspace",action?{method:"POST",
        headers:{"Content-Type":"application/json","X-TradeSphere":"1"},
        body:JSON.stringify({revision:doc.revision,action})}:{cache:"no-store"});
      const result=await response.json();
      if(!response.ok || !result.data) {setError(result.error||"storage"); return false;}
      update(result);tick(result.date);
      if(action) {
        if(!action.id && action.type==="product")pick(result.data.products.at(-1).id);
        if(!action.id && action.type==="store")shop(result.data.stores.at(-1).id);
        open(null);notify(t("Сохранено","Saved"));
      }
      return true;
    } catch {setError("network");return false;}
    finally{locking.current=false;pending(false);}
  }
  useEffect(()=>{
    try { language(localStorage.getItem("trade-lang")==="en"); } catch {}
    request();
    const timer=setInterval(()=>tick(today()),15000);
    function follow(){
      const [route,id]=location.hash.slice(1).split("/");
      setPage([...sections.map(r=>r[0]),"catalog"].includes(route)?route:"home");
      if(route==="catalog" && id)shop(id);
      toggle(false);open(null);setError("");window.scrollTo(0,0);
    }
    follow();window.addEventListener("hashchange",follow);
    return ()=>{clearInterval(timer);window.removeEventListener("hashchange",follow);};
  },[]);
  useEffect(()=>{document.documentElement.lang=en?"en":"ru";},[en]);
  useEffect(()=>{if(toast){const timer=setTimeout(()=>notify(""),2400);return()=>clearTimeout(timer);}},[toast,doc]);
  const show=(type,row,extra)=>{if(busy)return;setError("");open({type,row,...extra});toggle(false);};
  const go=(id)=>{location.hash=id;toggle(false);open(null);};
  const err=error?<div className="warning" role="alert"><CircleAlert size={18}/><span>{t(...(mistakes[error]||mistakes.storage))}</span>{["network","stale","storage","repriced","auth"].includes(error)&&<button className="link" onClick={()=>location.reload()} type="button">{t("Обновить","Refresh")}</button>}</div>:null;
  const ctx={t,en,p,s,doc,data,pick,shop,date,show,modal,close:()=>{if(!busy){open(null);setError("");}},go,request,busy,err,saveFile};
  const current=sections.find(a=>a[0]===page);
  return <Context.Provider value={ctx}><div className="desk">
    {drawer&&<button className="scrim" onClick={()=>toggle(false)} aria-label={t("Закрыть меню","Close menu")}/>}
    <aside className={drawer?"sidebar expanded":"sidebar"}>
      <a className="brand" href="#home" onClick={()=>toggle(false)}><img alt="" src="/favicon.svg" width="36" height="36"/>TradeSphere</a>
      <nav>{sections.map(([key,Icon,ru,eng],i)=><div key={key}>
        {[0,4,6].includes(i)&&<div className="label">{i===0?t("Управление","Workspace"):i===4?t("Продажи","Sales"):t("Инструменты","Tools")}</div>}
        <a href={"#"+key} onClick={()=>toggle(false)} className={(page===key||page==="catalog"&&key==="shops")?"selected":""}><Icon/> {t(ru,eng)}{key==="orders"&&!!data?.orders.filter(o=>o.status==="reserved").length&&<b>{data.orders.filter(o=>o.status==="reserved").length}</b>}</a>
      </div>)}</nav>
      <div className="bottom">
        <button disabled={!data} onClick={()=>show("export")}><Download/>{t("Экспорт данных","Export data")}</button>
        <button onClick={()=>show("help")}><CircleHelp/>{t("Как пользоваться","User guide")}</button>
      </div>
    </aside>
    <div className="body">
      <header><button className="icon mobile" aria-label={t("Меню","Menu")} onClick={()=>toggle(true)}><Menu/></button>
      <a className="mobile brand" href="#home"><img src="/favicon.svg" alt="" width="29" height="29"/>TradeSphere</a>
      <div className="crumb"><span>{t("Кабинет","Workspace")}</span><span className="sep">/</span>{current?t(current[2],current[3]):t("Витрина","Storefront")}</div>
      <div className="push"/>{doc&&!error&&<div className="sync">{busy?<RefreshCw/>:<CloudCheck/>}<span>{busy?t("Синхронизация","Syncing"):t("Синхронизировано","Synced")}</span></div>}
      <button className="lang" title={t("Switch to English","Перейти на русский")} onClick={()=>{language(!en);try{localStorage.setItem("trade-lang",en?"ru":"en");}catch{}}}><Globe2/>{en?"EN":"RU"}</button>
      <button className="icon help" title={t("Помощь","Help")} onClick={()=>show("help")}><CircleHelp/></button>
      </header>
      <main>
        {!modal&&err}
        {!doc&&!error&&<div className="loading">{t("Открываем кабинет…","Loading workspace…")}</div>}
        {doc && <Screen key={page} page={page}/>}
      </main>
    </div>
    {modal&&<Modal key={modal.type}/>}
    {toast&&<div role="status" className="toast"><CircleCheck size={18}/>{toast}</div>}
  </div></Context.Provider>;
}

function Screen({page}){
  const {t,p,s,data,show,pick,shop}=useDesk();
  const [, ,ru,en]=sections.find(x=>x[0]===page)||[];
  const byProduct=["home","market","vendors","calculator"].includes(page);
  if(page==="catalog")return <Catalog/>;
  const add=({products:"product",market:"source",vendors:"offer",shops:"store",orders:"order"})[page];
  const plus=({products:t("Новый товар","Add product"),market:t("Добавить цену","Add price"),vendors:t("Добавить поставщика","Add supplier"),shops:t("Новый магазин","New store"),orders:t("Новый заказ","New order")})[page];
  return <>
    <div className="title"><h1>{t(ru,en)}</h1>
      {page==="home"&&p&&<button className="primary" onClick={()=>show("product",p)}><SlidersHorizontal/>{t("Настроить расчёт","Edit costs")}</button>}
      {add&&(p||!byProduct)&&<button className="primary" disabled={!p&&page==="orders"} onClick={()=>show(add)}><Plus/>{plus}</button>}
    </div>
    {p&&byProduct&&<div className="choices">
      <Selector options={data.products} value={p.id} change={pick} icon={Box} title={t("Товар","Product")}/>
      {["home","calculator"].includes(page)&&<Selector options={data.stores} value={s.id} change={shop} icon={Store} title={t("Магазин","Store")}/>}
      {p.sample&&<button className="sample" onClick={()=>show("product",p)}><Info/>{t("Расходы для примера","Example costs")}</button>}
    </div>}
    {!p&&byProduct?<Empty text={t("Добавьте товар для расчёта цены.","Add a product to get started.")}><button className="primary" onClick={()=>show("product")}><Plus/>{t("Новый товар","New product")}</button></Empty>:
      page==="home"?<Overview/>:page==="products"?<Products/>:page==="shops"?<Stores/>:page==="orders"?<Orders/>:page==="calculator"?<CalculatorPage key={p.id+s.id}/>:<Research vendors={page==="vendors"}/>}
  </>;
}
function Selector({options,value,change,icon:Icon,title}) {
  return <label className="picker"><Icon/><select aria-label={title} value={value} onChange={e=>change(e.target.value)}>
    {options.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select><ChevronDown/></label>;
}
function Empty({text,children}){return <div className="empty"><PackageOpen/><p>{text}</p>{children}</div>;}
function WireSphere(){
  return <svg viewBox="0 0 220 220" className="wire" aria-hidden="true">
    <g transform="rotate(-32 110 110)" stroke="white" fill="none" strokeWidth=".85">
    {Array.from({length:24},(_,i)=><ellipse key={i} cx="110" cy="110" rx={Math.max(1,100*Math.sin(i*Math.PI/48))} ry="100" opacity=".32"/>)}
    {Array.from({length:25},(_,i)=>{const a=(i-12)*Math.PI/26;return <ellipse key={i} cx="110" cy={110+96*Math.sin(a)} rx={100*Math.cos(a)} ry={28*Math.cos(a)} opacity=".22"/>;})}
    <circle cx="110" cy="110" r="100" opacity=".5"/></g>
  </svg>;
}
function Summary({product,store}){
  const {t,date}=useDesk(),p=product,s=store;
  const q=calc(p,s,date),gap=(q.price/p.market-1)*100;
  return <><div className="metrics">
    <article className="price"><WireSphere/><div className="metric-label"><Tags/>{t("Цена продажи","Sale price")}</div>
      <strong>{rub(q.price)}</strong>
      <div className="small"><b>{gap>0?"+":""}{pct(gap)}</b>{t("к ориентиру","vs reference")} {rub(p.market)}</div>
    </article>
    <article><div className="metric-label"><i className="mint"><Wallet/></i>{t("С единицы","Unit contribution")}</div>
      <strong>{rub(q.contribution)}</strong><div className="small">{t("После учтённых расходов","After entered costs")}</div>
    </article>
    <article><div className="metric-label"><i><Target/></i>{t("Маржа","Margin")}</div>
      <strong>{pct(q.margin*100)}</strong><div className="small">{t("Минимум","Minimum")} {pct(p.margin)}</div>
    </article>
  </div>
  {(q.limited||q.blocked||!q.competitive||q.promoted)&&<div className={q.promoted?"notice":"warning"}><Info/><span>
    {q.blocked?t("Акция заблокирована. Скидка опустила бы цену ниже минимума. ","Promotion blocked by the margin floor. "):q.promoted?t("Действует скидка ","Active promotion ")+pct(s.promo)+". ":""}
    {q.limited?t("Сработал ценовой минимум. ","Margin floor applied. "):""}
    {!q.competitive?t("Предложение не дешевле ориентира.","Price at or above reference."):""}</span></div>}
  </>;
}
function Overview(){
  const {t,p,s,go,data,date,show}=useDesk();
  const q=calc(p,s,date);
  const rows=[{name:s.name,price:q.price,ours:true},...[...p.sources].sort((a,b)=>a.price-b.price).slice(0,5)];
  const max=Math.max(...rows.map(a=>a.price));
  const split=[
    [t("Закупка","Purchase"),p.cost,"#664bf2"],
    [t("Доставка и пошлины","Freight & duties"),p.shipping+p.duty,"#aba0fd"],
    [t("Прочее и комиссия","Other & fees"),p.other+q.commission,"#f8b461"],
    [t("Остаток","Contribution"),q.contribution,"#27b79d"]
  ];
  let cursor=0;
  const pieces=split.map(([label,amount,color])=>{const start=cursor;cursor+=amount/q.price*360;
    return color+" "+start+"deg "+cursor+"deg";});
  return <>
    <Summary product={p} store={s}/>
    <div className="graphs">
      <article className="panel compare"><div className="spread"><h2>{t("Сравнение цен","Price comparison")}</h2><button className="link" onClick={()=>go("market")}>{t("Источники","Sources")}</button></div>
        {p.sources.length?<><div className="small">{t("Медиана","Median")} <b>{rub(median(p.sources))}</b> · {q.price>rows[1].price?t("выше минимума на ","above lowest by "):q.price===rows[1].price?t("на уровне минимума","at the lowest price"):t("ниже минимума на ","below lowest by ")}{q.price!==rows[1].price&&<b>{rub(Math.abs(q.price-rows[1].price))}</b>}</div>
          <div className="bars">{rows.map((r,i)=><div className={i===0?"bar ours":"bar"} key={i}>
            <span title={r.name}>{i===0?t("Наша цена","Our price"):r.name}</span>
            <div className="track"><div style={{width:(100*r.price/max)+"%"}}/></div><b>{rub(r.price)}</b>
          </div>)}</div>
          <div className="note">{p.sources.length>5?t("Пять самых низких цен. ","Five lowest prices. "):""}{t("Без доставки · последняя проверка","Before shipping · last checked")} · {fmtDate(p.sources.map(r=>r.date).sort().at(-1))}</div>
          </>:<Empty text={t("Нет цен для сравнения","No observations yet")}><button className="secondary" onClick={()=>show("source")}>{t("Добавить цену","Add price")}</button></Empty>}
      </article>
      <article className="panel donut"><h2>{t("Состав цены","Price breakdown")}</h2>
        <div className="ring" style={{background:"conic-gradient("+pieces.join(",")+")"}}>
          <div><small>{t("Расходы","Total costs")}</small><strong>{rub(q.price-q.contribution)}</strong></div>
        </div>
        <div className="legend">{split.map(([label,value,color])=><div key={label}><i style={{background:color}}/><span>{label}</span><b>{rub(value)}</b></div>)}</div>
      </article>
    </div>
    <article className="panel"><div className="spread"><h2>{t("Цены в магазинах","Store prices")}</h2>
      <button className="link" onClick={()=>show("store")}><Plus/>{t("Магазин","Add store")}</button></div>
      <div className="store-table">{data.stores.map(store=><StoreRow key={store.id} row={store}/>)}</div>
    </article>
  </>;
}
function StoreRow({row}) {
  const {t,go,p,date,show}=useDesk(),q=calc(p,row,date);
  return <div className="store-row">
    <button className="store-name" onClick={()=>go("catalog/"+row.id)}><i style={{color:themes[row.theme]}}><Store/></i>{row.name}</button>
    <div><small>{t("Минимум","Floor")}</small>{rub(q.floor)}</div>
    <div><small>{t("Цена","Price")}</small><b>{rub(q.price)}</b></div>
    <div><small>{t("Маржа","Margin")}</small><span className="badge">{pct(q.margin*100)}</span></div>
    <button className="icon" title={t("Изменить магазин","Edit store")} onClick={()=>show("store",row)}><Pencil/></button>
  </div>;
}

function Tools({kind,row}){
  const {t,show}=useDesk();
  return <div className="actions">
    <button className="icon" title={t("Изменить","Edit")} onClick={()=>show(kind,row)}><Pencil/></button>
    <button className="icon" title={t("Удалить","Delete")} onClick={()=>show("delete",row,{kind})}><Trash2/></button>
  </div>;
}
function Fact({label,children}){return <div className="fact"><small>{label}</small><b>{children}</b></div>;}
function Products(){
  const {t,data,pick,go}=useDesk();
  const [term,filter]=useState("");
  const list=data.products.filter(x=>(x.name+" "+x.sku).toLowerCase().includes(term.trim().toLowerCase()));
  return <article className="panel">
    <label className="searchbox"><Search/><input placeholder={t("Найти по названию или артикулу","Search by name or SKU")} value={term} onChange={e=>filter(e.target.value)}/></label>
    {!list.length&&<Empty text={t("Товаров не найдено","No products found")}/>}
    {list.map(r=><div className="record" key={r.id}>
      <div className="who"><i><Box/></i><div><button className="link dark" onClick={()=>{pick(r.id);go("home");}}>{r.name}</button><small>{r.sku}{r.sample?t(" · Пример расходов"," · Example costs"):""}</small></div></div>
      <Fact label={t("Закупка","Unit cost")}>{rub(r.cost)}</Fact><Fact label={t("Ориентир","Reference")}>{rub(r.market)}</Fact>
      <Fact label={t("Доступно","Available")}>{num(r.stock)} {t("шт.","pcs")}</Fact>
      <Tools kind="product" row={r}/>
    </div>)}
    <p className="note">{t("Доступный остаток общий для всех магазинов. Заказ сразу уменьшает его. Отмена или возврат восстанавливает количество.","Available inventory is shared. Orders reduce stock immediately. Cancellations and returns restore it.")}</p>
  </article>;
}
function Research({vendors}){
  const {t,p,request,busy}=useDesk();
  const total=r=>r.price+(vendors?r.shipping+r.duty:0);
  const list=[...(vendors?p.offers:p.sources)].sort((a,b)=>total(a)-total(b));
  const kind=vendors?"offer":"source";
  return <>
    <article className="panel">
      <div className="spread"><h2>{vendors?t("Сравнение поставщиков","Supplier comparison"):t("Цены объявлений","Asking prices")}</h2><span className="badge gray">{list.length}</span></div>
      <p className="muted">{vendors?t("Сравните предложения с доставкой и пошлиной за единицу. Цена выбранного поставщика применяется ко всем магазинам.","Compare landed costs per unit. Selecting an offer updates the product for every store."):t("Цены записаны вручную, без доставки. Наличие и продажи не подтверждены. Проверьте предложение по ссылке перед закупкой.","Manually recorded prices exclude shipping. Stock and sales are unverified. Check the listing before you buy.")}</p>
      {!list.length?<Empty text={vendors?t("Коммерческих предложений пока нет","No supplier quotes yet"):t("Нет записей","No records")}/>:
        <><div className="facts">
          <Fact label={vendors?t("Мин. за единицу","Lowest unit cost"):t("Минимум","Lowest")}>{rub(total(list[0]))}</Fact>
          <Fact label={vendors?t("Лучшая цена от","Best price from"):t("Медиана","Median")}>{vendors?list[0].name:rub(median(list))}</Fact>
          <Fact label={vendors?t("Текущая закупка без доставки","Current base cost"):t("Ориентир для расчёта","Pricing reference")}>{rub(vendors?p.cost:p.market)}</Fact>
        </div>
        {list.map(r=><div className="record research" key={r.id}>
          <div className="who"><i>{vendors?<Truck/>:<Globe2/>}</i>
            <div>{r.url?<a className="link dark" href={r.url} target="_blank" rel="noopener noreferrer">{r.name} <ExternalLink size={14}/></a>:<b>{r.name}</b>}
            <small>{fmtDate(r.date)}{r.note?" · "+r.note:""}</small></div>
          </div>
          {vendors&&<Fact label={t("Партия от","Min. order")}>{num(r.moq)} {t("шт.","pcs")}</Fact>}
          <Fact label={vendors?t("С доставкой","Landed"):t("Цена","Price")}>{rub(total(r))}</Fact>
          <button className="secondary compact" disabled={busy||(vendors?p.supplier===r.id:p.market===r.price)} onClick={()=>request({type:vendors?"useOffer":"usePrice",product:p.id,id:r.id})}>
          {(vendors?p.supplier===r.id:p.market===r.price)?<><Check/>{vendors?t("Выбран","Selected"):t("Как ориентир","At reference")}</>:t("Применить","Apply")}</button>
          <Tools kind={kind} row={r}/>
        </div>)}</>}
    </article>
    {vendors&&<div className="notice"><Info/>{t("При правке или удалении выбранного предложения последняя применённая стоимость остаётся в товаре. Примените обновлённое предложение повторно.","Editing or removing a quote keeps the applied cost. Apply a revised quote again to update the product.")}</div>}
  </>;
}
function Stores(){
  const {t,data,p,date,show,go}=useDesk();
  return <><p className="muted intro">{t("У каждого магазина свои цены и акции. Каталог и склад общие.","Each shop uses its own pricing rules and promotions. Catalog and stock are shared.")}</p>
    <div className="shop-grid">{data.stores.map(row=>{
      const active=promoActive(row,date);
      return <article key={row.id} className="panel shop">
        <div className="spread"><i style={{background:themes[row.theme],color:"white"}}><Store/></i><Tools row={row} kind="store"/></div>
        <h2>{row.name}</h2>
        <div className="facts"><Fact label={t("Ниже ориентира","Below reference")}>{pct(row.discount)}</Fact>
          <Fact label={row.promo&&!active?t("Акция истекла","Expired"):t("Акция","Promotion")}>{row.promo?pct(row.promo):t("Нет","None")}</Fact>
        </div>
        {active&&row.ends&&<small>{t("По ","Through ")}{fmtDate(row.ends)} · {t("МСК","Moscow")}</small>}
        {p&&<p>{p.name} · <b>{rub(calc(p,row,date).price)}</b></p>}
        <div className="actions"><button className="secondary" onClick={()=>go("catalog/"+row.id)}><ShoppingBasket/>{t("Витрина","Storefront")}</button>
        <button className="icon" title={t("Скачать витрину","Download storefront")} disabled={!p} onClick={()=>show("catalogExport",row)}><FileDown/></button></div>
      </article>;
    })}</div></>;
}
function Catalog(){
  const {t,p,s,data,date,show,go}=useDesk();
  return <div style={{"--shop":themes[s.theme]}}>
    <div className="title"><h1>{s.name}</h1><button className="secondary" onClick={()=>go("shops")}><Store/>{t("Все магазины","All stores")}</button></div>
    <div className="spread"><span className="muted">{t("Внутренняя витрина · ручной учёт заказов","Private storefront · manual order entry")}</span>
      <button className="link" disabled={!p} onClick={()=>show("catalogExport",s)}><FileDown/>{t("Скачать HTML","Download HTML")}</button>
    </div>
    <div className="shop-grid">{data.products.map(r=>{
      const q=calc(r,s,date);
      return <article className="panel shop product" key={r.id}>
        <div className="spread"><small>{r.sku}</small><span className={r.stock?"badge":"badge gray"}>{r.stock?num(r.stock)+t(" в наличии"," in stock"):t("Нет на складе","Out of stock")}</span></div>
        <h2>{r.name}</h2>
        <div className="offerPrice">{rub(q.price)} {q.promoted&&<span className="badge">−{pct(s.promo)}</span>}</div>
        <button className="primary" disabled={!r.stock} onClick={()=>show("order",r,{store:s})}><Plus/>{t("Создать заказ","Create order")}</button>
      </article>;
    })}</div>
    {!data.products.length&&<Empty text={t("Каталог пуст","Empty catalog")}/>}
  </div>;
}
function Orders(){
  const {t,data,en,show}=useDesk();
  const [status,choose]=useState("");
  const list=data.orders.filter(o=>!status||o.status===status);
  const sales=data.orders.filter(o=>o.status==="delivered");
  return <article className="panel">
    <div className="spread"><h2>{t("Заказы всех магазинов","All stores")}</h2>
    <Selector title={t("Статус","Status")} icon={Layers} change={choose} value={status} options={[{id:"",name:t("Все статусы","All statuses")},...Object.keys(statuses).map(k=>({id:k,name:t(...statuses[k])}))]}/></div>
    <div className="facts">
      <Fact label={t("В резерве","Reserved")}>{data.orders.filter(x=>x.status==="reserved").length}</Fact>
      <Fact label={t("В пути","Shipped")}>{data.orders.filter(x=>x.status==="shipped").length}</Fact>
      <Fact label={t("Сумма доставленных","Delivered value")}>{rub(sales.reduce((a,x)=>a+x.price*x.qty,0))}</Fact>
    </div>
    {!list.length&&<Empty text={t("Заказов пока нет","No orders here")}/>}
    {list.map(o=><div className="record order-row" key={o.id}>
      <div><b>№ {o.serial} · {o.name}</b><small>{o.shop} · {new Date(o.created).toLocaleDateString(en?"en-GB":"ru-RU",{timeZone:"Europe/Moscow"})}</small></div>
      <Fact label={num(o.qty)+" × "+rub(o.price)}>{rub(o.qty*o.price)}</Fact>
      <span className={"badge "+o.status}>{t(...statuses[o.status])}</span>
      <div className="actions">{({reserved:[["shipped",t("Отправить","Ship")],["cancelled",t("Отменить","Cancel")]],shipped:[["delivered",t("Доставлен","Delivered")],["returned",t("Возврат","Return")]],delivered:[["returned",t("Возврат","Return")]]}[o.status]||[]).map(([v,label])=><button key={v} className="secondary compact" onClick={()=>show("status",o,{status:v})}>{label}</button>)}</div>
    </div>)}
    <div className="note">{t("Смена статуса фиксирует действие в учёте. Доставку и платежи оформляют отдельно.","Status changes update your ledger. Handle shipping and payment separately.")}</div>
  </article>;
}
function CalculatorPage(){
  const {p,s,t,date}=useDesk();
  const [values,set]=useState({...p,discount:s.discount,promo:promoActive(s,date)?s.promo:0,qty:10});
  const [edited,change]=useState(false);
  const fields=productNumbers(t).filter(f=>f[0]!=="stock").concat(storeNumbers(t),[["qty",t("Количество, шт.","Quantity"),1,100000]]);
  const sample={...s,...values,ends:""};
  let valid=fields.every(([key,,min=0,max=1e8,step=1])=>values[key]!=="" && values[key]>=min && values[key]<=max && Math.abs(values[key]/step-Math.round(values[key]/step))<.000001)&&values.fee+values.margin<=99;
  let q;
  if(valid){try{q=calc(values,sample,date);valid=Number.isSafeInteger(q.price*values.qty*100);}catch{valid=false;}}
  return <>
    <div className="notice"><Info/>{t("Проверяйте сценарии без изменения каталога. Актуальные настройки редактируются в карточке товара и магазина.","Try scenarios without changing saved prices. Use product and store settings to update the catalog.")}</div>
    <article className="panel">
      <div className="grid-form">{fields.map(([name,label,min=0,max=1e8,step=1])=><label key={name}>{label}
        <input type="number" step={step} min={min} max={max} value={values[name]} onChange={e=>{change(true);set({...values,[name]:e.target.value===""?"":Number(e.target.value)});}}/></label>)}</div>
      <button className="link reset" disabled={!edited} onClick={()=>{change(false);set({...p,discount:s.discount,promo:promoActive(s,date)?s.promo:0,qty:10});}}><RefreshCw/>{t("Вернуть исходные значения","Reset inputs")}</button>
    </article>
    {valid?<><Summary product={values} store={sample}/><article className="panel">
      <h2>{t("Сценарий полной продажи партии","If all units sell")}</h2>
      <div className="facts"><Fact label={t("Минимальная цена за шт.","Unit price floor")}>{rub(q.floor)}</Fact><Fact label={t("Выручка","Revenue")}>{rub(q.price*values.qty)}</Fact><Fact label={t("После расходов","Contribution")}>{rub(q.contribution*values.qty)}</Fact></div>
      <small>{t("Остаток рассчитан только по указанным затратам. Объём продаж задан вручную.","Contribution covers entered expenses only. Sales volume is your assumption.")}</small>
    </article></>:<div className="warning">{t("Проверьте значения. Сумма комиссии и маржи до 99%.","Review the values. Fees and margin must total at most 99%.")}</div>}
  </>;
}


function productNumbers(t){
  return [
    ["market",t("Рыночный ориентир, ₽","Reference, ₽"),1],
    ["stock",t("Доступно на складе, шт.","Available stock"),0,1000000],
    ["cost",t("Закупка, ₽","Purchase cost, ₽"),1],
    ["shipping",t("Доставка, ₽","Freight, ₽")],
    ["duty",t("Пошлины, ₽","Duties, ₽")],
    ["other",t("Прочие расходы, ₽","Other costs, ₽")],
    ["fee",t("Комиссии с выручки, %","Revenue fees, %"),0,99,.01],
    ["margin",t("Минимальная маржа, %","Minimum margin, %"),0,99,.01]
  ];
}
function storeNumbers(t){return [
  ["discount",t("Снижение от ориентира, %","Below reference, %"),0,99,.01],
  ["promo",t("Доп. скидка по акции, %","Extra promotion, %"),0,99,.01]
];}
function Modal(){
  const {t,modal,close,busy,err,request,doc,p,s,data,date,en,saveFile}=useDesk();
  const {type,row,kind,status}=modal;
  const dialog=useRef(null);
  const [prod,setProd]=useState(type==="order"&&row?row.id:p?.id);
  const [shop,setShop]=useState(modal.store?.id||s?.id);
  const [qty,quantity]=useState(1);
  const [theme,color]=useState(row?.theme||0);
  const orderP=data?.products.find(x=>x.id===prod);
  const orderS=data?.stores.find(x=>x.id===shop);
  const price=type==="order"?calc(orderP,orderS,date).price:0;
  useEffect(()=>{
    const d=dialog.current;
    d.showModal();document.body.style.overflow="hidden";
    return()=>{d.close();document.body.style.overflow="";};
  },[]);
  const title=({
    product:row?t("Изменить товар","Edit product"):t("Новый товар","New product"),
    store:row?t("Настройки магазина","Store settings"):t("Новый магазин","New store"),
    source:row?t("Изменить цену","Edit price"):t("Добавить цену","Add price"),
    offer:row?t("Изменить предложение","Edit quote"):t("Добавить поставщика","Add supplier"),
    order:t("Новый заказ","New order"),delete:t("Удалить запись?","Delete this record?"),
    status:t("Изменить статус?","Change status?"),export:t("Экспорт данных","Export data"),
    catalogExport:t("Скачать витрину","Download storefront"),
    help:t("Как пользоваться","User guide")
  })[type];
  function field(key,label,max=80,optional=false,kind="text",initial="") {
    return <label>{label}<input type={kind} name={key} maxLength={max} required={!optional} defaultValue={row?.[key]??initial} max={key==="date"?date:undefined}/></label>;
  }
  function numbers(fields) {
    return fields.map(([key,label,min=0,max=1e8,step=1])=><label key={key}>{label}
      <input type="number" step={step} min={min} max={max} name={key} required defaultValue={row?.[key]??({margin:20,discount:5,moq:1}[key]??(min===0?0:""))}/></label>);
  }
  function submit(e){
    e.preventDefault();
    if(busy)return;
    const values=Object.fromEntries(new FormData(e.currentTarget));
    for (const key of ["market","cost","shipping","duty","other","stock","margin","fee","discount","promo","price","moq"]) {
      if(Object.hasOwn(values,key))values[key]=Number(values[key]);
    }
    const action={type,id:row?.id,values,product:p?.id};
    if(type==="store")values.theme=theme;
    if(type==="order")Object.assign(action,{product:prod,store:shop,values:{qty,price}});
    if(type==="status")values.status=status;
    if(type==="delete")action.type="delete"+kind[0].toUpperCase()+kind.slice(1);
    request(action);
  }
  const info=["help","export","catalogExport"].includes(type);
  return <dialog ref={dialog} onCancel={e=>{e.preventDefault();close();}} aria-labelledby="modal-heading">
    <div className="dialogHead"><h2 id="modal-heading">{title}</h2><button className="icon" onClick={close} title={t("Закрыть","Close")}><X/></button></div>
    <form onSubmit={submit}>
      <div className="inner">
        {type==="product"&&<>
          <small>{t("Указывайте расходы за одну единицу в целых рублях. Комиссии и маржа вместе до 99%.","Enter per-unit costs in whole rubles. Fees and margin must total at most 99%.")}</small>
          {row?.sample&&<small>{t("В карточке пример закупки. Укажите своё предложение поставщика.","Purchase costs are illustrative. Enter a supplier quote.")}</small>}
          <div className="grid-form">
            {field("name",t("Название","Name"))}{field("sku",t("Артикул","SKU"),32)}
            {numbers(productNumbers(t))}
          </div>
        </>}
        {type==="store"&&<>
          {field("name",t("Название магазина","Store name"),45)}
          <div className="grid-form">{numbers(storeNumbers(t))}</div>
          {field("ends",t("Акция по дату включительно, МСК · необязательно","Last promotion day, Moscow · optional"),10,true,"date")}
          <div className="swatches">{themes.map((c,i)=><button type="button" aria-label={t("Цвет ","Color ")+(i+1)} aria-pressed={i===theme} key={c} onClick={()=>color(i)} style={{background:c}}>{i===theme&&<Check/>}</button>)}</div>
          <small>{t("Скидки применяются последовательно. Слишком большая акция блокируется. Без даты акция действует до отключения.","Discounts apply sequentially. Promotions below the floor are blocked. No end date means no expiry.")}</small>
        </>}
        {["offer","source"].includes(type)&&<>
          <b>{p.name}</b>
          {field("name",type==="offer"?t("Поставщик","Supplier"):t("Магазин","Seller"))}
          <div className="grid-form">
            {numbers([["price",t("Цена за единицу, ₽","Price per unit, ₽"),1]])}
            {field("date",t("Дата проверки","Observation date"),10,false,"date",date)}
            {type==="offer"&&numbers([["shipping",t("Доставка за шт., ₽","Freight per unit, ₽")],["duty",t("Пошлина за шт., ₽","Duty per unit, ₽")],["moq",t("Партия от, шт.","Minimum lot"),1,1000000]])}
          </div>
          {field("url",t("Ссылка на источник · необязательно","Source URL · optional"),500,true,"url")}
          {field("note",t("Условия · необязательно","Terms · optional"),100,true)}
        </>}
        {type==="order"&&<>
          <Selector options={data.products} value={prod} change={setProd} icon={Box} title={t("Товар","Product")}/>
          <Selector options={data.stores} value={shop} change={setShop} icon={Store} title={t("Магазин","Store")}/>
          <div className="grid-form">
            <label>{t("Количество","Quantity")}<input type="number" min="1" step="1" max={Math.min(100000,orderP.stock)} value={qty||""} onChange={e=>quantity(Number(e.target.value))} required/></label>
            <Fact label={t("Доступно","Available")}>{num(orderP.stock)}</Fact>
          </div>
          <div className="spread"><b>{num(qty)} × {rub(price)}</b><h2>{rub(price*qty)}</h2></div>
          <small>{orderP.stock?t("Будет создан резерв на общем складе. Оплата и отправка не производятся.","Reserves shared inventory. No payment or shipment is made."):t("Пополните остаток в разделе «Товары».","Update available stock under Products first.")}</small>
        </>}
        {type==="status"&&<><b>№ {row.serial} · {row.name}</b>
          <p>{t("Новый статус","New status")} — {t(...statuses[status])}</p>
          {["returned","cancelled"].includes(status)&&<small>{t("Вернётся на склад","Restored to inventory")} · {row.qty} {t("шт.","pcs")}</small>}
        </>}
        {type==="delete"&&<p>{row.name} · {t("Это действие нельзя отменить.","This action cannot be undone.")}</p>}
        {type==="export"&&<>
          <p>{t("Файл включает ваши закупочные цены, поставщиков и заказы. Храните его в закрытом месте.","The file contains costs, supplier details and orders. Keep it private.")}</p>
          <button type="button" className="primary" onClick={()=>{saveFile("tradesphere-"+date+".json","application/json",JSON.stringify(doc,null,2));close();}}><Download/>{t("Скачать JSON","Download JSON")}</button>
        </>}
        {type==="catalogExport"&&<>
          <b>{row.name}</b>
          <p>{t("В файле будут названия, артикулы, розничные цены и наличие на момент выгрузки. Витрина работает офлайн. Покупатель может собрать и скопировать заявку.","The file includes names, SKUs, retail prices and availability at export. Customers can assemble and copy an order offline.")}</p>
          <small>{t("Проверьте цены перед отправкой. Файл не обновляет остатки, не принимает оплату и не передаёт заказы на сервер.","Review prices before sending. The file does not sync inventory, collect payment or send orders.")}</small>
          <button type="button" className="primary" onClick={()=>{downloadCatalog(data.products,row,date,en,saveFile,themes[row.theme]);close();}}><Download/>{t("Скачать HTML","Download HTML")}</button>
        </>}
        {type==="help"&&<ol>
          <li>{t("В «Товарах» укажите свой артикул, затраты на единицу, комиссии и свободный остаток. У стартового товара расходы условные.","Enter your SKU, per-unit costs, fees and available stock under Products. Starting costs are examples.")}</li>
          <li>{t("В «Ценах на рынке» добавляйте предложения на одинаковую комплектацию. Нажмите «Применить», чтобы выбрать ценовой ориентир.","Track comparable listings under Market prices. Apply a price to use it as your reference.")}</li>
          <li>{t("Сравните поставщиков с учётом логистики и минимальной партии. Выберите предложение или задайте расходы вручную.","Compare supplier offers including freight and minimum lots. Apply one or set costs manually.")}</li>
          <li>{t("Задайте снижение цены и акцию для магазина. Цена округляется вниз до рубля, минимальная цена округляется вверх.","Set store pricing and promotions. Prices round down to whole rubles, the margin floor rounds up.")}</li>
          <li>{t("Проверьте маржу в калькуляторе. Остаток с единицы равен цене за вычетом всех введённых расходов и комиссии. Неучтённые налоги и постоянные затраты уменьшат результат.","Test the margin. Contribution is price less entered costs and fees. Omitted taxes and overheads reduce that amount.")}</li>
          <li>{t("Откройте витрину для резерва. Через «Заказы» проведите отгрузку, доставку или возврат. Отдельно оформите реальную оплату и доставку.","Reserve from a storefront. Record shipments, deliveries and returns in Orders. Handle actual logistics and payment separately.")}</li>
        </ol>}
        {err}
      </div>
      {!info&&<div className="dialogFoot"><button type="button" className="secondary" disabled={busy} onClick={close}>{t("Отмена","Cancel")}</button>
        <button type="submit" className={type==="delete"?"primary danger":"primary"} disabled={busy||type==="order"&&(!qty||qty>orderP.stock)}>
          {type==="delete"?t("Удалить","Delete"):type==="order"?t("Зарезервировать","Reserve"):type==="status"?t("Подтвердить","Confirm"):t("Сохранить","Save")}</button></div>}
    </form>
  </dialog>;
}
