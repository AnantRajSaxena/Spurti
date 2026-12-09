import { query } from './connect.js';

function quoteId(id) {
  return `"${String(id).replace(/"/g, '""')}"`;
}

function normalizeStr(val, spec) {
  let s = String(val);
  if (spec.trim) s = s.trim();
  if (spec.lowercase) s = s.toLowerCase();
  return s;
}

function toSqlValue(spec, val) {
  if (val === undefined) return undefined;
  if (val === null) return null;
  switch (spec.type) {
    case 'text':
      return normalizeStr(val, spec);
    case 'int': {
      const n = Number(val);
      return Number.isFinite(n) ? Math.round(n) : 0;
    }
    case 'number': {
      const n = Number(val);
      return Number.isFinite(n) ? n : 0;
    }
    case 'bool':
      return Boolean(val);
    case 'date': {
      if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    case 'jsonb':
      return JSON.stringify(val);
    default:
      return val;
  }
}

function fromSqlValue(spec, val) {
  if (val === null || val === undefined) return val === null ? null : undefined;
  switch (spec.type) {
    case 'date':
      return val instanceof Date ? val : new Date(val);
    case 'int':
    case 'number':
      return Number(val);
    case 'bool':
      return Boolean(val);
    default:
      return val;
  }
}

function defaultFor(spec) {
  if (typeof spec.default === 'function') return spec.default();
  if (Array.isArray(spec.default)) return [...spec.default];
  if (spec.default && typeof spec.default === 'object') return { ...spec.default };
  return spec.default;
}

function parseProjection(proj) {
  if (!proj) return null;
  if (typeof proj === 'string') {
    const keys = proj.trim().split(/\s+/).filter(Boolean);
    if (!keys.length) return null;
    const set = new Set(['_id']);
    for (const k of keys) {
      if (k === '-_id') set.delete('_id');
      else if (!k.startsWith('-')) set.add(k);
    }
    return set;
  }
  if (typeof proj === 'object') {
    const entries = Object.entries(proj);
    if (!entries.length) return null;
    const includes = entries.filter(([, v]) => v).map(([k]) => k);
    if (!includes.length) return null;
    const set = new Set(includes);
    if (proj._id !== 0) set.add('_id');
    return set;
  }
  return null;
}

function buildWhere(filter, fields, params) {
  if (!filter || typeof filter !== 'object' || Object.keys(filter).length === 0) {
    return 'TRUE';
  }
  const parts = [];
  for (const [key, val] of Object.entries(filter)) {
    if (key === '$or' && Array.isArray(val)) {
      if (!val.length) parts.push('FALSE');
      else parts.push('(' + val.map((sub) => buildWhere(sub, fields, params)).join(' OR ') + ')');
      continue;
    }
    if (key === '$and' && Array.isArray(val)) {
      if (!val.length) parts.push('TRUE');
      else parts.push('(' + val.map((sub) => buildWhere(sub, fields, params)).join(' AND ') + ')');
      continue;
    }
    const spec = fields[key];
    if (!spec) {
      throw new Error(`Unknown filter field "${key}"`);
    }
    const col = quoteId(spec.col);
    if (val === null) {
      parts.push(`${col} IS NULL`);
      continue;
    }
    if (val && typeof val === 'object' && !(val instanceof Date) && !(val instanceof RegExp)) {
      const ops = Object.entries(val);
      for (const [op, opVal] of ops) {
        if (op === '$options') continue;
        if (op === '$ne') {
          if (opVal === null) parts.push(`${col} IS NOT NULL`);
          else {
            params.push(toSqlValue(spec, opVal));
            parts.push(`${col} IS DISTINCT FROM $${params.length}`);
          }
        } else if (op === '$gt' || op === '$gte' || op === '$lt' || op === '$lte') {
          const sqlOp = { $gt: '>', $gte: '>=', $lt: '<', $lte: '<=' }[op];
          params.push(toSqlValue(spec, opVal));
          parts.push(`${col} ${sqlOp} $${params.length}`);
        } else if (op === '$in') {
          const arr = Array.isArray(opVal) ? opVal : [];
          if (!arr.length) parts.push('FALSE');
          else {
            params.push(arr.map((x) => toSqlValue(spec, x)));
            parts.push(`${col} = ANY($${params.length})`);
          }
        } else if (op === '$nin') {
          const arr = Array.isArray(opVal) ? opVal : [];
          if (!arr.length) parts.push('TRUE');
          else {
            params.push(arr.map((x) => toSqlValue(spec, x)));
            parts.push(`(${col} IS NULL OR NOT (${col} = ANY($${params.length})))`);
          }
        } else if (op === '$regex') {
          const isCaseInsensitive = val.$options?.includes('i') || (opVal instanceof RegExp && opVal.ignoreCase);
          const pattern = opVal instanceof RegExp ? opVal.source : String(opVal);
          params.push(pattern);
          parts.push(`${col} ${isCaseInsensitive ? '~*' : '~'} $${params.length}`);
        } else {
          throw new Error(`Unsupported operator "${op}" on field "${key}"`);
        }
      }
      continue;
    }
    if (val instanceof RegExp) {
      params.push(val.source);
      parts.push(`${col} ${val.ignoreCase ? '~*' : '~'} $${params.length}`);
      continue;
    }
    params.push(toSqlValue(spec, val));
    parts.push(`${col} = $${params.length}`);
  }
  return parts.length ? parts.join(' AND ') : 'TRUE';
}

function buildOrderBy(sortSpec, fields) {
  if (!sortSpec || typeof sortSpec !== 'object') return '';
  const clauses = [];
  for (const [key, dir] of Object.entries(sortSpec)) {
    const spec = fields[key];
    if (!spec) continue;
    clauses.push(`${quoteId(spec.col)} ${Number(dir) < 0 ? 'DESC' : 'ASC'}`);
  }
  return clauses.length ? `ORDER BY ${clauses.join(', ')}` : '';
}

class PgQuery {
  constructor(executor) {
    this._executor = executor;
    this._sort = null;
    this._limit = null;
    this._projection = null;
    this._lean = false;
  }
  sort(s) { this._sort = s; return this; }
  limit(n) { this._limit = Number(n); return this; }
  select(p) { this._projection = p; return this; }
  lean() { this._lean = true; return this; }
  then(resolve, reject) {
    return this._executor({
      sort: this._sort,
      limit: this._limit,
      projection: this._projection,
      lean: this._lean
    }).then(resolve, reject);
  }
  catch(reject) {
    return this.then(undefined, reject);
  }
}

export function createPgModel({ table, fields, timestamps = true, conflictTargets = [] }) {
  const allFields = {
    _id: { col: '_id', type: 'text' },
    ...fields,
    ...(timestamps ? {
      createdAt: { col: 'created_at', type: 'date' },
      updatedAt: { col: 'updated_at', type: 'date' }
    } : {})
  };

  function rowToObj(row, projection) {
    if (!row) return null;
    const projSet = parseProjection(projection);
    const out = {};
    for (const [jsKey, spec] of Object.entries(allFields)) {
      if (projSet && !projSet.has(jsKey)) continue;
      if (Object.prototype.hasOwnProperty.call(row, spec.col)) {
        out[jsKey] = fromSqlValue(spec, row[spec.col]);
      }
    }
    return out;
  }

  function attachSave(doc) {
    if (!doc) return null;
    Object.defineProperty(doc, 'save', {
      enumerable: false,
      configurable: true,
      value: async function save() {
        const sets = [];
        const params = [];
        for (const [jsKey, spec] of Object.entries(fields)) {
          if (Object.prototype.hasOwnProperty.call(doc, jsKey)) {
            params.push(toSqlValue(spec, doc[jsKey]));
            sets.push(`${quoteId(spec.col)} = $${params.length}`);
          }
        }
        if (timestamps) {
          sets.push(`${quoteId('updated_at')} = NOW()`);
        }
        params.push(doc._id);
        const sql = `UPDATE ${quoteId(table)} SET ${sets.join(', ')} WHERE "_id" = $${params.length} RETURNING *`;
        const res = await query(sql, params);
        const updated = rowToObj(res.rows[0]);
        if (updated) Object.assign(doc, updated);
        return doc;
      }
    });
    return doc;
  }

  function prepareInsertDoc(data) {
    const cols = [];
    const vals = [];
    if (data._id !== undefined && data._id !== null) {
      cols.push('"_id"');
      vals.push(String(data._id));
    }
    for (const [jsKey, spec] of Object.entries(fields)) {
      let raw = data[jsKey];
      if (raw === undefined) {
        if (Object.prototype.hasOwnProperty.call(spec, 'default')) raw = defaultFor(spec);
        else if (spec.required) throw new Error(`${table}.${jsKey} is required`);
        else continue;
      }
      cols.push(quoteId(spec.col));
      vals.push(toSqlValue(spec, raw));
    }
    return { cols, vals };
  }

  function find(filter = {}, projection = null) {
    return new PgQuery(async ({ sort, limit, projection: selProj, lean }) => {
      const params = [];
      const where = buildWhere(filter, allFields, params);
      const order = buildOrderBy(sort, allFields);
      const lim = limit && Number.isFinite(limit) ? `LIMIT ${Math.max(0, Math.floor(limit))}` : '';
      const sql = `SELECT * FROM ${quoteId(table)} WHERE ${where} ${order} ${lim}`;
      const res = await query(sql, params);
      const proj = selProj || projection;
      const rows = res.rows.map((r) => rowToObj(r, proj));
      return lean ? rows : rows.map(attachSave);
    });
  }

  function findOne(filter = {}, projection = null) {
    return new PgQuery(async ({ sort, projection: selProj, lean }) => {
      const params = [];
      const where = buildWhere(filter, allFields, params);
      const order = buildOrderBy(sort, allFields);
      const sql = `SELECT * FROM ${quoteId(table)} WHERE ${where} ${order} LIMIT 1`;
      const res = await query(sql, params);
      const obj = rowToObj(res.rows[0], selProj || projection);
      return lean ? obj : attachSave(obj);
    });
  }

  function findById(id, projection = null) {
    if (id === undefined || id === null || id === '') {
      return new PgQuery(async () => null);
    }
    return findOne({ _id: String(id) }, projection);
  }

  function findByIdAndUpdate(id, update, _opts = {}) {
    return new PgQuery(async ({ lean }) => {
      if (id === undefined || id === null || id === '') return null;
      const $set = update?.$set || update || {};
      const sets = [];
      const params = [];
      for (const [jsKey, val] of Object.entries($set)) {
        const spec = fields[jsKey];
        if (!spec) continue;
        params.push(toSqlValue(spec, val));
        sets.push(`${quoteId(spec.col)} = $${params.length}`);
      }
      if (timestamps) sets.push(`${quoteId('updated_at')} = NOW()`);
      if (!sets.length) return null;
      params.push(String(id));
      const sql = `UPDATE ${quoteId(table)} SET ${sets.join(', ')} WHERE "_id" = $${params.length} RETURNING *`;
      const res = await query(sql, params);
      const obj = rowToObj(res.rows[0]);
      return lean ? obj : attachSave(obj);
    });
  }

  async function create(data) {
    const { cols, vals } = prepareInsertDoc(data || {});
    const placeholders = vals.map((_, i) => `$${i + 1}`);
    const sql = `INSERT INTO ${quoteId(table)} (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`;
    const res = await query(sql, vals);
    return attachSave(rowToObj(res.rows[0]));
  }

  async function insertMany(docs) {
    if (!docs || !docs.length) return [];
    const colKeys = ['_id', ...Object.keys(fields)];
    const cols = colKeys.map((k) => quoteId(allFields[k].col));
    const vals = [];
    const rowPlaceholders = [];
    for (const data of docs) {
      const rowPh = [];
      for (const jsKey of colKeys) {
        if (jsKey === '_id') {
          if (data._id !== undefined && data._id !== null) {
            vals.push(String(data._id));
            rowPh.push(`$${vals.length}`);
          } else {
            rowPh.push('gen_random_uuid()::text');
          }
          continue;
        }
        const spec = fields[jsKey];
        let raw = data[jsKey];
        if (raw === undefined) {
          if (Object.prototype.hasOwnProperty.call(spec, 'default')) raw = defaultFor(spec);
          else if (spec.required) throw new Error(`${table}.${jsKey} is required`);
          else { rowPh.push('NULL'); continue; }
        }
        vals.push(toSqlValue(spec, raw));
        rowPh.push(`$${vals.length}`);
      }
      rowPlaceholders.push(`(${rowPh.join(', ')})`);
    }
    const sql = `INSERT INTO ${quoteId(table)} (${cols.join(', ')}) VALUES ${rowPlaceholders.join(', ')} RETURNING *`;
    const res = await query(sql, vals);
    return res.rows.map((r) => attachSave(rowToObj(r)));
  }

  async function countDocuments(filter = {}) {
    const params = [];
    const where = buildWhere(filter, allFields, params);
    const sql = `SELECT COUNT(*)::int AS c FROM ${quoteId(table)} WHERE ${where}`;
    const res = await query(sql, params);
    return res.rows[0]?.c || 0;
  }

  async function distinct(jsKey, filter = {}) {
    const spec = allFields[jsKey];
    if (!spec) throw new Error(`Unknown distinct field "${jsKey}"`);
    const params = [];
    const where = buildWhere(filter, allFields, params);
    const col = quoteId(spec.col);
    const sql = `SELECT DISTINCT ${col} AS v FROM ${quoteId(table)} WHERE ${where} AND ${col} IS NOT NULL`;
    const res = await query(sql, params);
    return res.rows.map((r) => fromSqlValue(spec, r.v));
  }

  async function deleteMany(filter = {}) {
    const params = [];
    const where = buildWhere(filter, allFields, params);
    const sql = `DELETE FROM ${quoteId(table)} WHERE ${where}`;
    const res = await query(sql, params);
    return { deletedCount: res.rowCount || 0 };
  }

  function splitSetFields(rawObj) {
    const direct = {};
    const nestedJson = {};
    for (const [k, v] of Object.entries(rawObj || {})) {
      if (k.includes('.')) {
        const [parent, ...rest] = k.split('.');
        const child = rest.join('.');
        if (fields[parent]?.type === 'jsonb') {
          if (!nestedJson[parent]) nestedJson[parent] = {};
          nestedJson[parent][child] = v;
        }
      } else if (fields[k]) {
        direct[k] = v;
      }
    }
    return { direct, nestedJson };
  }

  function findConflictTarget(filter) {
    const keys = new Set(Object.keys(filter || {}));
    for (const target of conflictTargets) {
      if (target.every((k) => keys.has(k))) return target;
    }
    return null;
  }

  async function updateOne(filter, update = {}, opts = {}) {
    const hasOps = Object.keys(update).some((k) => k.startsWith('$'));
    const rawSet = hasOps ? (update.$set || {}) : update;
    const rawSetOnInsert = hasOps ? (update.$setOnInsert || {}) : {};
    const { direct, nestedJson } = splitSetFields(rawSet);

    if (opts.upsert) {
      const target = findConflictTarget(filter);
      if (!target) {
        throw new Error(`Upsert on ${table} requires filter matching a unique constraint`);
      }
      // Build insert payload combining filter equality keys, $set, nestedJson, $setOnInsert
      const insertData = {};
      for (const k of target) insertData[k] = filter[k];
      Object.assign(insertData, rawSetOnInsert, direct);
      for (const [parent, patch] of Object.entries(nestedJson)) {
        insertData[parent] = { ...(insertData[parent] || {}), ...patch };
      }

      const { cols, vals } = prepareInsertDoc(insertData);
      const placeholders = vals.map((_, i) => `$${i + 1}`);
      const conflictCols = target.map((k) => quoteId(allFields[k].col)).join(', ');

      const updateClauses = [];
      for (const jsKey of Object.keys(direct)) {
        const col = quoteId(fields[jsKey].col);
        updateClauses.push(`${col} = EXCLUDED.${col}`);
      }
      for (const parent of Object.keys(nestedJson)) {
        const col = quoteId(fields[parent].col);
        updateClauses.push(`${col} = COALESCE(${quoteId(table)}.${col}, '{}'::jsonb) || EXCLUDED.${col}`);
      }
      if (updateClauses.length && timestamps) {
        updateClauses.push(`${quoteId('updated_at')} = NOW()`);
      }

      const onConflict = updateClauses.length
        ? `ON CONFLICT (${conflictCols}) DO UPDATE SET ${updateClauses.join(', ')}`
        : `ON CONFLICT (${conflictCols}) DO NOTHING`;

      const sql = `INSERT INTO ${quoteId(table)} (${cols.join(', ')}) VALUES (${placeholders.join(', ')}) ${onConflict}`;
      const res = await query(sql, vals);
      return { acknowledged: true, modifiedCount: res.rowCount || 0 };
    }

    const params = [];
    const sets = [];
    for (const [jsKey, val] of Object.entries(direct)) {
      const spec = fields[jsKey];
      params.push(toSqlValue(spec, val));
      sets.push(`${quoteId(spec.col)} = $${params.length}`);
    }
    for (const [parent, patch] of Object.entries(nestedJson)) {
      const spec = fields[parent];
      params.push(JSON.stringify(patch));
      const col = quoteId(spec.col);
      sets.push(`${col} = COALESCE(${col}, '{}'::jsonb) || $${params.length}::jsonb`);
    }
    if (timestamps) sets.push(`${quoteId('updated_at')} = NOW()`);
    if (!sets.length) return { acknowledged: true, modifiedCount: 0 };

    const where = buildWhere(filter, allFields, params);
    const sql = `UPDATE ${quoteId(table)} SET ${sets.join(', ')} WHERE "_id" IN (SELECT "_id" FROM ${quoteId(table)} WHERE ${where} LIMIT 1)`;
    const res = await query(sql, params);
    return { acknowledged: true, modifiedCount: res.rowCount || 0 };
  }

  return {
    table,
    fields: allFields,
    find,
    findOne,
    findById,
    findByIdAndUpdate,
    create,
    insertMany,
    updateOne,
    deleteMany,
    countDocuments,
    distinct
  };
}
