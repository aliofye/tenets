import { expect, it } from 'bun:test';
import { builtSql } from './injection';

it.each([
  'db.query(`SELECT * FROM users WHERE id = ${id}`)',
  "db.execute('DELETE FROM users WHERE id = ' + id)",
  'sql.raw(`${column} DESC`)',
  'db.query(\n  `\n  UPDATE users SET name = ${name}`)',
  'pool.query<User>(`SELECT * FROM users WHERE id = ${id}`)',
  'db.query<User, [string]>(`SELECT * FROM users WHERE id = ${id}`)',
  'db.query({ text: `SELECT * FROM users WHERE id = ${id}` })',
  'db.query({ text: `SELECT * FROM users WHERE id = ${id}`, values })',
  String.raw`db.query('SELECT * FROM users WHERE name = \'' + name + '\'')`,
])('%s builds SQL from values', (source) => {
  expect(builtSql(source)).toEqual([1]);
});

it.each([
  'db.query(`SELECT * FROM users WHERE id = ?`, [id])',
  'db.execute(sql`SELECT * FROM users WHERE id = ${id}`)',
  "db.query('SELECT * FROM users ' + 'WHERE id = ?', [id])",
  "db.query(`SELECT * FROM users WHERE id IN (${ids.map(() => '?').join(',')})`, ids)",
  'db.query(`SELECT * FROM users WHERE id IN (${placeholders})`, ids)',
  'db.query(`SELECT * FROM ${TABLE}`)',
  "db.query({ text: 'SELECT * FROM users WHERE id = $1', values: [id] })",
  '// db.query(`SELECT * FROM users WHERE id = ${id}`)',
  'cache.get(`orders/${id}`)',
  'pattern.exec(`create ${name}`.slice(2))',
])('%s does not', (source) => {
  expect(builtSql(source)).toEqual([]);
});
