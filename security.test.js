const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const access = require('./access');

test('an operator credential and secure production origin are required', () => {
  assert.throws(() => access({}));
  assert.throws(() => access({ AGENCY_ORIGIN: 'http://localhost', NODE_ENV: 'production',
    AGENCY_ADMIN_PASSWORD: 'x'.repeat(32) }));
});

test('authenticated API and static assets, same-origin writes and strict inputs', async t => {
  delete process.env.DATABASE_URL;
  delete process.env.DB_HOST;
  process.env.DB_PATH = ':memory:';
  process.env.NODE_ENV = 'test';
  const password = require('node:crypto').randomBytes(32).toString('hex');
  process.env.AGENCY_ADMIN_PASSWORD = password;
  const server = require('node:http').createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = process.env.AGENCY_ORIGIN = 'http://127.0.0.1:' + server.address().port;
  server.on('request', require('./server'));
  await require('./db').init();
  const auth = { authorization: 'Basic ' + Buffer.from('admin:' + password).toString('base64') };
  const headers = { ...auth, origin, 'x-agency-request': '1', 'content-type': 'application/json' };
  const check = async (path, code, options) => {
    const res = await fetch(origin + path, options);
    assert.equal(res.status, code, path);
    assert.equal(res.headers.get('access-control-allow-origin'), null);
    await res.arrayBuffer();
  };
  await check('/healthz', 204);
  await check('/', 401);
  await check('/api/users', 401);
  await check('/api/users', 401, { headers: {authorization:'Basic eDp5'} });
  await check('/', 200, {headers:auth});
  await check('/api/users', 200, {headers:auth});
  await check('/api/users/1', 403, {method:'DELETE',headers:auth});
  await check('/api/users/1', 403, {method:'DELETE',headers:{...headers,origin:'https://other.invalid'}});
  await check('/api/users/1', 401, {method:'DELETE',headers:{...headers,authorization:''}});
  await check('/api/seed', 404, {method:'POST',headers});
  await check('/api/tasks/1', 400, {method:'PUT',headers,body:JSON.stringify({status:'unexpected'})});
  await check('/api/users', 415, {method:'POST',headers:{...headers,'content-encoding':'gzip'},body:'{}'});
  await check('/api/users', 201, {method:'POST',headers,body:JSON.stringify({name:'Test',email:'test@example.invalid'})});
});

test('stored values cannot control task markup', () => {
  const context = { window:{} };
  vm.runInNewContext(fs.readFileSync('public/js/components.js','utf8'),context);
  const c = context.window.Components;
  const result = c.renderTaskItem({id:1,status:'<unexpected>',creator_name:'<name>'},'ADMIN');
  assert.doesNotMatch(result, /<unexpected>|<name>/);
  assert.match(result,/UNKNOWN/);
  assert.match(c.statusBadge('IN_PROGRESS'),/badge-in-progress/);
});
