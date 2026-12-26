import {calc} from "./domain.mjs";

const escape=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
// Whitelist customer-facing fields. Never serialize a workspace into the catalog.
export function storefront(products,store,date,en,color){
  const t=(ru,eng)=>en?eng:ru;
  const rows=products.map(p=>{
    const {price}=calc(p,store,date);
    return `<article data-price="${price}"><div><strong>${escape(p.name)}</strong><small>${escape(p.sku)} · ${p.stock?t("В наличии","Available"):t("Нет на складе","Out of stock")}</small></div>
      <b>${price.toLocaleString("ru-RU")} ₽</b><label>${t("Шт.","Qty")} <input aria-label="${escape(p.name)}" type="number" step="1" min="0" max="10000" value="0" ${p.stock?"":"disabled"}></label></article>`;
  }).join("");
  const theme=/^#[0-9a-f]{6}$/i.test(color)?color:"#6048e5";
  return `<!doctype html><html lang="${en?"en":"ru"}"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline';style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
  <title>${escape(store.name)}</title><style>
  body{margin:auto;max-width:780px;padding:24px 18px;font:16px system-ui;color:#17233a;overflow-wrap:anywhere}
  h1,b{color:${theme}}small{display:block;color:#546176;margin-top:6px}article{display:flex;align-items:center;gap:18px;flex-wrap:wrap;border-bottom:1px solid #e6e9f2;padding:20px 0}
  article div{flex:1;min-width:140px}input{width:64px}textarea,input,button{box-sizing:border-box;font:inherit;border:1px solid #cdd7e3;padding:10px;border-radius:8px}
  button{background:${theme};color:white;padding:12px 20px;cursor:pointer}textarea{width:100%;margin-bottom:10px}
  </style><h1>${escape(store.name)}</h1><p>${t("Прайс на","Price list as of")} ${date}. ${t("Уточните цену и наличие перед заказом.","Confirm availability and price before ordering.")}</p>
  ${rows}<h2>${t("Заявка","Request")} · <span id="sum">0 ₽</span></h2>
  <p>${t("Выберите количество и отправьте текст продавцу. Товар не резервируется автоматически.","Select quantities and send the text to the seller. No stock is automatically reserved.")}</p>
  <textarea aria-label="${t("Заявка","Request")}" rows="5" readonly></textarea><button disabled>${t("Скопировать заявку","Copy request")}</button>
  <script>
  const text=document.querySelector('textarea'), button=document.querySelector('button'),sum=document.querySelector('#sum');
  function change(){let total=0;const items=[];
    for(const a of document.querySelectorAll('article')){const field=a.querySelector('input');if(field.disabled)continue;
      if(!field.validity.valid){sum.textContent='—';text.value='';button.disabled=true;field.reportValidity();return;}
      const q=Number(field.value);if(q>0){total+=q*Number(a.dataset.price);items.push(a.querySelector('strong').textContent+' ('+a.querySelector('small').textContent+') × '+q+' · '+a.dataset.price+' ₽');}}
    sum.textContent=total.toLocaleString('ru-RU')+' ₽';button.disabled=!items.length;
    text.value=items.length?[document.title,...items,sum.textContent].join('\\n'):'';
    button.textContent='${t("Скопировать заявку","Copy request")}';}
  document.addEventListener('input',change);
  button.onclick=async()=>{text.select();let ok=false;try{await navigator.clipboard.writeText(text.value);ok=true;}catch{try{ok=document.execCommand('copy');}catch{}}
    button.textContent=ok?'${t("Скопировано","Copied")}':'${t("Скопируйте выделенный текст","Copy the selected text")}';};
  </script></html>`;
}
export function downloadCatalog(products,store,date,en,saveFile,theme){
  const html=storefront(products,store,date,en,theme);
  saveFile("catalog-"+store.id+"-"+date+".html","text/html;charset=utf-8",html);
}
