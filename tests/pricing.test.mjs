import {test} from 'node:test';
import assert from 'node:assert/strict';
import {quote} from '../src/pricing.mjs';
test('competitive quote',()=>{const q=quote({cost:1200,fixed:400,market:3490,discount:.1});assert.equal(q.floor,2000);assert.equal(q.price,3141);assert.equal(q.contribution,1541);assert.equal(q.competitive,true)});
test('margin floor',()=>{const q=quote({cost:1000,market:1100,fee:.1,margin:.2});assert.equal(q.price,1429);assert.ok(q.margin>=.2);assert.equal(q.competitive,false)});
test('invalid inputs',()=>{assert.throws(()=>quote({cost:-1,market:100}));assert.throws(()=>quote({cost:1,market:100,fee:.9,margin:.2}));});
