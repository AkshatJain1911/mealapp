import { ingredients } from '@mealapp/data';
import { describe, expect, it, vi } from 'vitest';
import { OtherAddressError, fillCart, getAddresses, priceList } from './instamart';
import { amountIn, pick, searchFor, type SearchProduct, type Want } from './match';
import { SwiggyError, callTool, parseReply } from './mcp';
import { authorizeUrl, challengeOf, exchangeCode, refreshTokens, registerClient } from './oauth';

const want = (id: string, amount: number, unit: Want['unit'] = 'g'): Want => ({ id, name: id, unit, amount });
let n = 0;
const product = (name: string, packs: [string, number, Partial<SearchProduct['variations'][number]>?][]): SearchProduct => ({
  displayName: name,
  variations: packs.map(([quantityDescription, offerPrice, more]) => ({ spinId: `spin${++n}`, skuId: `sku${n}`, quantityDescription, displayName: name, price: { mrp: offerPrice + 10, offerPrice }, isInStockAndAvailable: true, ...more })),
});

describe('how much is in a pack', () => {
  it.each([
    ['500 g', 'g', 'rice', 500], ['1 kg', 'g', 'rice', 1000], ['1.5 Kg', 'g', 'rice', 1500], ['500 g x 2', 'g', 'rice', 1000], ['2 x 500 ml', 'ml', 'oil', 1000], ['3 × 200 g', 'g', 'paneer', 600],
    ['1 L', 'ml', 'oil', 1000], ['910 g', 'ml', 'ghee', 910], ['1 Piece (400 g - 600 g)', 'g', 'cauliflower', 400], ['500-600 g', 'g', 'cabbage', 500], ['1 kg (5-6 pcs)', 'g', 'onion', 1000],
    ['1,000 g', 'g', 'rice', 1000], ['1 bunch', 'g', 'spinach', 200], ['1 piece', 'g', 'cauliflower', 500], ['1 Pack (6 Pieces)', 'piece', 'eggs', 6], ['Pack of 12', 'piece', 'eggs', 12], ['6 pcs', 'piece', 'pav', 6],
    ['400 g', 'piece', 'bread', 16], ['200 g', 'piece', 'papad', 16], ['4 Pieces (200 g)', 'piece', 'lemon', 4],
  ] as const)('%s is %s of %s: %i', (text, unit, id, amount) => expect(amountIn(text, { id, unit })).toBe(amount));
  it('says nothing when the listing doesn’t', () => {
    expect(amountIn('1 pack', { id: 'rice', unit: 'g' })).toBeNull();
    expect(amountIn('1 piece', { id: 'rice', unit: 'g' })).toBeNull();
  });
});

describe('the right product', () => {
  const names = (id: string, unit: Want['unit'], ...products: string[]) => products.filter((p) => pick(want(id, unit === 'piece' ? 6 : 500, unit), [product(p, [[unit === 'piece' ? '6 pcs' : '500 g', 50]])]));

  it.each([
    ['onion', 'g', ['Fresh Onion (Pyaz)', 'Onion - Organically Grown'], ['Onion Powder', 'Lays Cream & Onion Chips', 'Spring Onion', 'Peeled Onion', 'Everest Onion Masala']],
    ['tomato', 'g', ['Tomato Hybrid', 'Desi Tomato (Tamatar)'], ['Kissan Tomato Ketchup', 'Cherry Tomato', 'Dabur Tomato Puree']],
    ['potato', 'g', ['Potato (Aloo)'], ['Sweet Potato', 'Baby Potato', 'Potato Chips']],
    ['toor-dal', 'g', ['Tata Sampann Unpolished Toor Dal', 'Arhar Dal'], ['Toor Dal Papad', 'Chana Dal']],
    ['moong-dal', 'g', ['Moong Dal Yellow', '24 Mantra Moong Mogar'], ['Moong Dal Namkeen', 'Whole Moong Dal (Sabut)', 'Haldiram Moong Dal Fried Snack']],
    ['moong-whole', 'g', ['Green Moong Whole', 'Moong Sabut'], ['Yellow Moong Dal', 'Moong Sprouts']],
    ['paneer', 'g', ['Amul Fresh Paneer', 'Milky Mist Paneer'], ['Paneer Tikka', 'Paneer Butter Masala', 'Tofu Paneer', 'Frozen Malai Paneer Paratha']],
    ['curd', 'g', ['Mother Dairy Classic Curd', 'Amul Masti Dahi'], ['Epigamia Greek Yogurt', 'Mishti Dahi', 'Curd Rice']],
    ['milk', 'ml', ['Amul Taaza Toned Milk', 'Nandini Toned Fresh Milk'], ['Amul Kool Flavoured Milk', 'Almond Milk', 'Milk Powder', 'Britannia Milk Bikis Biscuit', 'Butter Milk']],
    ['butter', 'g', ['Amul Pasteurised Butter'], ['Pintola Peanut Butter', 'Butter Cookies']],
    ['atta', 'g', ['Aashirvaad Shudh Chakki Atta', 'Fortune Whole Wheat Flour'], ['Multigrain Atta', 'Atta Noodles', 'Makki Atta']],
    ['rice', 'g', ['Sona Masoori Rice'], ['Basmati Rice', 'Rice Flour', 'Puffed Rice']],
    ['oil', 'ml', ['Fortune Sunflower Refined Oil', 'Soyabean Oil'], ['Mustard Oil', 'Parachute Coconut Oil', 'Hair Oil']],
    ['cumin-seeds', 'g', ['Catch Jeera Whole', 'Cumin Seeds'], ['Jeera Powder', 'Jeera Rice', 'Britannia Jeera Biscuit']],
    ['eggs', 'piece', ['Farm Fresh White Eggs', 'Free Range Brown Eggs'], ['Eggless Cake', 'Egg Curry', 'Quail Eggs', 'Boiled Eggs', 'Egg Noodles']],
    ['chicken', 'g', ['Licious Chicken Curry Cut', 'Chicken Curry Cut (Skinless)'], ['Chicken Breast Boneless', 'Chicken Nuggets', 'Chicken Masala', 'Pedigree Chicken Dog Food']],
    ['fish', 'g', ['Fresh Catla Bengali Cut', 'Seafood Co Rohu Curry Cut'], ['Fish Fingers', 'Cat Food Fish']],
    ['apple', 'piece', ['Royal Gala Apple'], ['Pineapple', 'Apple Cider Vinegar', 'Apple Juice']],
    ['green-chilli', 'g', ['Green Chilli (Hari Mirch)'], ['Red Chilli Powder', 'Green Chilli Sauce', 'Green Capsicum (Shimla Mirch)']],
    ['cauliflower', 'g', ['Cauliflower (Phool Gobhi)'], ['Cabbage (Patta Gobhi)', 'Gobi Manchurian']],
  ] as const)('%s', (id, unit, yes, no) => {
    expect(names(id, unit, ...yes, ...no)).toEqual([...yes]);
  });

  it('knows how to look for everything the app can plan', () => {
    // An ingredient with no rule is searched by its plain name and never matched: it would show as not sold.
    expect(ingredients.filter((i) => searchFor(i) === i.name.toLowerCase() && pick(want(i.id, 1, i.base_unit), [product(i.name, [['500 g (6 pcs)', 10]])]) === null).map((i) => i.id)).toEqual([]);
  });

  it('never puts meat or egg where a veg item was asked for', () => {
    expect(pick(want('paneer', 200), [product('Paneer', [['200 g', 80, { vegClassifier: 'NONVEG' }]])])).toBeNull();
  });

  it('skips what is out of stock', () => {
    expect(pick(want('onion', 1000), [product('Onion', [['1 kg', 30, { isInStockAndAvailable: false }], ['500 g', 20]])])).toMatchObject({ pack: '500 g', count: 2, paise: 4000 });
    expect(pick(want('onion', 1000), [{ ...product('Onion', [['1 kg', 30]]), inStock: false }])).toBeNull();
  });
});

describe('the right packs', () => {
  it('covers the need for the least money', () => {
    const p = [product('Onion', [['500 g', 22], ['1 kg', 40], ['2 kg', 90]]), product('Onion Nashik', [['1 kg', 38.5]])];
    expect(pick(want('onion', 1800), p)).toMatchObject({ name: 'Onion Nashik', count: 2, paise: 7700 });
  });
  it('doesn’t buy a second pack for a few grams', () => expect(pick(want('onion', 1050), [product('Onion', [['1 kg', 40]])])).toMatchObject({ count: 1 }));
  it('doesn’t buy a sack because it is good value, but takes a big pack when there is no other', () => {
    expect(pick(want('ginger', 60), [product('Ginger', [['100 g', 25], ['1 kg', 20]])])).toMatchObject({ pack: '100 g' });
    expect(pick(want('ginger', 60), [product('Ginger', [['250 g', 40], ['1 kg', 30]])])).toMatchObject({ pack: '250 g' });
  });
  it('respects the most Instamart lets one person buy', () => {
    expect(pick(want('milk', 5000, 'ml'), [product('Toned Milk', [['500 ml', 29, { maxQuantity: 6 }], ['1 L', 60]])])).toMatchObject({ pack: '1 L', count: 5 });
  });
});

// ─── The server ───────────────────────────────────────────────────────────────────────────────

type Reply = { status?: number; data?: unknown; error?: string; rpc?: number; headers?: Record<string, string>; sse?: boolean };
/** Answers each tool from a list, last answer repeated; remembers what it was asked. */
function server(tools: Record<string, Reply[] | ((args: Record<string, unknown>) => Reply)>) {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const fetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const { params } = JSON.parse(init!.body as string) as { params: { name: string; arguments: Record<string, unknown> } };
    calls.push({ name: params.name, args: params.arguments });
    const t = tools[params.name]!;
    const r = typeof t === 'function' ? t(params.arguments) : t.length > 1 ? t.shift()! : t[0]!;
    const body = r.rpc ? { jsonrpc: '2.0', id: 1, error: { code: r.rpc, message: 'no' } }
      : { jsonrpc: '2.0', id: 1, result: r.error ? { isError: true, content: [{ type: 'text', text: r.error }], structuredContent: { success: false, error: { message: r.error } } } : { content: [{ type: 'text', text: 'Found it' }], structuredContent: r.data } };
    const text = JSON.stringify(body);
    return new Response(r.sse ? `event: message\ndata: ${text}\n\n` : text, { status: r.status ?? 200, headers: { 'content-type': r.sse ? 'text/event-stream' : 'application/json', ...r.headers } });
  });
  return { calls, o: { token: 'secret', base: `https://swiggy.test/${++n}`, fetch: fetch as unknown as typeof globalThis.fetch }, fetch };
}

describe('calling Swiggy', () => {
  it('reads JSON, a stream, and an envelope in the text', async () => {
    expect(await callTool('x', {}, server({ x: [{ data: { a: 1 } }] }).o)).toEqual({ a: 1 });
    expect(await callTool('x', {}, server({ x: [{ data: { a: 1 }, sse: true }] }).o)).toEqual({ a: 1 });
    expect(parseReply(': ping\n\ndata: {"jsonrpc":"2.0","method":"note"}\n\ndata: {"id":1,"result":{}}\n\n', 'text/event-stream')).toEqual({ id: 1, result: {} });
  });
  it('sends the token to Swiggy and nowhere in the address', async () => {
    const s = server({ x: [{ data: { a: 1 } }] });
    await callTool('x', {}, s.o);
    const [url, init] = s.fetch.mock.calls[0]!;
    expect(String(url)).not.toContain('secret');
    expect(new Headers(init!.headers).get('authorization')).toBe('Bearer secret');
  });
  it('waits as asked when busy, then goes on', async () => {
    const s = server({ x: [{ status: 429, headers: { 'retry-after': '0.05' } }, { data: { ok: 1 } }] });
    expect(await callTool('x', {}, s.o)).toEqual({ ok: 1 });
    expect(s.calls).toHaveLength(2);
  });
  it.each([[{ status: 401 }, 'auth'], [{ status: 419 }, 'auth'], [{ rpc: -32001 }, 'auth'], [{ status: 429, headers: { 'retry-after': '60' } }, 'busy'], [{ error: 'Address not serviceable' }, 'tool'], [{ status: 403 }, 'refused'], [{ rpc: -32003 }, 'refused']] as [Reply, string][])('%o is %s', async (r, kind) => {
    const e = await callTool('x', {}, server({ x: [r] }).o).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(SwiggyError);
    expect((e as SwiggyError).kind).toBe(kind);
  });
});

describe('prices for a list', () => {
  const shop = (args: Record<string, unknown>): Reply => ({ data: { products: args.query === 'onion' ? [product('Onion', [['1 kg', 40]])] : [] } });
  it('prices what is sold, lists what isn’t, and searches once', async () => {
    const s = server({ search_products: shop });
    const wants = [want('onion', 1000), want('tinda', 500)];
    const r = await priceList(wants, 'home', s.o);
    expect(r.matches.onion).toMatchObject({ paise: 4000, count: 1 });
    expect(r.unavailable).toEqual(['tinda']);
    await priceList(wants, 'home', s.o);
    expect(s.calls).toHaveLength(2);
    await priceList(wants, 'office', s.o); // another address, other stock
    expect(s.calls).toHaveLength(4);
    expect(s.calls[0]!.args).toEqual({ addressId: 'home', query: 'onion' });
  });
  it('never more than two at once', async () => {
    let now = 0;
    let most = 0;
    const s = server({ search_products: shop });
    const slow = (async (...a: Parameters<typeof globalThis.fetch>) => {
      most = Math.max(most, ++now);
      await new Promise((r) => setTimeout(r, 2));
      now--;
      return s.o.fetch(...a);
    }) as typeof globalThis.fetch;
    await priceList(ingredients.slice(0, 20).map((i) => want(i.id, 100, i.base_unit)), 'home', { ...s.o, fetch: slow });
    expect(most).toBe(2);
  });
  it('a refusal is not "not sold": it stops at once and says so', async () => {
    const s = server({ search_products: [{ status: 403 }] });
    const wants = ingredients.slice(0, 20).map((i) => want(i.id, 100, i.base_unit));
    await expect(priceList(wants, 'home', s.o)).rejects.toMatchObject({ kind: 'refused' });
    expect(s.calls.length).toBeLessThanOrEqual(2);
  });
  it('one search that fails is one item missing; all of them failing is a failure', async () => {
    const one = server({ search_products: (a) => (a.query === 'onion' ? shop(a) : { error: 'Search failed' }) });
    expect((await priceList([want('onion', 1000), want('tinda', 500)], 'home', one.o)).unavailable).toEqual(['tinda']);
    const all = server({ search_products: [{ error: 'Search failed' }] });
    await expect(priceList([want('onion', 1000), want('tinda', 500)], 'home', all.o)).rejects.toMatchObject({ kind: 'tool' });
  });
  it('gives up rather than price half a list', async () => {
    const s = server({ search_products: (a) => (a.query === 'onion' ? shop(a) : { status: 401 }) });
    await expect(priceList([want('onion', 1000), want('tinda', 500)], 'home', s.o)).rejects.toMatchObject({ kind: 'auth' });
  });
});

describe('the cart', () => {
  const LINES = [{ id: 'onion', spin_id: 'p1', sku_id: 'k1', count: 2 }, { id: 'milk', spin_id: 'p2', sku_id: 'k2', count: 7 }];
  const item = (k: string, quantity: number, more = {}) => ({ spinId: `p${k}`, skuId: `k${k}`, quantity, isInStockAndAvailable: true, ...more });
  const bill = { lineItems: [], toPay: { label: 'To Pay', value: '₹512' } };

  it('sends the whole list once, and never checks out', async () => {
    const s = server({ get_cart: [{ data: { cartAbsent: true, items: [] } }], update_cart: [{ data: { items: [item('1', 2), item('2', 7)], billBreakdown: bill } }] });
    expect(await fillCart(LINES, 'home', [], s.o)).toEqual({ added: ['onion', 'milk'], out_of_stock: [], reduced: [], kept: 0, to_pay: '₹512' });
    expect(s.calls.map((c) => c.name)).toEqual(['get_cart', 'update_cart']);
    expect(s.calls[1]!.args).toEqual({ selectedAddressId: 'home', items: [{ spinId: 'p1', skuId: 'k1', quantity: 2 }, { spinId: 'p2', skuId: 'k2', quantity: 7 }] });
  });
  it('keeps the user’s own things, and drops what this app put in before', async () => {
    const s = server({ get_cart: [{ data: { selectedAddressDetails: { id: 'home' }, items: [item('9', 1), item('1', 5), item('8', 3)] } }], update_cart: [{ data: { items: [item('9', 1), item('1', 2), item('2', 7)], billBreakdown: bill } }] });
    const r = await fillCart(LINES, 'home', ['k1', 'k8'], s.o);
    expect(s.calls[1]!.args.items).toEqual([{ spinId: 'p9', skuId: 'k9', quantity: 1 }, { spinId: 'p1', skuId: 'k1', quantity: 2 }, { spinId: 'p2', skuId: 'k2', quantity: 7 }]);
    expect(r.kept).toBe(1);
  });
  it('won’t touch a cart meant for another address', async () => {
    const s = server({ get_cart: [{ data: { selectedAddressDetails: { id: 'office' }, items: [item('9', 1)] } }], update_cart: [{ data: {} }] });
    await expect(fillCart(LINES, 'home', [], s.o)).rejects.toBeInstanceOf(OtherAddressError);
    expect(s.calls.map((c) => c.name)).toEqual(['get_cart']);
  });
  it('says what ran out and what was cut down', async () => {
    const s = server({ get_cart: [{ error: 'Your cart is empty' }], update_cart: [{ data: { items: [item('2', 4)], removedOutOfStockItems: [item('1', 2)], reducedQuantityItems: [{ spinId: 'p2', itemName: 'Milk', requestedQuantity: 7, cappedQuantity: 4 }] } }] });
    expect(await fillCart(LINES, 'home', [], s.o)).toEqual({ added: ['milk'], out_of_stock: ['onion'], reduced: ['milk'], kept: 0, to_pay: null });
  });
  it('stops if the cart can’t be read, so nothing in it is lost', async () => {
    const s = server({ get_cart: [{ error: 'Something went wrong' }], update_cart: [{ data: {} }] });
    await expect(fillCart(LINES, 'home', [], s.o)).rejects.toMatchObject({ kind: 'tool' });
    expect(s.calls).toHaveLength(1);
  });
});

it('uses the only address, and asks when there are several', async () => {
  const at = (...ids: string[]) => server({ get_addresses: [{ data: { addresses: ids.map((id) => ({ id, addressLine: `12, ${id} road`, phoneNumber: '99', addressCategory: 'Home' })) } }] }).o;
  expect(await getAddresses(at('a'))).toEqual({ use: 'a', addresses: [{ id: 'a', label: 'Home', line: '12, a road' }] });
  expect((await getAddresses(at('a', 'b'))).use).toBeNull();
  expect(await getAddresses(at())).toEqual({ use: null, addresses: [] });
});

describe('signing in', () => {
  it('makes the challenge the standard way', async () => {
    // The example in RFC 7636, appendix B.
    expect(await challengeOf('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
    const u = new URL(await authorizeUrl({ clientId: 'c', redirectUri: 'http://localhost:3000/api/swiggy/callback', state: 's', verifier: 'v' }));
    expect(u.origin + u.pathname).toBe('https://mcp.swiggy.com/auth/authorize');
    expect(Object.fromEntries(u.searchParams)).toMatchObject({ response_type: 'code', code_challenge_method: 'S256', redirect_uri: 'http://localhost:3000/api/swiggy/callback', state: 's', scope: 'mcp:tools' });
  });
  it('registers without personal details, and swaps a code and a refresh token', async () => {
    const sent: Record<string, unknown>[] = [];
    const fetch = (async (url: string, init: RequestInit) => {
      sent.push(JSON.parse(init.body as string) as Record<string, unknown>);
      return Response.json(url.endsWith('/register') ? { client_id: 'c1' } : { access_token: 'a', refresh_token: 'r', expires_in: 432000 });
    }) as unknown as typeof globalThis.fetch;
    expect(await registerClient('http://localhost:3000/x', { fetch })).toBe('c1');
    expect(sent[0]).toEqual({ client_name: 'Meal planner', redirect_uris: ['http://localhost:3000/x'], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: 'mcp:tools' });
    expect(await exchangeCode({ clientId: 'c1', redirectUri: 'u', code: 'k', verifier: 'v' }, { fetch }, 0)).toEqual({ access_token: 'a', refresh_token: 'r', expires_at: 432000 });
    await refreshTokens('r', { fetch });
    expect(sent[2]).toEqual({ grant_type: 'refresh_token', refresh_token: 'r' });
  });
});
