// Standalone edition, invoked by CI with a clean memory-only database.
import {chromium} from "playwright-core";
import {once} from "node:events";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {localServer,openStorage} from "../local/server.mjs";

const port=4169;
const storage=openStorage(":memory:");
const server=localServer(port,storage);
server.listen(port,"127.0.0.1");
await once(server,"listening");
const browser=await chromium.launch(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:"chrome"});
const dir="test-results";
mkdirSync(dir,{recursive:true});
try {
  const page=await browser.newPage({viewport:{width:1360,height:1000},locale:"ru-RU"});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("response",r=>{if(r.status()>=400)errors.push(r.status()+" "+r.url());});
  const role=(role,name)=>page.getByRole(role,{name,exact:true});
  const click=name=>role("button",name).click();
  const nav=name=>role("link",name).click();
  const field=(name,str)=>page.getByLabel(name,{exact:true}).fill(str);
  const saved=async name=>{
    await click(name);
    await page.getByRole("dialog").waitFor({state:"hidden"});
    await page.getByRole("status").waitFor({state:"hidden"});
  };
  const visible=async text=>page.getByText(text,{exact:true}).first().waitFor();
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),"page overflow "+page.url());
  let frame=0;
  async function capture(caption,focus){
    await fits();
    if(focus) await focus.evaluate(el=>{el.style.outline="3px solid #feaa40";el.style.outlineOffset="3px";});
    const id=String(frame++).padStart(2,"0");
    await page.screenshot({path:dir+"/step"+id+".png"});
    writeFileSync(dir+"/step"+id+".txt",caption);
    if(focus)await focus.evaluate(el=>{el.style.outline="";el.style.outlineOffset="";});
  }
  await page.goto("http://127.0.0.1:"+port+"/");
  await visible("5 595 ₽");
  await page.screenshot({path:dir+"/overview.jpg",quality:90});
  await capture("Откройте обзор. Здесь видны цена, расходы и маржа.",role("button","Источники"));
  await click("Источники");
  await role("heading","Цены на рынке").waitFor();
  await capture("Сравните пять цен. Ссылки открывают исходные объявления.");
  await nav("Калькулятор");
  await field("Закупка, ₽","3000");
  await field("Количество, шт.","20");
  await capture("Измените закупку и количество. Калькулятор не меняет каталог.",page.getByLabel("Закупка, ₽",{exact:true}));
  await nav("Обзор");await click("Настроить расчёт");
  await field("Доступно на складе, шт.","2");
  await capture("Введите реальный остаток. Для проверки укажем две штуки.",page.getByLabel("Доступно на складе, шт."));
  await saved("Сохранить");
  await page.reload();await visible("5 595 ₽");
  await nav("Магазины");await click("Новый магазин");
  await field("Название магазина","Второй магазин");
  await field("Доп. скидка по акции, %","10");
  await click("Цвет 2");
  await capture("Добавьте магазин и настройте его собственную скидку.",role("button","Сохранить"));
  await saved("Сохранить");
  await visible("Второй магазин");
  const shop=page.getByRole("article").filter({hasText:"Второй магазин"});
  await capture("Один товар может продаваться по разным ценам.",shop.getByText("Витрина"));
  await shop.getByText("Витрина").click();
  await visible("2 в наличии");
  await click("Создать заказ");
  await capture("Проверьте цену и зарезервируйте товар на общем складе.",role("button","Зарезервировать"));
  await saved("Зарезервировать");
  await visible("1 в наличии");
  await click("Скачать HTML");
  const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("dialog").getByRole("button",{name:"Скачать HTML",exact:true}).click()]);
  const html=readFileSync(await file.path(),"utf8");
  assert.doesNotMatch(html,/2600|PowerTool|supplier|contribution/);
  assert.match(html,/data-price="5035"/);
  await page.locator('a[href="#orders"]').click();
  await page.locator(".badge.reserved").waitFor();await capture("Заказ появился в журнале. Его можно отменить или отметить отправку.",role("button","Отменить"));
  await click("Отменить");await saved("Подтвердить");
  await nav("Товары");await visible("2 шт.");
  await capture("После отмены обе единицы снова доступны.");
  await nav("Обзор");
  await page.setViewportSize({width:390,height:844});await fits();
  await page.screenshot({path:dir+"/mobile.jpg",fullPage:true,quality:90});
  await click("Меню");await nav("Поставщики");await click("Добавить поставщика");
  await field("Поставщик","Test supply");
  await field("Цена за единицу, ₽","2560");await saved("Сохранить");
  await click("Применить");
  await role("button","Выбран").waitFor();
  await page.reload();await visible("Test supply");await fits();
  await click("RU");await role("heading","Suppliers").waitFor();
  for(const name of ["Products","Market prices","Suppliers","Stores","Orders","Calculator","Overview"]){
    await click("Menu");await nav(name);await role("heading",name).waitFor();await fits();
  }
  assert.deepEqual(errors,[]);
  console.log("Desktop and 390px mobile passed including database, inventory, promotions, storefront export and language switch");
} finally {
  await browser.close();server.close();storage.close();
}
