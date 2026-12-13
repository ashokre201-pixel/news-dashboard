// Edit this list to add or remove sources.
// region: 'IN' or 'US'
// type:   'tech' | 'funding' | 'macro' = what the feed is mostly about
// only:   optional filter, keep a story only if its headline matches
// skip:   optional filter, drop a story if its headline matches

const googleNews = (query, country) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-${country}&gl=${country}&ceid=${country}:en`;

export const FEEDS = [
  // United States
  { name: 'TechCrunch AI', region: 'US', type: 'tech', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },
  { name: 'The Verge', region: 'US', type: 'tech', url: 'https://www.theverge.com/rss/index.xml' },
  { name: 'TechCrunch Venture', region: 'US', type: 'funding', url: 'https://techcrunch.com/category/venture/feed/' },
  { name: 'Crunchbase News', region: 'US', type: 'funding', url: 'https://news.crunchbase.com/feed/' },
  { name: 'Google News', region: 'US', type: 'funding', fundingOnly: true, url: googleNews('startup raises Series funding when:2d', 'US') },
  { name: 'CNBC Economy', region: 'US', type: 'macro', url: 'https://www.cnbc.com/id/20910258/device/rss/rss.html' },
  { name: 'Federal Reserve', region: 'US', type: 'macro', url: 'https://www.federalreserve.gov/feeds/press_all.xml',
    skip: /approval of (the )?(application|notice|proposal)|enforcement action|termination of enforcement/i },

  { name: 'Google News', topic: 'M&A', region: 'US', type: 'funding', fundingOnly: true, url: googleNews('(acquires OR "to acquire" OR merger) (software OR SaaS OR AI) when:2d', 'US') },
  { name: 'Google News', topic: 'funds', region: 'US', type: 'funding', fundingOnly: true, url: googleNews('("venture fund" OR "debut fund" OR "final close") (venture capital OR VC) when:3d', 'US') },

  // Cybersecurity. cyber: true puts every story from the feed in the Cyber section.
  { name: 'Cybersecurity Dive', region: 'US', type: 'tech', cyber: true, url: 'https://www.cybersecuritydive.com/feeds/news/' },
  { name: 'Google News', topic: 'cyber funding', region: 'US', type: 'funding', fundingOnly: true, cyber: true,
    url: googleNews('(cybersecurity OR "security startup" OR "AI security") (raises OR funding OR seed OR "Series A" OR "Series B") when:2d', 'US') },
  { name: 'Google News', topic: 'cyber M&A', region: 'US', type: 'funding', fundingOnly: true, cyber: true,
    url: googleNews('(cybersecurity OR "security company" OR "security startup") (acquires OR "to acquire" OR acquisition) when:3d', 'US') },
  { name: 'Google News', topic: 'cyber funding', region: 'IN', type: 'funding', fundingOnly: true, cyber: true,
    url: googleNews('India (cybersecurity OR "security startup") (raises OR funding OR acquires) when:5d', 'IN') },

  // Frontier AI companies, SaaS, physical AI, and policy that affects tech and venture.
  { name: 'Google News', topic: 'frontier AI', region: 'US', type: 'tech', url: googleNews('(Anthropic OR OpenAI OR xAI OR "Mistral AI" OR Perplexity) when:1d', 'US') },
  { name: 'Google News', topic: 'SaaS', region: 'US', type: 'funding', fundingOnly: true, url: googleNews('(SaaS OR "enterprise software") (raises OR funding OR acquires) when:3d', 'US') },
  { name: 'Google News', topic: 'SaaS', region: 'IN', type: 'funding', fundingOnly: true, url: googleNews('India SaaS (raises OR funding OR acquires) when:5d', 'IN') },
  { name: 'Google News', topic: 'physical AI', region: 'US', type: 'tech', url: googleNews('("physical AI" OR "humanoid robot" OR "robotics startup") when:2d', 'US') },
  { name: 'Google News', topic: 'policy', region: 'US', type: 'macro', url: googleNews('("AI regulation" OR "export controls" OR antitrust OR tariffs) (technology OR startups OR "venture capital") when:2d', 'US') },
  { name: 'Google News', topic: 'policy', region: 'IN', type: 'macro', url: googleNews('India (policy OR regulation OR rules) (startups OR "venture capital" OR AI OR technology) when:3d', 'IN') },

  // India
  { name: 'ET Tech', region: 'IN', type: 'tech', url: 'https://economictimes.indiatimes.com/tech/rssfeeds/13357270.cms' },
  { name: 'Mint Tech', region: 'IN', type: 'tech', url: 'https://www.livemint.com/rss/technology' },
  { name: 'Inc42', region: 'IN', type: 'tech', url: 'https://inc42.com/feed/' },
  { name: 'Entrackr', region: 'IN', type: 'tech', url: 'https://entrackr.com/rss' },
  { name: 'YourStory', region: 'IN', type: 'tech', url: 'https://yourstory.com/feed' },
  { name: 'Google News', region: 'IN', type: 'funding', fundingOnly: true, url: googleNews('startup raises funding India when:2d', 'IN') },
  { name: 'Google News', topic: 'M&A', region: 'IN', type: 'funding', fundingOnly: true, url: googleNews('India (acquires OR acquisition OR merger) (startup OR software OR SaaS OR AI) when:3d', 'IN') },
  { name: 'Google News', topic: 'funds', region: 'IN', type: 'funding', fundingOnly: true, url: googleNews('India ("venture fund" OR "VC fund" OR "first close" OR "final close") when:5d', 'IN') },
  { name: 'ET Economy', region: 'IN', type: 'macro', url: 'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms' },
  { name: 'Mint Economy', region: 'IN', type: 'macro', url: 'https://www.livemint.com/rss/economy' },
  { name: 'RBI', region: 'IN', type: 'macro', url: 'https://www.rbi.org.in/pressreleases_rss.xml',
    only: /monetary policy|repo rate|inflation|policy rate|forex reserves|foreign exchange reserves|GDP|balance of payments|Governor|bank credit/i },
];
