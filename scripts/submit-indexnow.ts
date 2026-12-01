import { publicPages, isIndexableRoute, SITE_URL, canonicalPathFor } from '../src/seo/routes';

const INDEXNOW_KEY = '4a83a36a14669f26c6013320e11245d0';

const urls = Object.keys(publicPages)
    .filter(isIndexableRoute)
    .map(p => new URL(canonicalPathFor(p), SITE_URL).toString());

const payload = {
    host: 'ariyahq.com',
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList: urls,
};

try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload),
    });
    console.log(`IndexNow: submitted ${urls.length} URLs → ${res.status} ${res.statusText}`);
} catch (err) {
    console.warn('IndexNow submission failed (non-fatal):', err);
}
