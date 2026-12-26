// Observations are public asking prices, excluding shipping. No sold counts are inferred.
const observed = "2026-12-26";
export function starter() {
  const market = [
    ["ks","Кипснаб",5514,"https://krasnodar.kipsnab.ru/category/geodezicheskoe-oborudovanie/aksessuary-1/otrazhateli/miniprizmy/","Краснодар"],
    ["go","Геооптика",5890,"https://www.geooptic.ru/product/rgk-mp114","Москва"],
    ["pt","PowerTool",5890,"https://www.powertool.ru/products/mini_prizma_otrazhatel_geodezicheskaya_rgk_mp114.html","B2B"],
    ["gs","Геоспектр",5890,"https://www.geo-spektr.ru/product_210.html",""],
    ["gm","Геомаг",7890,"https://geomag-dv.ru/catalog/miniprizma-rgk-mp114-2222/","5–7 дн."]
  ].map(([id,name,price,url,note])=>({id,name,price,url,note,date:observed}));
  return {products:[{id:"mp114",name:"Мини-призма RGK MP114",sku:"759915",
      stock:0, cost:2600, shipping:390, duty:210, other:150, fee:6, margin:20,
      market:5890, sample:true, offers:[], sources:market, supplier:""}],
    stores:[{id:"main", name:"Геоприборы", discount:5, promo:0, ends:"", theme:0}],
    orders:[]};
}
