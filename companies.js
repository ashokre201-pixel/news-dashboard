// Public companies whose SEC filings are followed. Add or remove lines here.
// cik is the company's SEC number: search the ticker at https://www.sec.gov/edgar/searchedgar/companysearch
const group = (name, list) => list.map(([ticker, company, cik]) => ({ ticker, company, cik, group: name }));

export const COMPANIES = [
  ...group('Cybersecurity', [
    ['CRWD', 'CrowdStrike', 1535527], ['PANW', 'Palo Alto Networks', 1327567], ['ZS', 'Zscaler', 1713683],
    ['FTNT', 'Fortinet', 1262039], ['OKTA', 'Okta', 1660134], ['S', 'SentinelOne', 1583708],
  ]),
  ...group('AI & hyperscalers', [
    ['MSFT', 'Microsoft', 789019], ['AMZN', 'Amazon', 1018724], ['GOOGL', 'Alphabet', 1652044],
    ['META', 'Meta', 1326801], ['NVDA', 'Nvidia', 1045810], ['ORCL', 'Oracle', 1341439],
  ]),
  ...group('Data & databases', [['SNOW', 'Snowflake', 1640147], ['MDB', 'MongoDB', 1441816], ['DDOG', 'Datadog', 1561550]]),
];
