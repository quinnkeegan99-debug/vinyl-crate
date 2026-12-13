// Fetches an image server-side and re-serves it, so browser-side hotlink
// protection on sources like Discogs' CDN can't block the <img> tag.
// Uses Node's built-in https module (not the fetch API) so it works
// regardless of the exact Node runtime Netlify assigns.
var https = require('https');
var { URL } = require('url');

function getWithRedirect(url, redirectsLeft, callback) {
  var req = https.get(url, {
    headers: {
      'User-Agent': 'MilkCrateApp/1.0 (+personal vinyl catalog app)',
      'Accept': 'image/*'
    }
  }, function (res) {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
      res.resume();
      var nextUrl;
      try {
        nextUrl = new URL(res.headers.location, url).toString();
      } catch (e) {
        callback(new Error('Bad redirect location'));
        return;
      }
      getWithRedirect(nextUrl, redirectsLeft - 1, callback);
      return;
    }
    callback(null, res);
  });
  req.on('error', function (e) {
    callback(e);
  });
  req.setTimeout(10000, function () {
    req.destroy(new Error('Upstream request timed out'));
  });
}

exports.handler = async function (event) {
  var raw = event.queryStringParameters && event.queryStringParameters.url;
  if (!raw) {
    return { statusCode: 400, body: 'Missing url parameter' };
  }

  var target;
  try {
    target = new URL(raw);
  } catch (e) {
    return { statusCode: 400, body: 'Invalid url' };
  }

  var host = target.hostname.toLowerCase();
  var allowed =
    host.endsWith('.discogs.com') ||
    host === 'discogs.com' ||
    host.endsWith('.mzstatic.com');

  if (!allowed) {
    return { statusCode: 403, body: 'Host not allowed: ' + host };
  }

  return new Promise(function (resolve) {
    getWithRedirect(target.toString(), 3, function (err, res) {
      if (err) {
        resolve({ statusCode: 502, body: 'Proxy fetch failed: ' + err.message });
        return;
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        resolve({ statusCode: res.statusCode, body: 'Upstream error ' + res.statusCode });
        return;
      }
      var chunks = [];
      res.on('data', function (c) { chunks.push(c); });
      res.on('end', function () {
        var buffer = Buffer.concat(chunks);
        resolve({
          statusCode: 200,
          headers: {
            'Content-Type': res.headers['content-type'] || 'image/jpeg',
            'Cache-Control': 'public, max-age=604800, immutable'
          },
          body: buffer.toString('base64'),
          isBase64Encoded: true
        });
      });
      res.on('error', function (e) {
        resolve({ statusCode: 502, body: 'Stream error: ' + e.message });
      });
    });
  });
};
