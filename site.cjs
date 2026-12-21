// Public URLs are absolute for crawlers. Local paths keep the GitHub project
// page and a domain-root deployment on the same set of files.
const fs = require("node:fs");
const home = "https://bfl.rocks/";
const name = "Bigtime Football League";
const title = "Bigtime Football League (BFL) | Free American Football Game";
const description =
  "Play free 8-on-8 American football in your browser. Pick from 32 teams for a quick game or a season against the computer. Play online or offline. No signup.";
const shareDescription =
  "Pick your team and play 8-on-8 arcade football against the computer. Play free online or offline, with no ads or signup.";
const alt =
  "BFL logo above a teal ball carrier facing a defender under the lights of a pixel-art stadium at sunset.";
const color = "#081931";
const card = home + "bfl-share.png?v=bigtime";
const data = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": home + "#site",
      url: home,
      name,
      alternateName: "BFL",
      inLanguage: "en",
      mainEntity: { "@id": home + "#game" },
    },
    {
      "@type": "VideoGame",
      "@id": home + "#game",
      name,
      alternateName: "BFL",
      url: home,
      description,
      inLanguage: "en",
      image: card,
      isAccessibleForFree: true,
      genre: ["American football", "Arcade"],
      playMode: "https://schema.org/SinglePlayer",
      gamePlatform: "Web browser",
      applicationCategory: "GameApplication",
      operatingSystem: "Any",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD", url: home },
      browserRequirements: "JavaScript and HTML5 canvas",
      numberOfPlayers: { "@type": "QuantitativeValue", value: 1 },
    },
  ],
};

function head(offline) {
  const common = `<title>${title}</title>
<meta name="description" content="${description}">
<meta name="theme-color" content="${color}">
<meta name="application-name" content="BFL">
<link rel="canonical" href="${home}">`;
  if (offline) {
    const icon = fs.readFileSync("favicon.svg").toString("base64");
    return (
      common +
      `
<meta name="robots" content="noindex">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}">`
    );
  }
  return (
    common +
    `
<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${name}">
<meta property="og:locale" content="en_US">
<meta property="og:url" content="${home}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${shareDescription}">
<meta property="og:image" content="${card}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${shareDescription}">
<meta name="twitter:image" content="${home}bfl-twitter.png?v=bigtime">
<meta name="twitter:image:alt" content="${alt}">
<link rel="icon" href="favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/png" sizes="96x96" href="favicon-96x96.png">
<link rel="icon" type="image/svg+xml" sizes="any" href="favicon.svg">
<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">
<link rel="mask-icon" href="safari-pinned-tab.svg" color="#0e9e93">
<link rel="manifest" href="site.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="BFL">
<meta name="msapplication-TileColor" content="${color}">
<meta name="msapplication-TileImage" content="mstile-150x150.png">
<script type="application/ld+json">${JSON.stringify(data)}</script>`
  );
}

function writeDiscoveryFiles() {
  const manifest = {
    name,
    short_name: "BFL",
    description: "Install Bigtime Football League to play offline. Choose from 32 teams for a quick game or a full season of 8-on-8 American football.",
    lang: "en",
    id: "./",
    start_url: "./",
    scope: "./",
    display: "standalone",
    background_color: color,
    theme_color: color,
    categories: ["games", "sports"],
    icons: ["any", "maskable"].flatMap((purpose) =>
      [192, 512].map((n) => ({
        src: "icon-" + (purpose === "maskable" ? "maskable-" : "") + n + ".png",
        sizes: n + "x" + n,
        type: "image/png",
        purpose,
      })),
    ),
  };
  fs.writeFileSync(
    "site.webmanifest",
    JSON.stringify(manifest, null, 2) + "\n",
  );
  fs.writeFileSync(
    "robots.txt",
    `User-agent: *
Allow: /

Sitemap: ${home}sitemap.xml
`,
  );
  fs.writeFileSync(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${home}</loc></url>
</urlset>
`,
  );
}
module.exports = { head, writeDiscoveryFiles };
