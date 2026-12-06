// Per-route HTML for crawlers. The browser still runs the SPA router, which
// restores heading tags demoted here and applies the same title and description.

const ORIGIN = 'https://compute.canyongm.com';
const HOME_TITLE = 'Canyon Compute | Dedicated GPU Capacity at Fixed Rates';
const HOME_DESC = 'Canyon Compute arranges dedicated GPU capacity at fixed rates between institutional buyers and sellers. Capacity is contracted through a single desk.';

const PAGES = {
  '/': {
    title: HOME_TITLE,
    description: HOME_DESC,
    section: 'opening',
    h1: 'opening-title',
    ld: '{"@context":"https://schema.org","@type":"Organization","name":"Canyon Compute","url":"https://compute.canyongm.com/","logo":"https://compute.canyongm.com/favicon.png","description":"Canyon Compute arranges dedicated GPU capacity at fixed rates between institutional buyers and sellers. Capacity is contracted through a single desk.","email":"desk@canyongm.com","sameAs":["https://www.linkedin.com/showcase/canyoncompute-gpu/"],"parentOrganization":{"@type":"Organization","name":"Canyon Global","url":"https://www.canyongm.com"}}'
  },
  '/about': {
    title: 'About | Canyon Compute',
    description: 'Canyon Compute arranges GPU capacity, colocation and managed deployments for institutional buyers, sellers and owners through a single desk.',
    section: 'compute',
    h1: 'compute-title',
    ld: '{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Canyon Compute","item":"https://compute.canyongm.com/"},{"@type":"ListItem","position":2,"name":"About","item":"https://compute.canyongm.com/about"}]}'
  },
  '/managed': {
    title: 'Managed GPU | Canyon Compute',
    description: "Canyon Compute manages GPU clusters for institutional owners, from deployment to tenant contracts. The hardware remains in the owner's name.",
    section: 'managed',
    h1: 'managed-title',
    ld: '[{"@context":"https://schema.org","@type":"Service","name":"Managed GPU","provider":{"@type":"Organization","name":"Canyon Compute","url":"https://compute.canyongm.com/"},"areaServed":"Worldwide"},{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"Canyon Compute","item":"https://compute.canyongm.com/"},{"@type":"ListItem","position":2,"name":"Managed GPU","item":"https://compute.canyongm.com/managed"}]}]'
  },
  '/contact': {
    title: 'Contact | Canyon Compute',
    description: 'Contact the Canyon Compute desk at desk@canyongm.com for GPU capacity, colocation and managed deployment inquiries from institutional parties.',
    section: 'contact',
    h1: 'contact-title',
    ld: ''
  },
  '/privacy': {
    title: 'Privacy Policy | Canyon Compute',
    description: 'Privacy Policy for Canyon Compute. The quote form collects request side, details and a company email. The proposal form collects details and a company email.',
    section: 'privacy',
    h1: 'privacy-title',
    ld: ''
  },
  '/disclaimer': {
    title: 'Disclaimer | Canyon Compute',
    description: 'Disclaimer for Canyon Compute. Information on this site is general only. Capacity, pricing and specifications are indicative and are not an offer.',
    section: 'disclaimer',
    h1: 'disclaimer-title',
    ld: ''
  }
};

const VIEW_IDS = ['opening', 'compute', 'managed', 'contact', 'privacy', 'disclaimer'];

export function renderPage(html, pathname) {
  const page = PAGES[pathname];
  if (!page || !html.includes('<title>' + HOME_TITLE + '</title>')) return html;
  const canonical = ORIGIN + (pathname === '/' ? '/' : pathname);
  html = html.replace(/<script type="application\/ld\+json" id="ldjson">[\s\S]*?<\/script>/, page.ld ? '<script type="application/ld+json" id="ldjson">\n' + page.ld + '\n</script>' : '');
  html = html.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/g, function (block) {
    const id = (block.match(/\bid="([^"]+)"/) || [])[1];
    if (id === page.h1) return block;
    return block.replace('<h1', '<p data-h1="1"').replace('</h1>', '</p>');
  });
  html = html.replace(/<section id="(opening|compute|managed|contact|privacy|disclaimer)"([^>]*)>/g, function (_, sid, rest) {
    if (!VIEW_IDS.includes(sid)) return _;
    let attrs = rest.replace(/\sclass="([^"]*)"/, function (__, cls) {
      const parts = cls.split(/\s+/).filter(function (x) { return x && x !== 'active'; });
      return parts.length ? ' class="' + parts.join(' ') + '"' : '';
    });
    if (sid === page.section) {
      if (attrs.indexOf('class="') !== -1) attrs = attrs.replace('class="', 'class="active ');
      else attrs += ' class="active"';
    }
    return '<section id="' + sid + '"' + attrs + '>';
  });
  const swap = (from, to) => { html = html.split(from).join(to); };
  swap('<title>' + HOME_TITLE + '</title>', '<title>' + page.title + '</title>');
  swap('content="' + HOME_DESC + '"', 'content="' + page.description + '"');
  swap('href="' + ORIGIN + '/"', 'href="' + canonical + '"');
  swap('content="' + HOME_TITLE + '"', 'content="' + page.title + '"');
  swap('content="' + ORIGIN + '/"', 'content="' + canonical + '"');
  return html;
}

export const config = {
  matcher: ['/', '/about', '/managed', '/contact', '/privacy', '/disclaimer']
};

export default async function middleware(request) {
  const url = new URL(request.url);
  if (!PAGES[url.pathname]) return;
  const asset = new URL('/index.html', url);
  const upstream = await fetch(asset);
  if (!upstream.ok) return upstream;
  const html = renderPage(await upstream.text(), url.pathname);
  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate'
    }
  });
}
