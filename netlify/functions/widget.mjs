// Cart widget feed for the Claude Home Screen widget and the "Add to Cart" Siri Shortcut.
// GET  /api/widget                      -> the grocery list
// POST /api/widget {op:"check", id, checked}  -> check or uncheck one item
// POST /api/widget {op:"add", name}           -> add one item (auto category, Fry's)
// Needs the env var SUPABASE_ANON_KEY in Netlify (Site configuration > Environment variables).

const TABLE = "https://zkhkfusorbpylasmitrd.supabase.co/rest/v1/grocery_items";

const categoryMap = {
  Produce: ['apple','banana','orange','grape','strawberry','blueberry','raspberry','mango','pineapple','watermelon','cantaloupe','peach','pear','plum','cherry','avocado','lemon','lime','lettuce','spinach','kale','arugula','cabbage','broccoli','cauliflower','carrot','celery','cucumber','zucchini','squash','pepper','tomato','onion','garlic','potato','sweet potato','yam','mushroom','corn','asparagus','artichoke','beet','radish','green bean','pea','edamame','herb','basil','cilantro','parsley','mint','ginger','jalapeño','serrano','tomatillo'],
  Dairy: ['milk','cheese','butter','yogurt','cream','sour cream','cottage cheese','cream cheese','half and half','whipping cream','egg','eggs','kefir','ghee','parmesan','mozzarella','cheddar','brie','feta','gouda','ricotta','string cheese'],
  Meat: ['chicken','beef','pork','turkey','lamb','salmon','tuna','shrimp','fish','bacon','ham','sausage','steak','ground beef','ground turkey','hot dog','salami','pepperoni','prosciutto','ribeye','brisket','ribs','wings','thigh','breast','tenderloin','cod','tilapia','crab','lobster','scallop','clam','oyster'],
  Bakery: ['bread','tortilla','bagel','muffin','croissant','roll','bun','pita','naan','sourdough','baguette','cake','cookie','pie','pastry','donut','brownie','cupcake'],
  Frozen: ['ice cream','frozen','pizza','nugget','fries','waffle','burrito','veggie burger','ice','popsicle','sorbet','frozen meal','frozen dinner','frozen breakfast'],
  Pantry: ['rice','pasta','noodle','cereal','oatmeal','flour','sugar','salt','pepper','oil','olive oil','vinegar','soy sauce','hot sauce','ketchup','mustard','mayo','ranch','salsa','hummus','peanut butter','jelly','jam','honey','maple syrup','canned','beans','lentil','soup','broth','stock','tomato sauce','coconut milk','cornstarch','baking soda','baking powder','vanilla','spice','seasoning','sauce'],
  Snacks: ['chips','crackers','popcorn','pretzels','nuts','almonds','cashews','peanuts','trail mix','granola','granola bar','protein bar','fruit snack','gummies','candy','chocolate','dark chocolate','jerky','rice cake'],
  Beverages: ['water','juice','coffee','tea','soda','beer','wine','spirits','kombucha','sports drink','energy drink','lemonade','sparkling water','almond milk','oat milk','soy milk','coconut water'],
  Household: ['paper towel','toilet paper','tissues','trash bag','zip bag','plastic wrap','aluminum foil','dish soap','laundry','detergent','bleach','cleaner','sponge','mop','broom','vacuum','battery','light bulb','candle','air freshener','toilet cleaner','dryer sheet','fabric softener'],
  'Personal Care': ['shampoo','conditioner','body wash','soap','toothpaste','toothbrush','deodorant','lotion','sunscreen','razor','shaving','makeup','lipstick','mascara','foundation','vitamins','medicine','ibuprofen','tylenol','allergy','bandaid','cotton'],
};

function autoCategory(name) {
  const lower = name.toLowerCase();
  for (const [cat, keywords] of Object.entries(categoryMap)) {
    if (keywords.some(k => lower.includes(k))) return cat;
  }
  return 'Other';
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export default async (req) => {
  const key = Netlify.env.get("SUPABASE_ANON_KEY");
  if (!key) return json({ error: "SUPABASE_ANON_KEY is not set in Netlify" }, 500);
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

  if (req.method === "GET") {
    const r = await fetch(`${TABLE}?select=id,name,store,category,quantity,note,checked,later,created_at&order=created_at.asc`, { headers });
    if (!r.ok) return json({ error: `database ${r.status}` }, 502);
    const rows = await r.json();
    return json({
      items: rows.map((i) => ({ id: i.id, name: i.name, store: i.store, category: i.category, quantity: i.quantity || 1, note: i.note || "", checked: !!i.checked, later: !!i.later })),
    });
  }

  if (req.method === "POST") {
    let b;
    try { b = await req.json(); } catch { return json({ error: "bad body" }, 400); }

    if (b.op === "check") {
      const id = String(b.id ?? "");
      if (!/^[\w-]{1,64}$/.test(id)) return json({ error: "bad id" }, 400);
      const r = await fetch(`${TABLE}?id=eq.${encodeURIComponent(id)}`, { method: "PATCH", headers, body: JSON.stringify({ checked: b.checked !== false }) });
      return r.ok ? json({ ok: true }) : json({ error: `database ${r.status}` }, 502);
    }

    if (b.op === "add") {
      const name = String(b.name ?? "").trim().slice(0, 60);
      if (!name) return json({ error: "no name" }, 400);
      const r = await fetch(TABLE, {
        method: "POST", headers,
        body: JSON.stringify({ name, store: "frys", store2: null, category: autoCategory(name), quantity: 1, note: "", checked: false, later: false, created_at: new Date().toISOString() }),
      });
      return r.ok ? json({ ok: true }) : json({ error: `database ${r.status}` }, 502);
    }

    return json({ error: "unknown op" }, 400);
  }

  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/widget" };
