// Public reference arithmetic. Money has two decimal places. Rates are fractions
// with at most four decimal places (one basis point). Retail prices are whole RUB.
const ratio = 10000n;
function scaled(value, factor, key) {
  const x = value * factor;
  if (!Number.isFinite(value) || value < 0 || !Number.isSafeInteger(Math.round(x)) ||
      Math.abs(Math.round(x) - x) > 0.00001) throw new RangeError(key);
  return BigInt(Math.round(x));
}
function divideUp(x,y) { return (x + y - 1n) / y; }
export function quote({cost, fixed=0, fee=0, margin=0.2, market, discount=0, promo=0}) {
  const spend = scaled(cost,100,'cost') + scaled(fixed,100,'fixed');
  const base = scaled(market,100,'market');
  const rate = scaled(fee,10000,'fee'), target = scaled(margin,10000,'margin');
  const reduction = scaled(discount,10000,'discount'), sale = scaled(promo,10000,'promo');
  if (base < 100n || rate + target >= ratio || reduction >= ratio || sale >= ratio)
    throw new RangeError('rates');
  const available = ratio - rate - target;
  let min = divideUp(spend * ratio, 100n * available) || 1n;
  // Charge the fee rounded up to kopecks, including at the boundary.
  const feeFor = price => divideUp(price * rate * 100n,ratio);
  while ((min*100n - feeFor(min) - spend)*ratio < min*100n*target) min++;
  const requested = base * (ratio-reduction) / (100n*ratio);
  const regular = requested > min ? requested : min;
  const reduced = regular * (ratio-sale) / ratio;
  const blocked = sale > 0n && reduced < min;
  const final = blocked ? regular : reduced;
  if (final*100n > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('price');
  const commission = feeFor(final);
  const left = final*100n - commission - spend;
  return {floor:Number(min), price:Number(final), regular:Number(regular),
    commission:Number(commission)/100, contribution:Number(left)/100,
    margin:Number(left)/Number(final*100n), competitive:final*100n < base,
    limited:requested < min, blocked, promoted:!blocked && sale>0n};
}
