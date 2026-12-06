// Sets per-route title, description, canonical, and social URL on the HTML
// response. The same values are applied again in the page router after
// client-side navigation. Home is served as index.html with these tags already set.

const ORIGIN = 'https://compute.canyongm.com';
const PAGES = {
  '/about': {
    title: 'About | Canyon Compute',
    description: 'Canyon Compute arranges dedicated GPU capacity at fixed rates, between institutional buyers and sellers.'
  },
  '/contact': {
    title: 'Contact | Canyon Compute',
    description: 'Contact the Canyon Compute desk at desk@canyongm.com.'
  },
  '/privacy': {
    title: 'Privacy policy | Canyon Compute',
    description: 'Privacy policy for Canyon Compute. The quote form collects the side of the request, the request details, and a company email.'
  },
  '/disclaimer': {
    title: 'Disclaimer | Canyon Compute',
    description: 'Disclaimer for Canyon Compute. Information on this site is general, and capacity, pricing, and specifications are indicative.'
  }
};

export const config = {
  matcher: ['/about', '/contact', '/privacy', '/disclaimer']
};

export default async function middleware(request) {
  const url = new URL(request.url);
  const page = PAGES[url.pathname];
  if (!page) return;
  const asset = new URL('/index.html', url);
  const upstream = await fetch(asset);
  if (!upstream.ok) return upstream;
  let html = await upstream.text();
  if (!html.includes('<title>Canyon Compute | Dedicated GPU Capacity at Fixed Rates</title>')) {
    return new Response(html, { status: upstream.status, headers: { 'content-type': upstream.headers.get('content-type') || 'text/html; charset=utf-8' } });
  }
  const full = ORIGIN + url.pathname;
  const swap = (from, to) => { html = html.split(from).join(to); };
  swap('<title>Canyon Compute | Dedicated GPU Capacity at Fixed Rates</title>', '<title>' + page.title + '</title>');
  swap('content="Canyon Compute arranges dedicated GPU capacity at fixed rates, between institutional buyers and sellers."', 'content="' + page.description + '"');
  swap('href="https://compute.canyongm.com/"', 'href="' + full + '"');
  swap('content="Canyon Compute | Dedicated GPU Capacity at Fixed Rates"', 'content="' + page.title + '"');
  swap('content="https://compute.canyongm.com/"', 'content="' + full + '"');
  return new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate'
    }
  });
}
