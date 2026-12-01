import { canonicalPathFor, isIndexableRoute, publicPages, SITE_URL } from './routes';

export interface SitemapBlogPost {
    id: number | string;
    slug?: string | null;
    updated_at?: string | null;
}

function escapeXml(value: string) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

interface SitemapEntry {
    loc: string;
    lastmod?: string;
    changefreq?: string;
    priority?: string;
}

const routePriority: Record<string, { priority: string; changefreq: string }> = {
    '/': { priority: '1.0', changefreq: 'weekly' },
    '/pricing': { priority: '0.9', changefreq: 'monthly' },
    '/wedding-planning': { priority: '0.9', changefreq: 'monthly' },
    '/wedding-budget': { priority: '0.9', changefreq: 'monthly' },
    '/product/marketplace': { priority: '0.8', changefreq: 'weekly' },
    '/resources/blog': { priority: '0.8', changefreq: 'weekly' },
    '/about': { priority: '0.6', changefreq: 'monthly' },
    '/contact': { priority: '0.6', changefreq: 'yearly' },
};

function routeHints(pathname: string): { priority: string; changefreq: string } {
    const exact = routePriority[pathname];
    if (exact) return exact;
    if (pathname.startsWith('/wedding-') || pathname.includes('traditional-wedding') || pathname.includes('nigerian-wedding'))
        return { priority: '0.8', changefreq: 'monthly' };
    if (pathname.startsWith('/solutions/') || pathname.startsWith('/product/'))
        return { priority: '0.7', changefreq: 'monthly' };
    if (pathname.includes('pricing'))
        return { priority: '0.7', changefreq: 'monthly' };
    if (pathname.startsWith('/resources/'))
        return { priority: '0.6', changefreq: 'monthly' };
    return { priority: '0.5', changefreq: 'monthly' };
}

export function buildSitemapXml(posts: SitemapBlogPost[]) {
    const today = new Date().toISOString().slice(0, 10);
    const entries: SitemapEntry[] = [];

    for (const pathname of Object.keys(publicPages)) {
        if (!isIndexableRoute(pathname)) continue;
        const hints = routeHints(pathname);
        entries.push({
            loc: escapeXml(new URL(canonicalPathFor(pathname), SITE_URL).toString()),
            lastmod: today,
            changefreq: hints.changefreq,
            priority: hints.priority,
        });
    }

    for (const post of posts) {
        const slug = post.slug?.trim() || String(post.id);
        const lastmod = post.updated_at && !Number.isNaN(Date.parse(post.updated_at))
            ? new Date(post.updated_at).toISOString().slice(0, 10)
            : today;
        entries.push({
            loc: escapeXml(new URL(canonicalPathFor(`/resources/blog/${encodeURIComponent(slug)}`), SITE_URL).toString()),
            lastmod,
            changefreq: 'weekly',
            priority: '0.7',
        });
    }

    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...entries.map((e) => [
            '  <url>',
            `    <loc>${e.loc}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : '',
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : '',
            e.priority ? `    <priority>${e.priority}</priority>` : '',
            '  </url>',
        ].filter(Boolean).join('\n')),
        '</urlset>',
    ].join('\n');
}
