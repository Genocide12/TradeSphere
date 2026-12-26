import test from "node:test";
import assert from "node:assert/strict";
import {storefront} from "../src/export.mjs";
import {starter} from "../src/catalog.mjs";
test("HTML contains retail-only fields and safely escapes product and store text",()=>{
  const {products,stores}=starter();
  products[0].name='</strong><script>doBad()</script>';
  products[0].offers=[{name:"Private Supplier"}];
  stores[0].name="</title><b>abc";
  products[0].stock=897;
  const html=storefront(products,stores[0],"2026-12-26",false,"#654567");
  assert.doesNotMatch(html,/Private Supplier|2600|897|PowerTool|<script>doBad|<\/title><b>abc|Geospektr/);
  assert.match(html,/data-price="5595"/);
  assert.match(html,/&lt;script&gt;/);
  assert.equal((html.match(/<script>/g)||[]).length,1);
  assert.match(html,/759915/);
});
