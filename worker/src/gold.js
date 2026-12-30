// Today's gold spot price per gram in EGP, from goldapi.io with the Worker's key (the website holds no secret). The app
// asks when a refresh is due and stores what it is told.

export async function goldPrices(key, fetchImpl = fetch) {
  if (!key) return { status: 503, body: { error: 'no key' } };
  const response = await fetchImpl('https://www.goldapi.io/api/XAU/EGP', { headers: { 'x-access-token': key, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8_000) });
  if (!response.ok) return { status: 502, body: { error: `goldapi answered ${response.status}` } };
  const data = await response.json();
  if (!data.price_gram_24k || !data.price_gram_21k) return { status: 502, body: { error: 'no prices' } };
  return { status: 200, body: { price24: Math.round(data.price_gram_24k), price21: Math.round(data.price_gram_21k) } };
}
