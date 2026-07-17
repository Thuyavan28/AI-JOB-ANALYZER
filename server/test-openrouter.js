require('dotenv').config();
const keys = [
  process.env.OPENROUTER_API_KEY_1,
  process.env.OPENROUTER_API_KEY_2,
  process.env.OPENROUTER_API_KEY_3
].filter(Boolean);

console.log('Keys loaded:', keys.length);

async function test(key, i) {
  const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'nvidia/nemotron-3-super-120b-a12b:free',
      messages: [{ role: 'user', content: 'Say hello in 3 words only' }],
      max_tokens: 20
    })
  });
  const d = await r.json();
  const t = d?.choices?.[0]?.message?.content;
  if (t) console.log('Key[' + i + '] OK:', t.trim().slice(0, 60));
  else console.log('Key[' + i + '] ERR:', (d?.error?.message || JSON.stringify(d?.error) || 'unknown').slice(0, 100));
}

(async () => {
  for (let i = 0; i < keys.length; i++) {
    await test(keys[i], i + 1);
    await new Promise(r => setTimeout(r, 500));
  }
})();
