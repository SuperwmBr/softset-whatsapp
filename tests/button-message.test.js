import test from 'node:test';
import assert from 'node:assert/strict';
import { sendZapiResponse } from '../functions/wppconnect.js';

const setup = { server_api: 'https://example.test', app_key: 'session', ConnectionTokenAPI: 'secret', plano_ass_ok: true };
const payload = { phone: '123@g.us', isGroup: true, message: 'Oferta', options: { useTemplateButtons: true, buttons: [{ text: 'Abrir', url: 'https://example.com' }], title: 'Oferta' } };

test('envia o corpo com botão sem alterar os campos e preserva erro remoto', async () => {
  const original = globalThis.fetch;
  let call;
  globalThis.fetch = async (url, options) => { call = { url, options }; return new Response('falhou', { status: 503 }); };
  try {
    const result = await sendZapiResponse('123@g.us', JSON.stringify(payload), 'send-button-message', setup, {});
    assert.equal(call.url, 'https://example.test/api/session/send-message');
    assert.deepEqual(JSON.parse(call.options.body), payload);
    assert.equal(result.status, 503);
  } finally { globalThis.fetch = original; }
});

test('rejeita link inválido e bloqueia envio sem licença', async () => {
  const invalid = structuredClone(payload);
  invalid.options.buttons[0].url = 'javascript:alert(1)';
  assert.equal((await sendZapiResponse('', JSON.stringify(invalid), 'send-button-message', setup, {})).status, 400);
  assert.equal((await sendZapiResponse('', JSON.stringify(payload), 'send-button-message', { ...setup, plano_ass_ok: false }, {})).status, 403);
});
