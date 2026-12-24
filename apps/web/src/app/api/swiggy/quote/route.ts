/**
 * POST { items: Want[] } → live Instamart prices for the list at the user's address, as a StoreQuote.
 * 401 { need: 'connect' }: not signed in. 409 { need: 'address', addresses }: several, and none picked yet.
 */
import { getAddresses, priceList } from '@mealapp/providers';
import type { StoreQuote } from '@/groceries/store/types';
import { CookieJar, addressOf, cookiesOf, failure, reply, sameOrigin, withSwiggy } from '@/server/swiggy-session';
import { bodyOf, wantsOf } from '@/server/swiggy-input';

export async function POST(req: Request): Promise<Response> {
  if (!sameOrigin(req)) return reply({ error: 'failed' }, 403);
  const jar = new CookieJar(req);
  const wants = wantsOf((await bodyOf(req))?.items);
  if (!wants) return reply({ error: 'failed' }, 400);
  try {
    return await withSwiggy(req, jar, async (o) => {
      let address = addressOf(cookiesOf(req));
      if (!address) {
        const a = await getAddresses(o);
        if (!a.use) return reply({ need: 'address', addresses: a.addresses }, 409, jar);
        address = a.use;
        jar.address(address);
      }
      const { matches, unavailable } = await priceList(wants, address, o);
      const mins = Object.values(matches).flatMap((m) => (m.mins ? [m.mins] : []));
      const quote: StoreQuote = {
        store: 'swiggy',
        checked_at: new Date().toISOString(),
        // One order comes together: as long as its slowest item.
        delivery_mins: mins.length ? Math.max(...mins) : null,
        prices: Object.fromEntries(Object.entries(matches).map(([id, m]) => [id, m.paise])),
        lines: Object.fromEntries(Object.entries(matches).map(([id, m]) => [id, { spin_id: m.spin_id, sku_id: m.sku_id, name: m.name, pack: m.pack, count: m.count }])),
        unavailable,
        // Instamart's charges are known only once the cart is filled.
        fees: { handling_paise: 0, delivery_paise: 0, free_delivery_from_paise: 0 },
      };
      return reply({ quote }, 200, jar);
    });
  } catch (e) {
    return failure(e, jar);
  }
}
