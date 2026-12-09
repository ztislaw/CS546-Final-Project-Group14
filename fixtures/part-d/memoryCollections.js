// Test-only Mongo collection substitute. Never connects to a configured database.
const same = (a, b) => a?.toString() === b?.toString();
function matches(doc, query) {
  return Object.entries(query).every(([key, value]) => {
    if (key === '$or') return value.some(q => matches(doc, q));
    const actual = doc[key];
    if (value && typeof value === 'object' && !value._bsontype && !(value instanceof Date)) {
      return Object.entries(value).every(([op, expected]) => {
        if (op === '$in') return expected.some(v => same(actual, v));
        if (op === '$ne') return !same(actual, expected);
        if (op === '$gte') return actual >= expected;
        if (op === '$lte') return actual <= expected;
        if (op === '$regex') return new RegExp(expected, value.$options).test(actual);
        return op === '$options';
      });
    }
    return same(actual, value);
  });
}
export function memoryCollection(initial = []) {
  const docs = initial;
  function update(doc, operations, inserted) {
    if (inserted) Object.assign(doc, operations.$setOnInsert);
    Object.assign(doc, operations.$set);
    for (const [key, value] of Object.entries(operations.$addToSet || {})) {
      doc[key] ||= [];
      if (!doc[key].some(v => same(v, value))) doc[key].push(value);
    }
    for (const [key, value] of Object.entries(operations.$pull || {})) doc[key] = (doc[key] || []).filter(v => !(value.$in || [value]).some(x => same(v, x)));
    for (const [key, value] of Object.entries(operations.$push || {})) (doc[key] ||= []).push(value);
  }
  return {
    docs,
    findOne: async query => docs.find(doc => matches(doc, query)) || null,
    find(query) {
      let found = docs.filter(doc => matches(doc, query));
      return { sort(order) { found.sort((a, b) => { for (const [key, dir] of Object.entries(order)) { if (a[key] > b[key]) return dir; if (a[key] < b[key]) return -dir; } return 0; }); return this; }, async toArray() { return found; } };
    },
    async updateOne(query, operations, options = {}) {
      let doc = docs.find(doc => matches(doc, query)); const inserted = !doc;
      if (!doc && options.upsert) { doc = { ...query }; docs.push(doc); }
      if (!doc) return { matchedCount: 0 };
      update(doc, operations, inserted); return { matchedCount: 1 };
    },
    async updateMany(query, operations) { for (const doc of docs.filter(doc => matches(doc, query))) update(doc, operations, false); return { acknowledged: true }; }
  };
}
