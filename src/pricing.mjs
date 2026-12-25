// Public reference calculator; production policies remain private.
export function quote({cost, fixed=0, fee=0, margin=0.2, market, discount=0}) {
  for (const [k,v] of Object.entries({cost,fixed,fee,margin,market,discount})) {
    if (!Number.isFinite(v) || v<0) throw new RangeError(k);
  }
  if (fee+margin>=1 || discount>=1 || market<=0) throw new RangeError('Invalid rates or market');
  const floor=Math.ceil((cost+fixed)/(1-fee-margin));
  const price=Math.max(floor,Math.floor(market*(1-discount)));
  const contribution=price*(1-fee)-cost-fixed;
  return {floor,price,contribution,margin:contribution/price,competitive:price<market};
}
