import fs from 'node:fs/promises';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';
import {
    canonicalPathFor,
    isIndexableRoute,
    publicPages,
    SITE_URL,
} from '../src/seo/routes';
import { prerenderPageHtml } from '../src/seo/prerender';
import { faqs } from '../src/pages/resources/FAQPage';
import { weddingPlanningFaqs } from '../src/seo/wedding-planning-content';
import { weddingWebsiteFaqs } from '../src/seo/wedding-website-content';
import { weddingBudgetFaqs } from '../src/seo/wedding-budget-content';
import {
    invitationCardsGuide, giftRegistryGuide, wishlistGuide,
    ticketingGuide, registrationGuide,
} from '../src/seo/commercial-guides-content';
import {
    yorubaWeddingGuide, igboWeddingGuide, hausaWeddingGuide,
    nigerianEngagementListGuide,
} from '../src/seo/traditional-wedding-guides-content';
import { eventFeaturePages } from '../src/seo/event-feature-pages-content';
import { pricingPages } from '../src/seo/pricing-pages-content';
import {
    publicWeddingSeoPosts,
    publicEventManagementSeoPosts,
} from '../src/data/publicWeddingBlogPosts';
import ariyaJournalPosts from '../src/data/ariyaJournal.json';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const distDir = path.join(projectRoot, 'dist');
const template = await fs.readFile(path.join(distDir, 'index.html'), 'utf8');
const vite = await createServer({
    appType: 'custom',
    server: { middlewareMode: true },
    ssr: { noExternal: ['react-helmet-async'] },
});

async function renderRoute(pathname: string) {
    const { AppContent } = await vite.ssrLoadModule('/src/App.tsx');
    return new Promise<string>((resolve, reject) => {
        const output = new PassThrough();
        const chunks: Buffer[] = [];
        const renderErrors: unknown[] = [];

        output.on('data', chunk => chunks.push(Buffer.from(chunk)));
        output.on('error', reject);
        output.on('end', () => {
            if (renderErrors.length > 0) {
                reject(new Error(`Failed to server-render ${pathname}`, { cause: renderErrors[0] }));
                return;
            }
            resolve(Buffer.concat(chunks).toString('utf8'));
        });

        let didPipe = false;
        const stream = renderToPipeableStream(
            React.createElement(
                MemoryRouter,
                { initialEntries: [pathname] },
                React.createElement(AppContent),
            ),
            {
                onAllReady() {
                    if (didPipe) return;
                    didPipe = true;
                    stream.pipe(output);
                },
                onShellError(error) {
                    reject(error);
                },
                onError(error) {
                    renderErrors.push(error);
                },
            },
        );
    });
}

function articleSchema(
    pathname: string,
    title: string,
    description: string,
    image: string,
    dateModified?: string,
) {
    const url = new URL(canonicalPathFor(pathname), SITE_URL).toString();
    return {
        '@type': 'Article',
        headline: title,
        description,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        url,
        image: new URL(image, SITE_URL).toString(),
        author: { '@type': 'Organization', name: 'ÀRIYÁ', url: SITE_URL },
        publisher: { '@type': 'Organization', name: 'ÀRIYÁ', url: SITE_URL },
        ...(dateModified ? { dateModified } : {}),
    };
}

const pageDates: Record<string, string> = {};
for (const g of [invitationCardsGuide, giftRegistryGuide, wishlistGuide, ticketingGuide, registrationGuide]) {
    if (g.lastUpdated) pageDates[g.path] = '2026-11-01';
}
for (const g of [yorubaWeddingGuide, igboWeddingGuide, hausaWeddingGuide, nigerianEngagementListGuide]) {
    if (g.lastUpdated) pageDates[g.path] = '2026-11-01';
}
for (const [p, c] of Object.entries(eventFeaturePages)) {
    if (c.lastUpdated) pageDates[p] = '2026-11-01';
}
for (const [p, c] of Object.entries(pricingPages)) {
    if (c.lastUpdated) pageDates[p] = '2026-11-01';
}

const sectionLabels: Record<string, { name: string; item: string }> = {
    '/product/': { name: 'Product', item: `${SITE_URL}/` },
    '/solutions/': { name: 'Solutions', item: `${SITE_URL}/` },
    '/resources/': { name: 'Resources', item: `${SITE_URL}/resources/guides` },
    '/legal/': { name: 'Legal', item: `${SITE_URL}/legal/privacy` },
};

function defaultBreadcrumb(pathname: string, title: string) {
    if (pathname === '/') return undefined;
    const section = Object.entries(sectionLabels).find(([prefix]) => pathname.startsWith(prefix));
    const items: { '@type': string; position: number; name: string; item: string }[] = [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    ];
    if (section) {
        items.push({ '@type': 'ListItem', position: 2, name: section[1].name, item: section[1].item });
        items.push({ '@type': 'ListItem', position: 3, name: title, item: new URL(canonicalPathFor(pathname), SITE_URL).toString() });
    } else {
        items.push({ '@type': 'ListItem', position: 2, name: title, item: new URL(canonicalPathFor(pathname), SITE_URL).toString() });
    }
    return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items };
}

const articleImages: Record<string, string> = {
    '/wedding-planning': '/images/nigerian-events/yoruba-traditional-couple.jpg',
    '/wedding-budget': '/images/nigerian-events/event-planner.jpg',
    '/wedding-vendors-nigeria': '/images/nigerian-events/florist-at-work.jpg',
    '/wedding-venues-nigeria': '/images/nigerian-events/wedding-couple-venue.jpg',
    '/wedding-checklist-timeline': '/images/nigerian-events/wedding-couple-walking.jpg',
    '/aso-ebi-in-nigeria': '/images/nigerian-events/pink-gele-celebration.jpg',
    '/wedding-invitation-cards-nigeria': '/images/nigerian-events/women-celebrating.jpg',
    '/wedding-gift-registry-nigeria': '/images/nigerian-events/traditional-couple-reception.jpg',
    '/wedding-wishlist': '/images/nigerian-events/wedding-couple-reception.jpg',
    '/wedding-website': '/images/nigerian-events/wedding-couple-embrace.jpg',
    '/digital-wedding-invitations': '/images/nigerian-events/joyful-pink-gele-dance.jpg',
    '/wedding-rsvp-guest-management': '/images/nigerian-events/men-celebrating.jpg',
    '/nigerian-traditional-wedding': '/images/nigerian-events/yoruba-traditional-couple.jpg',
    '/yoruba-traditional-wedding': '/images/nigerian-events/yoruba-traditional-couple.jpg',
    '/igbo-traditional-wedding': '/images/nigerian-events/traditional-couple-reception.jpg',
    '/hausa-traditional-wedding': '/images/nigerian-events/wedding-couple-embrace.jpg',
    '/nigerian-wedding-engagement-list': '/images/nigerian-events/women-celebrating.jpg',
    '/event-ticketing-nigeria': '/images/nigerian-events/event-planner.jpg',
    '/event-registration-nigeria': '/images/nigerian-events/men-celebrating.jpg',
    '/bulk-sms-for-events': '/images/nigerian-events/event-planner.jpg',
    '/bulk-email-for-events': '/images/nigerian-events/event-planner.jpg',
    '/qr-code-guest-passes': '/images/nigerian-events/men-celebrating.jpg',
};

type FaqEntry = { question: string; answer: string };
const pageFaqs: Record<string, FaqEntry[]> = {
    '/wedding-planning': weddingPlanningFaqs,
    '/wedding-website': weddingWebsiteFaqs,
    '/wedding-budget': weddingBudgetFaqs,
    ...[invitationCardsGuide, giftRegistryGuide, wishlistGuide, ticketingGuide, registrationGuide]
        .reduce((m, g) => ({ ...m, [g.path]: g.faqs }), {} as Record<string, FaqEntry[]>),
    ...[yorubaWeddingGuide, igboWeddingGuide, hausaWeddingGuide, nigerianEngagementListGuide]
        .reduce((m, g) => ({ ...m, [g.path]: g.faqs }), {} as Record<string, FaqEntry[]>),
    ...Object.fromEntries(
        Object.entries(eventFeaturePages).map(([p, c]) => [p, c.faqs]),
    ),
    ...Object.fromEntries(
        Object.entries(pricingPages).map(([p, c]) => [p, c.faqs]),
    ),
};

const pageHowTo: Record<string, { name: string; steps: { name: string; text: string }[] }> = {};
for (const [p, content] of Object.entries(eventFeaturePages)) {
    const stepsSection = content.sections.find(s => s.type === 'steps');
    if (stepsSection && stepsSection.type === 'steps') {
        pageHowTo[p] = {
            name: stepsSection.title,
            steps: stepsSection.items.map(s => ({ name: s.title, text: s.description })),
        };
    }
}

function howToSchema(data: { name: string; steps: { name: string; text: string }[] }) {
    return {
        '@type': 'HowTo',
        name: data.name,
        step: data.steps.map((s, i) => ({
            '@type': 'HowToStep',
            position: i + 1,
            name: s.name,
            text: s.text,
        })),
    };
}

function faqSchema(items: FaqEntry[]) {
    return {
        '@type': 'FAQPage',
        mainEntity: items.map(({ question, answer }) => ({
            '@type': 'Question',
            name: question,
            acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
    };
}

try {
for (const [pathname, metadata] of Object.entries(publicPages)) {
    if (!isIndexableRoute(pathname)) continue;
    const outputPath = pathname === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, pathname.slice(1), 'index.html');
    let structuredData: Record<string, unknown> | undefined = pathname === '/resources/faq'
        ? {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.flatMap(section => section.questions.map(question => ({
                '@type': 'Question',
                name: question.q,
                acceptedAnswer: { '@type': 'Answer', text: question.a },
            }))),
        }
        : pathname === '/digital-wedding-invitations'
            ? {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Digital Wedding Invitations', item: 'https://ariyahq.com/digital-wedding-invitations' },
                ],
            }
        : pathname === '/wedding-rsvp-guest-management'
            ? {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Wedding RSVP and Guest Management', item: 'https://ariyahq.com/wedding-rsvp-guest-management' },
                ],
            }
        : pathname === '/wedding-vendors-nigeria'
            ? {
                '@context': 'https://schema.org',
                '@graph': [
                    {
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                            { '@type': 'ListItem', position: 2, name: 'Wedding Vendors in Nigeria', item: 'https://ariyahq.com/wedding-vendors-nigeria' },
                        ],
                    },
                    articleSchema(
                        pathname,
                        metadata.title,
                        metadata.description,
                        '/images/nigerian-events/event-planner.jpg',
                        pageDates[pathname],
                    ),
                ],
            }
        : pathname === '/wedding-venues-nigeria'
            ? {
                '@context': 'https://schema.org',
                '@graph': [
                    {
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
                            { '@type': 'ListItem', position: 2, name: 'Wedding Venues in Nigeria', item: `${SITE_URL}/wedding-venues-nigeria` },
                        ],
                    },
                    articleSchema(
                        pathname,
                        metadata.title,
                        metadata.description,
                        articleImages[pathname],
                        pageDates[pathname],
                    ),
                ],
            }
        : pathname === '/wedding-checklist-timeline'
            ? {
                '@context': 'https://schema.org',
                '@graph': [
                    {
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                            { '@type': 'ListItem', position: 2, name: 'Wedding Checklist and Timeline', item: 'https://ariyahq.com/wedding-checklist-timeline' },
                        ],
                    },
                    articleSchema(
                        pathname,
                        metadata.title,
                        metadata.description,
                        '/images/nigerian-events/wedding-couple-walking.jpg',
                        pageDates[pathname],
                    ),
                ],
            }
        : pathname === '/aso-ebi-in-nigeria'
            ? {
                '@context': 'https://schema.org',
                '@graph': [
                    {
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                            { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                            { '@type': 'ListItem', position: 2, name: 'Nigerian Wedding Guides', item: 'https://ariyahq.com/nigerian-traditional-wedding' },
                            { '@type': 'ListItem', position: 3, name: 'Aso-Ebi in Nigeria', item: 'https://ariyahq.com/aso-ebi-in-nigeria' },
                        ],
                    },
                    articleSchema(
                        pathname,
                        metadata.title,
                        metadata.description,
                        '/images/nigerian-events/pink-gele-celebration.jpg',
                        pageDates[pathname],
                    ),
                ],
            }
        : pathname === '/nigerian-traditional-wedding'
            ? {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Nigerian Traditional Wedding', item: 'https://ariyahq.com/nigerian-traditional-wedding' },
                ],
            }
        : pathname === '/yoruba-traditional-wedding'
            ? {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Nigerian Traditional Wedding', item: 'https://ariyahq.com/nigerian-traditional-wedding' },
                    { '@type': 'ListItem', position: 3, name: 'Yoruba Traditional Wedding', item: 'https://ariyahq.com/yoruba-traditional-wedding' },
                ],
            }
        : pathname === '/igbo-traditional-wedding'
            ? {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Nigerian Traditional Wedding', item: 'https://ariyahq.com/nigerian-traditional-wedding' },
                    { '@type': 'ListItem', position: 3, name: 'Igbo Traditional Wedding', item: 'https://ariyahq.com/igbo-traditional-wedding' },
                ],
            }
        : pathname === '/hausa-traditional-wedding'
            ? {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Nigerian Traditional Wedding', item: 'https://ariyahq.com/nigerian-traditional-wedding' },
                    { '@type': 'ListItem', position: 3, name: 'Hausa Traditional Wedding', item: 'https://ariyahq.com/hausa-traditional-wedding' },
                ],
            }
        : pathname === '/nigerian-wedding-engagement-list'
            ? {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://ariyahq.com/' },
                    { '@type': 'ListItem', position: 2, name: 'Nigerian Traditional Wedding', item: 'https://ariyahq.com/nigerian-traditional-wedding' },
                    { '@type': 'ListItem', position: 3, name: 'Wedding Engagement List', item: 'https://ariyahq.com/nigerian-wedding-engagement-list' },
                ],
            }
        : articleImages[pathname]
            ? {
                '@context': 'https://schema.org',
                '@graph': [
                    {
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
                            { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE_URL}/resources/guides` },
                            { '@type': 'ListItem', position: 3, name: metadata.title, item: new URL(pathname, SITE_URL).toString() },
                        ],
                    },
                    articleSchema(
                        pathname,
                        metadata.title,
                        metadata.description,
                        articleImages[pathname],
                        pageDates[pathname],
                    ),
                ],
            }
            : defaultBreadcrumb(pathname, metadata.title);

    const faqItems = pageFaqs[pathname];
    if (faqItems && structuredData) {
        const faq = faqSchema(faqItems);
        const sd = structuredData as Record<string, unknown>;
        if (Array.isArray(sd['@graph'])) {
            if (!(sd['@graph'] as Record<string, unknown>[]).some(e => e['@type'] === 'FAQPage')) {
                (sd['@graph'] as unknown[]).push(faq);
            }
        } else if (sd['@type'] === 'BreadcrumbList') {
            const { '@context': ctx, ...breadcrumb } = sd;
            structuredData = { '@context': ctx, '@graph': [breadcrumb, faq] };
        } else if (sd['@type'] !== 'FAQPage') {
            const { '@context': ctx, ...rest } = sd;
            structuredData = { '@context': ctx, '@graph': [rest, faq] };
        }
    } else if (faqItems) {
        structuredData = { '@context': 'https://schema.org', ...faqSchema(faqItems) };
    }

    const howTo = pageHowTo[pathname];
    if (howTo && structuredData) {
        const sd = structuredData as Record<string, unknown>;
        if (Array.isArray(sd['@graph'])) {
            (sd['@graph'] as unknown[]).push(howToSchema(howTo));
        } else {
            const { '@context': ctx, ...rest } = sd;
            structuredData = { '@context': ctx, '@graph': [rest, howToSchema(howTo)] };
        }
    } else if (howTo) {
        structuredData = { '@context': 'https://schema.org', ...howToSchema(howTo) };
    }

    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    let html = prerenderPageHtml(template, pathname, {
            ...metadata,
            image: articleImages[pathname],
            article: Boolean(articleImages[pathname]),
            structuredData,
        });
    const renderedPage = await renderRoute(pathname);
    if (!/<h1\b/i.test(renderedPage)) {
        throw new Error(`Rendered route ${pathname} does not contain an H1 heading.`);
    }
    html = html.replace('<div id="root"></div>', `<div id="root">${renderedPage}</div>`);
    if (pathname === '/resources/blog') {
        const allSeoPosts = [...publicWeddingSeoPosts, ...publicEventManagementSeoPosts];
        const journalSlugs = new Set(allSeoPosts.map(p => p.slug));
        const journalLinks = (ariyaJournalPosts as { slug: string; title: string; status: string }[])
            .filter(p => p.status === 'published' && !journalSlugs.has(p.slug));
        const linkItems = [...allSeoPosts, ...journalLinks]
            .map(p => `<li><a href="/resources/blog/${p.slug}">${p.title.replace(/</g, '&lt;')}</a></li>`)
            .join('');
        html = html.replace(
            '</body>',
            `<nav aria-label="All articles" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)"><ul>${linkItems}</ul></nav></body>`,
        );
    }
    if (pathname === '/') {
        html = html.replace(
            '</head>',
            [
                '    <link rel="preload" as="image" href="/images/nigerian-events/traditional-couple-reception-mobile.jpg" media="(max-width: 767px)" fetchpriority="high">',
                '    <link rel="preload" as="image" href="/images/nigerian-events/traditional-couple-reception.jpg" media="(min-width: 768px)" fetchpriority="high">',
                '  </head>',
            ].join('\n'),
        );
    }
    await fs.writeFile(outputPath, html);
}

// Generate 404.html so Vercel returns a real 404 status for unknown routes
// instead of the SPA catch-all 200 that causes soft-404 issues.
{
    const notFoundHtml = prerenderPageHtml(template, '/404', {
        title: 'Page Not Found',
        description: 'The requested AriyaHQ page could not be found.',
        robots: 'noindex, nofollow',
        canonical: false,
    });
    const rendered404 = await renderRoute('/not-a-real-page-trigger-404');
    const finalHtml = notFoundHtml.replace(
        '<div id="root"></div>',
        `<div id="root">${rendered404}</div>`,
    );
    await fs.writeFile(path.join(distDir, '404.html'), finalHtml);
}

// Save the base template for the Vercel serverless blog-SSR handler.
await fs.writeFile(path.join(distDir, '_template.html'), template);

console.log(`Pre-rendered ${Object.keys(publicPages).filter(isIndexableRoute).length} indexable marketing routes + 404.html`);
} finally {
    await vite.close();
}
