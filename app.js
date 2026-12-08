// =============================================
// CART v6 — Grocery List + Wishlist + Later
// =============================================

const SUPABASE_URL = 'https://zkhkfusorbpylasmitrd.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpraGtmdXNvcmJweWxhc21pdHJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI0NzM1NDksImV4cCI6MjA5ODA0OTU0OX0.CS3W2sqLUYu4DPKnGeUYU6DjiG8IKzYo9btMSPQETpg';

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ── STATE ─────────────────────────────────────
let items = [];
let wishes = [];
let activeStore = 'all';
let qty = 1;
let editQty = 1;
let noteOpen = false;
let wishNoteOpen = false;
let orOpen = false;
let editOrOpen = false;
let addLater = false;
let editingItem = null;
let promotingWish = null;
let customStores = JSON.parse(localStorage.getItem('customStores') || '[]');

// ── BUILT-IN STORES ───────────────────────────
const builtInStores = [
  { id: 'frys',    label: "Fry's" },
  { id: 'costco',  label: 'Costco' },
  { id: 'sams',    label: "Sam's" },
  { id: 'walmart', label: 'Walmart' },
  { id: 'target',  label: 'Target' },
  { id: 'other',   label: 'Other' },
];

function getAllStores() {
  return [...builtInStores, ...customStores.map(s => ({ id: s.id, label: s.label }))];
}
function getStoreLabel(id) {
  return getAllStores().find(s => s.id === id)?.label || id;
}
function getStoreClass(id) {
  return builtInStores.find(s => s.id === id) ? id : 'custom';
}

// ── AUTO-CATEGORIZE ───────────────────────────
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

// ── DOM REFS ──────────────────────────────────
const itemInput       = document.getElementById('item-input');
const btnAdd          = document.getElementById('btn-add');
const storeSelect     = document.getElementById('store-select');
const storeSelect2    = document.getElementById('store-select-2');
const store2Group     = document.getElementById('store2-group');
const categorySelect  = document.getElementById('category-select');
const qtyDisplay      = document.getElementById('qty-display');
const qtyMinus        = document.getElementById('qty-minus');
const qtyPlus         = document.getElementById('qty-plus');
const noteToggle      = document.getElementById('note-toggle');
const noteInput       = document.getElementById('note-input');
const orToggle        = document.getElementById('or-toggle');
const laterToggle     = document.getElementById('later-toggle');
const itemDetails     = document.getElementById('item-details');
const suggestionsEl   = document.getElementById('suggestions');
const aiHint          = document.getElementById('ai-hint');
const aiHintText      = document.getElementById('ai-hint-text');
const itemsList       = document.getElementById('items-list');
const emptyState      = document.getElementById('empty-state');
const listActions     = document.getElementById('list-actions');
const btnClear        = document.getElementById('btn-clear');
const modalOverlay    = document.getElementById('modal-overlay');
const modalCancel     = document.getElementById('modal-cancel');
const modalConfirm    = document.getElementById('modal-confirm');
const syncStatus      = document.getElementById('sync-status');
const storeTabsEl     = document.getElementById('store-tabs');
const btnAddStore     = document.getElementById('btn-add-store');
const groceryMode     = document.getElementById('grocery-mode');
const wishlistMode    = document.getElementById('wishlist-mode');
const btnWishlistMode = document.getElementById('btn-wishlist-mode');
const btnBack         = document.getElementById('btn-back');

// Wish form
const wishInput       = document.getElementById('wish-input');
const btnWishAdd      = document.getElementById('btn-wish-add');
const wishDetails     = document.getElementById('wish-details');
const wishPerson      = document.getElementById('wish-person');
const wishStore       = document.getElementById('wish-store');
const wishPriority    = document.getElementById('wish-priority');
const wishNoteToggle  = document.getElementById('wish-note-toggle');
const wishNoteInput   = document.getElementById('wish-note-input');
const ramonWishes     = document.getElementById('ramon-wishes');
const loeyWishes      = document.getElementById('loey-wishes');
const ramonEmpty      = document.getElementById('ramon-empty');
const loeyEmpty       = document.getElementById('loey-empty');

// Edit modal
const editModal       = document.getElementById('edit-modal');
const editName        = document.getElementById('edit-name');
const editStore       = document.getElementById('edit-store');
const editStore2      = document.getElementById('edit-store2');
const editStore2Group = document.getElementById('edit-store2-group');
const editAddOr       = document.getElementById('edit-add-or');
const removeOr        = document.getElementById('remove-or');
const editCategory    = document.getElementById('edit-category');
const editQtyDisplay  = document.getElementById('edit-qty-display');
const editQtyMinus    = document.getElementById('edit-qty-minus');
const editQtyPlus     = document.getElementById('edit-qty-plus');
const editNote        = document.getElementById('edit-note');
const editLater       = document.getElementById('edit-later');
const editCancel      = document.getElementById('edit-cancel');
const editSave        = document.getElementById('edit-save');

// Store modal
const storeModal        = document.getElementById('store-modal');
const newStoreInput     = document.getElementById('new-store-input');
const storeModalCancel  = document.getElementById('store-modal-cancel');
const storeModalConfirm = document.getElementById('store-modal-confirm');

// Promote modal
const promoteModal   = document.getElementById('promote-modal');
const promoteBody    = document.getElementById('promote-body');
const promoteCancel  = document.getElementById('promote-cancel');
const promoteConfirm = document.getElementById('promote-confirm');

// ── MODE SWITCHING ────────────────────────────
btnWishlistMode.addEventListener('click', () => {
  groceryMode.style.display = 'none';
  wishlistMode.style.display = 'block';
  btnWishlistMode.classList.add('active');
});

btnBack.addEventListener('click', () => {
  wishlistMode.style.display = 'none';
  groceryMode.style.display = 'block';
  btnWishlistMode.classList.remove('active');
});

// ── RENDER TABS ───────────────────────────────
function renderTabs() {
  storeTabsEl.innerHTML = '';
  const allTab = document.createElement('button');
  allTab.className = `tab${activeStore === 'all' ? ' active' : ''}`;
  allTab.dataset.store = 'all';
  allTab.textContent = 'All';
  storeTabsEl.appendChild(allTab);

  getAllStores().forEach(store => {
    const tab = document.createElement('button');
    const cls = getStoreClass(store.id);
    tab.className = `tab tab--${cls}${activeStore === store.id ? ' active' : ''}`;
    tab.dataset.store = store.id;
    tab.textContent = store.label;
    storeTabsEl.appendChild(tab);
  });

  storeTabsEl.addEventListener('click', e => {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    activeStore = tab.dataset.store;
    renderTabs();
    if (activeStore !== 'all') storeSelect.value = activeStore;
    renderList();
  });
}

// ── POPULATE STORE SELECTS ────────────────────
function populateStoreSelects() {
  const stores = getAllStores();
  [storeSelect, storeSelect2, editStore, editStore2, wishStore].forEach(sel => {
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = '';
    stores.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id; opt.textContent = s.label;
      sel.appendChild(opt);
    });
    if (current) sel.value = current;
  });
  if (activeStore !== 'all') storeSelect.value = activeStore;
}

// ── GROCERY INPUTS ────────────────────────────
itemInput.addEventListener('input', () => {
  const val = itemInput.value.trim();
  if (val.length > 0) {
    itemDetails.style.display = 'block';
    updateSuggestions(val);
    const cat = autoCategory(val);
    categorySelect.value = cat;
    aiHint.style.display = 'flex';
    aiHintText.textContent = `Auto-categorized as "${cat}"`;
  } else {
    itemDetails.style.display = 'none';
    suggestionsEl.innerHTML = '';
    aiHint.style.display = 'none';
  }
});

itemInput.addEventListener('keydown', e => { if (e.key === 'Enter') addItem(); });
btnAdd.addEventListener('click', addItem);

qtyMinus.addEventListener('click', () => { if (qty > 1) { qty--; qtyDisplay.textContent = qty; } });
qtyPlus.addEventListener('click', () => { if (qty < 99) { qty++; qtyDisplay.textContent = qty; } });

noteToggle.addEventListener('click', () => {
  noteOpen = !noteOpen;
  noteInput.style.display = noteOpen ? 'block' : 'none';
  noteToggle.textContent = noteOpen ? '− Remove note' : '+ Add note';
  if (noteOpen) noteInput.focus();
});

orToggle.addEventListener('click', () => {
  orOpen = !orOpen;
  store2Group.style.display = orOpen ? 'block' : 'none';
  orToggle.textContent = orOpen ? '− Remove "or" store' : '+ Add "or" store';
});

laterToggle.addEventListener('click', () => {
  addLater = !addLater;
  laterToggle.classList.toggle('later-active', addLater);
  laterToggle.textContent = addLater ? '⏰ Saving for Later' : '⏰ Save for Later';
});

btnClear.addEventListener('click', () => { modalOverlay.style.display = 'flex'; });
modalCancel.addEventListener('click', () => { modalOverlay.style.display = 'none'; });
modalConfirm.addEventListener('click', clearChecked);

// ── WISHLIST INPUTS ───────────────────────────
wishInput.addEventListener('input', () => {
  wishDetails.style.display = wishInput.value.trim().length > 0 ? 'block' : 'none';
});
wishInput.addEventListener('keydown', e => { if (e.key === 'Enter') addWish(); });
btnWishAdd.addEventListener('click', addWish);

wishNoteToggle.addEventListener('click', () => {
  wishNoteOpen = !wishNoteOpen;
  wishNoteInput.style.display = wishNoteOpen ? 'block' : 'none';
  wishNoteToggle.textContent = wishNoteOpen ? '− Remove note' : '+ Add note';
  if (wishNoteOpen) wishNoteInput.focus();
});

// ── ADD STORE ─────────────────────────────────
const customStoresList = document.getElementById('custom-stores-list');

function renderCustomStoresList() {
  customStoresList.innerHTML = '';
  if (customStores.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'no-custom-stores';
    empty.textContent = 'No custom stores added yet.';
    customStoresList.appendChild(empty);
    return;
  }
  customStores.forEach(store => {
    const row = document.createElement('div');
    row.className = 'custom-store-row';
    const name = document.createElement('span');
    name.className = 'custom-store-name';
    name.textContent = store.label;
    const del = document.createElement('button');
    del.className = 'btn-delete-store';
    del.innerHTML = '×';
    del.title = 'Remove store';
    del.addEventListener('click', () => {
      customStores = customStores.filter(s => s.id !== store.id);
      localStorage.setItem('customStores', JSON.stringify(customStores));
      renderCustomStoresList();
      populateStoreSelects();
      if (activeStore === store.id) activeStore = 'all';
      renderTabs();
      renderList();
    });
    row.appendChild(name);
    row.appendChild(del);
    customStoresList.appendChild(row);
  });
}

btnAddStore.addEventListener('click', () => {
  newStoreInput.value = '';
  renderCustomStoresList();
  storeModal.style.display = 'flex';
  setTimeout(() => newStoreInput.focus(), 100);
});
storeModalCancel.addEventListener('click', () => { storeModal.style.display = 'none'; });
newStoreInput.addEventListener('keydown', e => { if (e.key === 'Enter') confirmAddStore(); });
storeModalConfirm.addEventListener('click', confirmAddStore);

function confirmAddStore() {
  const name = newStoreInput.value.trim();
  if (!name) return;
  const id = name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  if (getAllStores().find(s => s.id === id)) { alert('Store already exists!'); return; }
  customStores.push({ id, label: name });
  localStorage.setItem('customStores', JSON.stringify(customStores));
  newStoreInput.value = '';
  renderCustomStoresList();
  populateStoreSelects();
  renderTabs();
}

// ── SUGGESTIONS ───────────────────────────────
function updateSuggestions(val) {
  const lower = val.toLowerCase();
  const past = [...new Set(items.map(i => i.name))]
    .filter(n => n.toLowerCase().includes(lower) && n.toLowerCase() !== lower)
    .slice(0, 5);
  suggestionsEl.innerHTML = '';
  past.forEach(name => {
    const chip = document.createElement('button');
    chip.className = 'suggestion-chip';
    chip.textContent = name;
    chip.addEventListener('click', () => {
      itemInput.value = name;
      categorySelect.value = autoCategory(name);
      itemDetails.style.display = 'block';
      aiHint.style.display = 'flex';
      aiHintText.textContent = `Auto-categorized as "${autoCategory(name)}"`;
      suggestionsEl.innerHTML = '';
    });
    suggestionsEl.appendChild(chip);
  });
}

// ── ADD GROCERY ITEM ──────────────────────────
async function addItem() {
  const name = itemInput.value.trim();
  if (!name) return;
  const { error } = await db.from('grocery_items').insert({
    name, store: storeSelect.value,
    store2: orOpen ? storeSelect2.value : null,
    category: categorySelect.value, quantity: qty,
    note: noteOpen ? noteInput.value.trim() : '',
    checked: false,
    later: addLater,
    created_at: new Date().toISOString(),
  });
  if (error) { console.error(error); return; }
  itemInput.value = ''; itemDetails.style.display = 'none';
  suggestionsEl.innerHTML = ''; aiHint.style.display = 'none';
  qty = 1; qtyDisplay.textContent = '1';
  noteOpen = false; noteInput.style.display = 'none'; noteInput.value = ''; noteToggle.textContent = '+ Add note';
  orOpen = false; store2Group.style.display = 'none'; orToggle.textContent = '+ Add "or" store';
  addLater = false; laterToggle.classList.remove('later-active'); laterToggle.textContent = '⏰ Save for Later';
  itemInput.focus();
}

// ── ADD WISH ──────────────────────────────────
async function addWish() {
  const name = wishInput.value.trim();
  if (!name) return;
  const { error } = await db.from('wish_items').insert({
    name, person: wishPerson.value,
    store: wishStore.value,
    priority: wishPriority.value,
    note: wishNoteOpen ? wishNoteInput.value.trim() : '',
    created_at: new Date().toISOString(),
  });
  if (error) { console.error(error); return; }
  wishInput.value = ''; wishDetails.style.display = 'none';
  wishNoteOpen = false; wishNoteInput.style.display = 'none'; wishNoteInput.value = ''; wishNoteToggle.textContent = '+ Add note';
  wishPriority.value = 'normal';
  wishInput.focus();
}

// ── TOGGLE CHECK ──────────────────────────────
async function toggleCheck(id, current) {
  await db.from('grocery_items').update({ checked: !current }).eq('id', id);
}

// ── TOGGLE LATER ──────────────────────────────
async function toggleLater(id, currentLater) {
  await db.from('grocery_items').update({ later: !currentLater, checked: false }).eq('id', id);
}

// ── DELETE ────────────────────────────────────
async function deleteItem(id) {
  await db.from('grocery_items').delete().eq('id', id);
}
async function deleteWish(id) {
  await db.from('wish_items').delete().eq('id', id);
}

// ── CLEAR CHECKED ─────────────────────────────
async function clearChecked() {
  modalOverlay.style.display = 'none';
  const ids = items.filter(i => i.checked).map(i => i.id);
  if (ids.length) await db.from('grocery_items').delete().in('id', ids);
}

// ── PROMOTE WISH TO CART ──────────────────────
function openPromote(wish) {
  promotingWish = wish;
  promoteBody.textContent = `Add "${wish.name}" to the grocery list at ${getStoreLabel(wish.store)}?`;
  promoteModal.style.display = 'flex';
}

promoteCancel.addEventListener('click', () => { promoteModal.style.display = 'none'; promotingWish = null; });
promoteConfirm.addEventListener('click', async () => {
  if (!promotingWish) return;
  await db.from('grocery_items').insert({
    name: promotingWish.name, store: promotingWish.store,
    store2: null, category: autoCategory(promotingWish.name),
    quantity: 1, note: promotingWish.note || '',
    checked: false, later: false,
    created_at: new Date().toISOString(),
  });
  promoteModal.style.display = 'none';
  promotingWish = null;
});

// ── EDIT ITEM ─────────────────────────────────
function openEdit(item) {
  editingItem = item; editQty = item.quantity || 1;
  editName.value = item.name; editCategory.value = item.category;
  editQtyDisplay.textContent = editQty; editNote.value = item.note || '';
  editLater.checked = !!item.later;
  populateStoreSelects(); editStore.value = item.store;
  if (item.store2) {
    editOrOpen = true; editStore2Group.style.display = 'block';
    editAddOr.style.display = 'none'; editStore2.value = item.store2;
  } else {
    editOrOpen = false; editStore2Group.style.display = 'none'; editAddOr.style.display = 'block';
  }
  editModal.style.display = 'flex';
}

editQtyMinus.addEventListener('click', () => { if (editQty > 1) { editQty--; editQtyDisplay.textContent = editQty; } });
editQtyPlus.addEventListener('click', () => { if (editQty < 99) { editQty++; editQtyDisplay.textContent = editQty; } });
editAddOr.addEventListener('click', () => { editOrOpen = true; editStore2Group.style.display = 'block'; editAddOr.style.display = 'none'; populateStoreSelects(); });
removeOr.addEventListener('click', () => { editOrOpen = false; editStore2Group.style.display = 'none'; editAddOr.style.display = 'block'; });
editCancel.addEventListener('click', () => { editModal.style.display = 'none'; editingItem = null; });
editSave.addEventListener('click', async () => {
  if (!editingItem) return;
  await db.from('grocery_items').update({
    name: editName.value.trim(), store: editStore.value,
    store2: editOrOpen ? editStore2.value : null,
    category: editCategory.value, quantity: editQty,
    note: editNote.value.trim(),
    later: editLater.checked,
  }).eq('id', editingItem.id);
  editModal.style.display = 'none'; editingItem = null;
});

// ── BUILD ITEM ROW ────────────────────────────
function buildItemRow(item, showStoreTag) {
  const isLater = !!item.later;
  const row = document.createElement('div');
  row.className = `item-row${item.checked ? ' checked' : ''}${isLater ? ' item-later' : ''}`;

  const dot = document.createElement('div');
  dot.className = `store-dot ${getStoreClass(item.store)}`;

  const info = document.createElement('div');
  info.className = 'item-info';
  const nameEl = document.createElement('div');
  nameEl.className = 'item-name';
  nameEl.textContent = item.quantity > 1 ? `${item.name} ×${item.quantity}` : item.name;
  info.appendChild(nameEl);

  const meta = document.createElement('div');
  meta.className = 'item-meta';
  if (showStoreTag) {
    const tag1 = document.createElement('span');
    tag1.className = `item-store-tag ${getStoreClass(item.store)}`;
    tag1.textContent = getStoreLabel(item.store);
    meta.appendChild(tag1);
  }
  if (item.store2) {
    const orDiv = document.createElement('span');
    orDiv.className = 'or-divider'; orDiv.textContent = 'or';
    meta.appendChild(orDiv);
    const tag2 = document.createElement('span');
    tag2.className = `item-store-tag ${getStoreClass(item.store2)}`;
    tag2.textContent = getStoreLabel(item.store2);
    meta.appendChild(tag2);
  }
  if (item.note) {
    const noteEl = document.createElement('span');
    noteEl.className = 'item-note'; noteEl.textContent = item.note;
    meta.appendChild(noteEl);
  }
  if (meta.children.length > 0) info.appendChild(meta);

  const actions = document.createElement('div');
  actions.className = 'item-actions';

  const editBtn = document.createElement('button');
  editBtn.className = 'item-edit'; editBtn.innerHTML = '✏️';
  editBtn.addEventListener('click', () => openEdit(item));
  const del = document.createElement('button');
  del.className = 'item-delete'; del.innerHTML = '×';
  del.addEventListener('click', () => deleteItem(item.id));

  if (isLater) {
    // Later items: dot | info | [→ Need it] [edit] [×]
    const moveBtn = document.createElement('button');
    moveBtn.className = 'btn-move-to-list';
    moveBtn.textContent = '→ Need it';
    moveBtn.title = 'Move to active list';
    moveBtn.addEventListener('click', () => toggleLater(item.id, true));
    actions.appendChild(moveBtn);
    actions.appendChild(editBtn);
    actions.appendChild(del);
    row.appendChild(dot);
    row.appendChild(info);
    row.appendChild(actions);
  } else {
    // Active items: [check] dot | info | [⏰] [edit] [×]
    const check = document.createElement('button');
    check.className = `item-check${item.checked ? ' checked' : ''}`;
    check.innerHTML = item.checked ? '✓' : '';
    check.addEventListener('click', () => toggleCheck(item.id, item.checked));

    const deferBtn = document.createElement('button');
    deferBtn.className = 'btn-defer';
    deferBtn.title = 'Save for later';
    deferBtn.innerHTML = '⏰';
    deferBtn.addEventListener('click', () => toggleLater(item.id, false));
    actions.appendChild(deferBtn);
    actions.appendChild(editBtn);
    actions.appendChild(del);

    row.appendChild(check);
    row.appendChild(dot);
    row.appendChild(info);
    row.appendChild(actions);
  }
  return row;
}

// ── RENDER CATEGORY BLOCK (now or later) ──────
function renderCategoryBlock(catItems, showStoreTag) {
  const frag = document.createDocumentFragment();
  catItems.forEach(item => frag.appendChild(buildItemRow(item, showStoreTag)));
  return frag;
}

// ── RENDER STORE SECTION (now + later) ────────
function renderStoreSection(storeItems, showStoreTag, container) {
  const nowItems    = storeItems.filter(i => !i.later);
  const laterItems  = storeItems.filter(i =>  i.later);

  // Sort each group by category, checked last
  const sortFn = (a, b) => {
    if (a.checked !== b.checked) return a.checked ? 1 : -1;
    return a.category < b.category ? -1 : a.category > b.category ? 1 : 0;
  };

  // ── Now items grouped by category ──
  const nowByCategory = {};
  [...nowItems].sort(sortFn).forEach(item => {
    if (!nowByCategory[item.category]) nowByCategory[item.category] = [];
    nowByCategory[item.category].push(item);
  });

  Object.entries(nowByCategory).forEach(([cat, catItems]) => {
    const catGroup = document.createElement('div');
    catGroup.className = 'category-group';
    const catLabel = document.createElement('span');
    catLabel.className = 'category-label'; catLabel.textContent = cat;
    catGroup.appendChild(catLabel);
    catGroup.appendChild(renderCategoryBlock(catItems, showStoreTag));
    container.appendChild(catGroup);
  });

  // ── Later items ──
  if (laterItems.length > 0) {
    const laterSection = document.createElement('div');
    laterSection.className = 'later-section';

    const laterHeader = document.createElement('div');
    laterHeader.className = 'later-header';
    laterHeader.textContent = `⏰ Later (${laterItems.length})`;
    laterSection.appendChild(laterHeader);

    // Group later items by category too
    const laterByCategory = {};
    [...laterItems].sort(sortFn).forEach(item => {
      if (!laterByCategory[item.category]) laterByCategory[item.category] = [];
      laterByCategory[item.category].push(item);
    });

    Object.entries(laterByCategory).forEach(([cat, catItems]) => {
      const catGroup = document.createElement('div');
      catGroup.className = 'category-group';
      const catLabel = document.createElement('span');
      catLabel.className = 'category-label'; catLabel.textContent = cat;
      catGroup.appendChild(catLabel);
      catGroup.appendChild(renderCategoryBlock(catItems, showStoreTag));
      laterSection.appendChild(catGroup);
    });

    container.appendChild(laterSection);
  }
}

// ── RENDER GROCERY LIST ───────────────────────
function renderList() {
  const filtered = activeStore === 'all'
    ? items : items.filter(i => i.store === activeStore || i.store2 === activeStore);
  const hasChecked = filtered.some(i => i.checked && !i.later);
  listActions.style.display = hasChecked ? 'block' : 'none';
  emptyState.style.display = filtered.length === 0 ? 'block' : 'none';
  itemsList.innerHTML = '';

  if (activeStore === 'all') {
    // ── ALL TAB: group by store first ──
    const storeOrder = getAllStores().map(s => s.id);
    const byStore = {};
    storeOrder.forEach(sid => { byStore[sid] = []; });

    filtered.forEach(item => {
      if (byStore[item.store] !== undefined) {
        byStore[item.store].push(item);
      } else {
        if (!byStore['other']) byStore['other'] = [];
        byStore['other'].push(item);
      }
    });

    storeOrder.forEach(sid => {
      const storeItems = byStore[sid];
      if (!storeItems || storeItems.length === 0) return;

      const storeGroup = document.createElement('div');
      storeGroup.className = 'store-group';

      const storeHeader = document.createElement('div');
      storeHeader.className = `store-group-header ${getStoreClass(sid)}`;
      storeHeader.textContent = getStoreLabel(sid);
      storeGroup.appendChild(storeHeader);

      renderStoreSection(storeItems, false, storeGroup);
      itemsList.appendChild(storeGroup);
    });

  } else {
    // ── SINGLE STORE TAB ──
    renderStoreSection(filtered, !!filtered.find(i => i.store2), itemsList);
  }
}

// ── RENDER WISHLIST ───────────────────────────
function renderWishes() {
  const ramonList = wishes.filter(w => w.person === 'Ramon').sort((a,b) => {
    if (a.priority === 'high' && b.priority !== 'high') return -1;
    if (b.priority === 'high' && a.priority !== 'high') return 1;
    return 0;
  });
  const loeyList = wishes.filter(w => w.person === 'Loey').sort((a,b) => {
    if (a.priority === 'high' && b.priority !== 'high') return -1;
    if (b.priority === 'high' && a.priority !== 'high') return 1;
    return 0;
  });

  ramonEmpty.style.display = ramonList.length === 0 ? 'block' : 'none';
  loeyEmpty.style.display = loeyList.length === 0 ? 'block' : 'none';

  [...ramonWishes.querySelectorAll('.wish-row')].forEach(el => el.remove());
  [...loeyWishes.querySelectorAll('.wish-row')].forEach(el => el.remove());

  function buildWishRow(wish) {
    const row = document.createElement('div');
    row.className = `wish-row${wish.priority === 'high' ? ' priority-high' : ''}`;

    const top = document.createElement('div');
    top.className = 'wish-top';

    if (wish.priority === 'high') {
      const star = document.createElement('span');
      star.className = 'wish-star'; star.textContent = '⭐';
      top.appendChild(star);
    }

    const name = document.createElement('div');
    name.className = 'wish-name'; name.textContent = wish.name;

    const actions = document.createElement('div');
    actions.className = 'wish-actions';

    const promote = document.createElement('button');
    promote.className = 'btn-promote'; promote.textContent = '🛒 Add to Cart';
    promote.addEventListener('click', () => openPromote(wish));

    const del = document.createElement('button');
    del.className = 'wish-delete'; del.innerHTML = '×';
    del.addEventListener('click', () => deleteWish(wish.id));

    actions.appendChild(promote); actions.appendChild(del);
    top.appendChild(name); top.appendChild(actions);
    row.appendChild(top);

    const meta = document.createElement('div');
    meta.className = 'wish-meta';
    const storeTag = document.createElement('span');
    storeTag.className = `wish-store-tag ${getStoreClass(wish.store)}`;
    storeTag.textContent = getStoreLabel(wish.store);
    meta.appendChild(storeTag);

    if (wish.note) {
      const noteEl = document.createElement('span');
      noteEl.className = 'wish-note'; noteEl.textContent = wish.note;
      meta.appendChild(noteEl);
    }
    row.appendChild(meta);
    return row;
  }

  ramonList.forEach(w => ramonWishes.appendChild(buildWishRow(w)));
  loeyList.forEach(w => loeyWishes.appendChild(buildWishRow(w)));
}

// ── SUPABASE REALTIME ─────────────────────────
async function loadItems() {
  const { data, error } = await db.from('grocery_items').select('*').order('created_at', { ascending: true });
  if (error) { syncStatus.textContent = '⚠ Error'; return; }
  items = data || [];
  syncStatus.textContent = '● Live';
  renderList();
}

async function loadWishes() {
  const { data, error } = await db.from('wish_items').select('*').order('created_at', { ascending: true });
  if (error) return;
  wishes = data || [];
  renderWishes();
}

function subscribeRealtime() {
  db.channel('grocery_changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'grocery_items' }, payload => {
      if (payload.eventType === 'INSERT') items.push(payload.new);
      else if (payload.eventType === 'UPDATE') { const i = items.findIndex(x => x.id === payload.new.id); if (i !== -1) items[i] = payload.new; }
      else if (payload.eventType === 'DELETE') items = items.filter(x => x.id !== payload.old.id);
      renderList();
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'wish_items' }, payload => {
      if (payload.eventType === 'INSERT') wishes.push(payload.new);
      else if (payload.eventType === 'UPDATE') { const i = wishes.findIndex(x => x.id === payload.new.id); if (i !== -1) wishes[i] = payload.new; }
      else if (payload.eventType === 'DELETE') wishes = wishes.filter(x => x.id !== payload.old.id);
      renderWishes();
    })
    .subscribe(status => { syncStatus.textContent = status === 'SUBSCRIBED' ? '● Live' : 'Reconnecting...'; });
}

// ── INIT ──────────────────────────────────────
populateStoreSelects();
renderTabs();
loadItems();
loadWishes();
subscribeRealtime();
