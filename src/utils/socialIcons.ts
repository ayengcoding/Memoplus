const modules = import.meta.glob('@/assets/socials/*.png', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

export interface SocialIconItem {
  id: string;
  label: string;
  src: string;
  category: string;
}

export const SOCIAL_ICON_CATEGORIES = [
  'All',
  'Social',
  'Email',
  'Finance',
  'Shopping',
  'Streaming',
  'Gaming',
  'Tech',
  'Other',
] as const;

const inferIconCategory = (cleanId: string): string => {
  if (/(facebook|messenger|instagram|threads|tiktok|discord|telegram|whatsapp|viber|line|wechat|signal|snapchat|reddit|pinterest|linkedin|^x$)/.test(cleanId)) return 'Social';
  if (/(gmail|outlook|yahoo|google|drive|photos|calendar|microsoft|onedrive|dropbox|box)/.test(cleanId)) return 'Email';
  if (/(gcash|maya|paypal|wise|bpi|bdo|unionbank|metrobank|landbank|rcbc|pnb|chinabank|security|tonik|gotyme|seabank|cimb|palawan|coins|grabpay|bayad|neteller|skrill|payoneer|citibank|dbp|psbank|uno|pru|axa|insular|singlife|ginsure)/.test(cleanId)) return 'Finance';
  if (/(shopee|lazada|amazon|zalora|ebay|jollibee|kfc|chowking|dominos|grabfood|foodpanda|puregold|mercury)/.test(cleanId)) return 'Shopping';
  if (/(spotify|apple-music|apple-tv|netflix|disney|prime-video|hbo|crunchyroll|youtube|twitch|viu|iwanttfc|bilibili)/.test(cleanId)) return 'Streaming';
  if (/(steam|epic|roblox|playstation|nintendo|riot|mobile-legends|genshin)/.test(cleanId)) return 'Gaming';
  if (/(github|gitlab|bitbucket|azure|aws|firebase|notion|trello|slack|figma|digitalocean|gemini|ai-studio)/.test(cleanId)) return 'Tech';
  return 'Other';
};

const formatLabel = (slug: string): string =>
  slug
    .replace(/^\d+-/, '')
    .split('-')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');

export const SOCIAL_ICONS: SocialIconItem[] = Object.entries(modules)
  .map(([path, src]) => {
    const file = path.split('/').pop() ?? '';
    const id = file.replace(/\.png$/i, '');
    const cleanId = id.replace(/^\d+-/, '');
    return {
      id,
      label: formatLabel(id),
      src,
      category: inferIconCategory(cleanId),
    };
  })
  .filter((item) => Boolean(item.id && item.src))
  .sort((a, b) => a.label.localeCompare(b.label));

const ALIASES: Record<string, string[]> = {
  facebook: ['fb.com'],
  x: ['twitter', 'x.com'],
  youtube: ['youtu.be'],
  telegram: ['t.me'],
  instagram: ['instagr.am'],
  outlook: ['hotmail', 'live.com'],
  aws: ['amazonaws'],
};

export const resolveSocialIcon = (
  socialIcon?: string,
  title?: string,
  url?: string
): string | null => {
  if (socialIcon) {
    const found = SOCIAL_ICONS.find((i) => i.id === socialIcon);
    if (found) return found.src;
  }
  const hay = `${title ?? ''} ${url ?? ''}`.toLowerCase();
  if (!hay.trim()) return null;

  for (const item of SOCIAL_ICONS) {
    const cleanId = item.id.replace(/^\d+-/, '');
    const keywords = [cleanId.replace(/-/g, ' '), cleanId, ...(ALIASES[cleanId] ?? [])];
    if (keywords.some((kw) => kw.length >= 2 && hay.includes(kw))) {
      return item.src;
    }
  }
  return null;
};

const CATEGORY_RULES: Array<[string[], string[]]> = [
  [['shopee', 'lazada', 'amazon', 'zalora', 'ebay', 'tiktok shop', 'shein', 'temu', 'alibaba', 'grabmart', 'puregold', 'mercury drug'], ['shopping', 'e-commerce']],
  [['facebook', 'instagram', 'twitter', 'x.com', 'tiktok', 'threads', 'snapchat', 'reddit', 'pinterest', 'linkedin', 'discord', 'telegram', 'whatsapp', 'viber', 'line', 'wechat', 'signal', 'messenger'], ['social', 'accounts']],
  [['gmail', 'outlook', 'yahoo', 'proton', 'icloud', 'hotmail', 'mail'], ['email']],
  [['gcash', 'maya', 'paymaya', 'paypal', 'wise', 'bpi', 'bdo', 'unionbank', 'metrobank', 'landbank', 'rcbc', 'pnb', 'chinabank', 'security bank', 'tonik', 'gotyme', 'seabank', 'cimb', 'palawan', 'coins.ph', 'grabpay'], ['bank', 'finance', 'wallet', 'payment']],
  [['netflix', 'spotify', 'youtube', 'disney', 'prime video', 'hbo', 'crunchyroll', 'viu', 'apple music', 'twitch', 'bilibili', 'iwanttfc'], ['entertainment', 'streaming', 'media']],
  [['steam', 'epic', 'roblox', 'playstation', 'xbox', 'nintendo', 'riot', 'valorant', 'mobile legends', 'genshin'], ['gaming', 'games']],
  [['github', 'gitlab', 'bitbucket', 'aws', 'azure', 'firebase', 'notion', 'trello', 'slack', 'figma', 'digitalocean', 'vercel', 'cloudflare', 'google ai'], ['work', 'dev', 'tech']],
];

export const suggestCategory = (title: string, availableCategories: string[]): string | null => {
  const t = title.trim().toLowerCase();
  if (!t) return null;
  for (const [keywords, catKeywords] of CATEGORY_RULES) {
    if (keywords.some((kw) => t.includes(kw))) {
      const match = availableCategories.find((c) =>
        catKeywords.some((ck) => c.toLowerCase().includes(ck))
      );
      if (match) return match;
    }
  }
  return null;
};
