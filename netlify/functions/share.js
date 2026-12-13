var { getStore } = require('@netlify/blobs');

function getShareStore() {
  var siteID = process.env.BLOBS_SITE_ID || process.env.SITE_ID;
  var token = process.env.BLOBS_TOKEN;
  if (siteID && token) {
    return getStore({ name: 'vinyl-crate-share', siteID: siteID, token: token });
  }
  return getStore('vinyl-crate-share');
}

function randomCode() {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var code = '';
  for (var i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

exports.handler = async function (event) {
  var store;
  try {
    store = getShareStore();
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Blobs setup error: ' + e.message }) };
  }

  try {
    if (event.httpMethod === 'GET') {
      var code = event.queryStringParameters && event.queryStringParameters.code;
      if (!code) {
        return { statusCode: 400, body: JSON.stringify({ error: 'Missing code' }) };
      }
      code = code.toUpperCase().trim();
      var data = await store.get(code, { type: 'json' });
      if (!data) {
        return { statusCode: 404, body: JSON.stringify({ error: 'Share link not found' }) };
      }
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      };
    }

    if (event.httpMethod === 'POST') {
      var body;
      try {
        body = JSON.parse(event.body || '{}');
      } catch (e) {
        return { statusCode: 400, body: JSON.stringify({ error: 'Bad JSON' }) };
      }
      var postCode = body.code ? String(body.code).toUpperCase().trim() : randomCode();
      var payload = {
        ownerName: typeof body.ownerName === 'string' ? body.ownerName.slice(0, 60) : '',
        wishlist: Array.isArray(body.wishlist) ? body.wishlist.map(function (item) {
          return {
            artist: item.artist || '',
            title: item.title || '',
            cover: item.cover || '',
            coverFallback: item.coverFallback || '',
            price: item.price || '',
            discogsId: item.discogsId || null
          };
        }) : [],
        updatedAt: new Date().toISOString()
      };
      await store.setJSON(postCode, payload);
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: postCode, updatedAt: payload.updatedAt })
      };
    }

    return { statusCode: 405, body: 'Method not allowed' };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Store operation failed: ' + e.message }) };
  }
};
