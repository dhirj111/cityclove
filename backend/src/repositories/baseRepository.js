// ============================================================
// CityClove — Base Repository
// Abstract class providing CRUD operations for both
// real MongoDB (Mongoose) and in-memory mock store.
// ============================================================

const { getMockStore, isUsingMock } = require('../config/db');

class BaseRepository {
  constructor(Model, collectionName) {
    this.Model = Model;
    this.collectionName = collectionName;
  }

  // ── Internal: get the right data source ──────────────────

  _getCollection() {
    if (isUsingMock()) {
      const store = getMockStore();
      return store[this.collectionName];
    }
    return null;
  }

  // ── findById ─────────────────────────────────────────────

  async findById(id) {
    if (isUsingMock()) {
      const col = this._getCollection();
      return col.find(item => item._id === id) || null;
    }
    return this.Model.findById(id).lean();
  }

  // ── findAll ───────────────────────────────────────────────

  async findAll(filter = {}, options = {}) {
    if (isUsingMock()) {
      const col = this._getCollection();
      let results = col.filter(item => this._matchFilter(item, filter));
      if (options.sort) results = this._sort(results, options.sort);
      if (options.skip) results = results.slice(options.skip);
      if (options.limit) results = results.slice(0, options.limit);
      return results;
    }
    let query = this.Model.find(filter);
    if (options.sort) query = query.sort(options.sort);
    if (options.skip) query = query.skip(options.skip);
    if (options.limit) query = query.limit(options.limit);
    if (options.populate) {
      const pops = Array.isArray(options.populate) ? options.populate : [options.populate];
      pops.forEach(p => { query = query.populate(p); });
    }
    return query.lean();
  }

  // ── count ─────────────────────────────────────────────────

  async count(filter = {}) {
    if (isUsingMock()) {
      const col = this._getCollection();
      return col.filter(item => this._matchFilter(item, filter)).length;
    }
    return this.Model.countDocuments(filter);
  }

  // ── findOne ───────────────────────────────────────────────

  async findOne(filter = {}) {
    if (isUsingMock()) {
      const col = this._getCollection();
      return col.find(item => this._matchFilter(item, filter)) || null;
    }
    return this.Model.findOne(filter).lean();
  }

  // ── create ────────────────────────────────────────────────

  async create(data) {
    if (isUsingMock()) {
      const { v4: uuidv4 } = require('uuid');
      const doc = {
        _id: data._id || uuidv4(),
        ...data,
        createdAt: data.createdAt || new Date(),
        updatedAt: data.updatedAt || new Date(),
      };
      this._getCollection().push(doc);
      return doc;
    }
    const doc = new this.Model(data);
    await doc.save();
    return doc.toObject();
  }

  // ── update ────────────────────────────────────────────────

  async update(id, data) {
    if (isUsingMock()) {
      const col = this._getCollection();
      const idx = col.findIndex(item => item._id === id);
      if (idx === -1) return null;
      col[idx] = { ...col[idx], ...data, updatedAt: new Date() };
      return col[idx];
    }
    return this.Model.findByIdAndUpdate(id, { $set: data }, { new: true, lean: true });
  }

  // ── delete ────────────────────────────────────────────────

  async delete(id) {
    if (isUsingMock()) {
      const col = this._getCollection();
      const idx = col.findIndex(item => item._id === id);
      if (idx === -1) return null;
      const [removed] = col.splice(idx, 1);
      return removed;
    }
    return this.Model.findByIdAndDelete(id).lean();
  }

  // ── push to array field ───────────────────────────────────

  async pushToArray(id, field, value) {
    if (isUsingMock()) {
      const col = this._getCollection();
      const doc = col.find(item => item._id === id);
      if (!doc) return null;
      if (!doc[field]) doc[field] = [];
      if (!doc[field].includes(value)) doc[field].push(value);
      doc.updatedAt = new Date();
      return doc;
    }
    return this.Model.findByIdAndUpdate(id, { $addToSet: { [field]: value } }, { new: true, lean: true });
  }

  // ── pull from array field ─────────────────────────────────

  async pullFromArray(id, field, value) {
    if (isUsingMock()) {
      const col = this._getCollection();
      const doc = col.find(item => item._id === id);
      if (!doc) return null;
      if (doc[field]) doc[field] = doc[field].filter(v => v !== value);
      doc.updatedAt = new Date();
      return doc;
    }
    return this.Model.findByIdAndUpdate(id, { $pull: { [field]: value } }, { new: true, lean: true });
  }

  // ── Mock filter helper ────────────────────────────────────

  _matchFilter(item, filter) {
    for (const [key, value] of Object.entries(filter)) {
      if (value === undefined || value === null) continue;
      if (typeof value === 'object' && !Array.isArray(value)) {
        // Handle operators like { $ne: false }, { $in: [...] }
        for (const [op, operand] of Object.entries(value)) {
          if (op === '$ne' && item[key] === operand) return false;
          if (op === '$eq' && item[key] !== operand) return false;
          if (op === '$gt' && !(item[key] > operand)) return false;
          if (op === '$gte' && !(item[key] >= operand)) return false;
          if (op === '$lt' && !(item[key] < operand)) return false;
          if (op === '$lte' && !(item[key] <= operand)) return false;
          if (op === '$in' && !operand.includes(item[key])) return false;
          if (op === '$nin' && operand.includes(item[key])) return false;
          if (op === '$regex') {
            const re = operand instanceof RegExp ? operand : new RegExp(operand, value.$options || 'i');
            if (!re.test(item[key])) return false;
          }
        }
      } else {
        if (item[key] !== value) return false;
      }
    }
    return true;
  }

  _sort(items, sort) {
    const entries = Object.entries(sort);
    return [...items].sort((a, b) => {
      for (const [key, dir] of entries) {
        const aVal = a[key];
        const bVal = b[key];
        if (aVal < bVal) return dir === 1 ? -1 : 1;
        if (aVal > bVal) return dir === 1 ? 1 : -1;
      }
      return 0;
    });
  }
}

module.exports = BaseRepository;
