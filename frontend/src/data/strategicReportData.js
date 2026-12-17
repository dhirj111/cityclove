export const CITIES_DATA = [
  {
    id: 'Indore',
    name: 'Indore',
    tagline: 'Malwa Urban Pulse · 85 Civic Wards',
    population: '3.4M metro corridor',
    activeWards: 85,
    liveRoom: 'Indore City Hall',
    pollQuestion: 'Should Chappan Dukan & Sarafa extend weekend pedestrian-only hours until midnight?',
    pollOptions: ['Yes, full pedestrian zone', 'Weekends only', 'Keep regular traffic'],
    breakingHeadline: 'Western Ring Road rainwater drainage upgrades begin across Wards 19 & 34 tonight.',
    breakingSource: 'Indore Civic Desk · 4m ago',
    discussionAuthor: 'Ananya Verma · Trusted Local',
    discussionHandle: '@ananya_vijaynagar',
    discussionSnippet: 'New feeder bus timing from Rajwada to IT Park is actually cutting morning wait time by 12 minutes.',
    shopSample: {
      name: 'Narmada Organic Vegetable Farm',
      slug: 'narmada-organic-farm',
      category: 'Vegetable Farms',
      ward: 'Ward 42 · Rau Belt',
      item: 'Fresh Malwa Spinach & Tomatoes · ₹40/kg',
    },
    couponSample: {
      reward: '₹75 off morning farm basket',
      sponsor: 'Malwa Fresh Dairy · Ward 18',
      reason: 'Earned as Helpful Contributor in Indore News Discourse',
    },
  },
  {
    id: 'Bhopal',
    name: 'Bhopal',
    tagline: 'City of Lakes · Old & New Civic Zones',
    population: '2.6M urban region',
    activeWards: 85,
    liveRoom: 'Bhopal City Hall',
    pollQuestion: 'Upper Lake promenade cycle lane expansion: which stretch should open in Phase 1?',
    pollOptions: ['VIP Road to Van Vihar', 'Boat Club to Kamla Park', 'Both stretches'],
    breakingHeadline: 'Monsoon lake-level telemetry & ward boat safety advisories updated for Upper Lake.',
    breakingSource: 'Bhopal Civic Pulse · 7m ago',
    discussionAuthor: 'Kabir Khan · Verified Citizen',
    discussionHandle: '@kabir_arera',
    discussionSnippet: 'MP Nagar Zone 2 evening street food vendors organized solar cart lighting with ward volunteers.',
    shopSample: {
      name: 'Bhojtal A2 Dairy Collective',
      slug: 'bhojtal-a2-dairy',
      category: 'Milk Supply',
      ward: 'Ward 31 · Arera Colony',
      item: 'Morning Farm-Chilled A2 Milk · ₹72/L',
    },
    couponSample: {
      reward: 'Free filter coffee voucher',
      sponsor: 'Lakeview Roasters · Ward 24',
      reason: 'Earned as Top News Commentator in Bhopal Civic Hall',
    },
  },
  {
    id: 'Ujjain',
    name: 'Ujjain',
    tagline: 'Mahakal Corridor · Pilgrim & Local Commons',
    population: '0.7M heritage city',
    activeWards: 54,
    liveRoom: 'Ujjain City Hall',
    pollQuestion: 'Smart shuttle frequency during Shravan Mondays: priority route from Nanakheda?',
    pollOptions: ['Every 5 mins E-bus', 'Park & walk zones', 'Split pilgrim/local lanes'],
    breakingHeadline: 'Kshipra Ghat water quality & e-rickshaw tariff boards synced across all 54 wards.',
    breakingSource: 'Ujjain Live Updates · 6m ago',
    discussionAuthor: 'Raghav Joshi · Report Hero',
    discussionHandle: '@raghav_freeganj',
    discussionSnippet: 'Freeganj book market Sunday swap meet now has 40+ college students listing textbooks locally.',
    shopSample: {
      name: 'Shipra Craft & Kirana Mart',
      slug: 'shipra-craft-kirana',
      category: 'Shop',
      ward: 'Ward 14 · Freeganj',
      item: 'Pure Brass Pooja & Local Staples · Verified Vyapari',
    },
    couponSample: {
      reward: '15% local kirana credit',
      sponsor: 'Shipra Mart · Ward 14',
      reason: 'Earned via Verified Civic Issue Resolution',
    },
  },
  {
    id: 'Dewas',
    name: 'Dewas',
    tagline: 'Industrial Corridor · MSME & Agri Belt',
    population: '0.4M industrial hub',
    activeWards: 45,
    liveRoom: 'Dewas City Hall',
    pollQuestion: 'AB Road industrial shift transit: should evening feeder buses coordinate with 8 PM shift change?',
    pollOptions: ['Yes, align with shifts', 'Add Awas Nagar loop', 'Keep hourly schedule'],
    breakingHeadline: 'Mata Tekri ropeway maintenance schedule & AB Road green corridor tree drive announced.',
    breakingSource: 'Dewas Newsroom · 9m ago',
    discussionAuthor: 'Meera Patel · Trusted Local',
    discussionHandle: '@meera_awasnagar',
    discussionSnippet: 'Our ward MSME packaging co-op listed direct wholesale cartons on CityClove this morning.',
    shopSample: {
      name: 'Malwa EcoPack MSME Unit',
      slug: 'malwa-ecopack-msme',
      category: 'MSME Industries',
      ward: 'Ward 09 · Industrial Area',
      item: 'Biodegradable Kirana & Food Cartons · Direct Factory',
    },
    couponSample: {
      reward: '₹100 farmer market pass',
      sponsor: 'Dewas Mandi Connect · Ward 12',
      reason: 'Earned as Weekly Top Civic Poll Contributor',
    },
  },
];

export const FRAGMENTATION_CHANNELS = [
  { platform: 'Instagram comment sections', limit: 'No thread structure, buried in algorithm noise' },
  { platform: 'Facebook groups', limit: 'Cluttered spam, aging demographics, weak real-time map' },
  { platform: 'WhatsApp forwards', limit: 'Unverified rumors, closed groups, zero public accountability' },
  { platform: 'Telegram channels', limit: 'Broadcast-only noise, poor local search & discovery' },
  { platform: 'Local meme pages', limit: 'Entertainment without civic continuity or commerce utility' },
  { platform: 'Reddit city subreddits', limit: 'High barrier, low mainstream local business & farmer adoption' },
  { platform: 'Discord servers', limit: 'Overwhelming chat rooms unsuited for everyday city life' },
];

export const INFRASTRUCTURE_LAYERS = [
  {
    icon: 'bolt',
    title: 'Real-Time City Pulse',
    desc: 'Breaking news, live polls, public sentiment, and ward updates in one organized civic stream.',
  },
  {
    icon: 'map',
    title: 'Structured Local Discourse',
    desc: 'Topic rooms and GPS-anchored civic threads organized by city ward rather than ephemeral algorithms.',
  },
  {
    icon: 'shield_person',
    title: 'Hyperlocal Identity Layer',
    desc: 'Verified private identity backing a chosen public or anonymous civic handle with visible trust scores.',
  },
  {
    icon: 'storefront',
    title: 'City Commerce & Producer Graph',
    desc: 'Dairy suppliers, farmers, MSMEs, and kirana shops mapped directly onto neighborhoods at cityclove.com/shop/:slug.',
  },
];

export const ORIGINAL_ACTIVITIES = [
  { icon: 'forum', label: 'Local discussions' },
  { icon: 'newspaper', label: 'City news & debates' },
  { icon: 'event', label: 'Events & meetups' },
  { icon: 'storefront', label: 'Buy / sell & local storefronts' },
  { icon: 'chat', label: 'Public City Hall chatrooms' },
  { icon: 'thumb_up', label: 'Local recommendations' },
  { icon: 'diversity_3', label: 'Dating & friendship' },
  { icon: 'nightlife', label: 'Student & nightlife circles' },
];

export const CORE_DIFFERENTIATORS = [
  {
    code: 'A',
    icon: 'location_city',
    title: 'Hyperlocal Identity Layer',
    summary: 'Users belong to a living city ecosystem first — not a follower-chasing global feed.',
    detail: 'Every post, ward pin, storefront, and topic room is scoped natively to your city corridor.',
  },
  {
    code: 'B',
    icon: 'verified_user',
    title: 'Dual Identity Architecture',
    summary: '1. Verified real identity stored privately. 2. Public handle (named or anonymous).',
    detail: 'Balances candid civic expression on sensitive local issues with real accountability against spam and abuse.',
  },
  {
    code: 'C',
    icon: 'hub',
    title: 'City-First UX',
    summary: 'Built around city pulse and shared spaces, not vanity influencer metrics.',
    detail: 'Surfaces breaking local incidents, polls, ward issues, and neighborhood makers equally.',
  },
  {
    code: 'D',
    icon: 'sensors',
    title: 'Real-Time City Pulse',
    summary: 'Instant visibility into breaking events, public sentiment, and neighborhood discussions.',
    detail: 'Interactive satellite ward mapping with sequential newest-to-oldest live story pins.',
  },
];

export const GTM_PHASES = [
  {
    phase: 'Phase 01',
    horizon: 'Launch Wedge · Live Now',
    title: 'Local News Discourse & Civic Pulse',
    thesis: 'Answer one problem better than anyone: where does city conversation happen online right now?',
    modules: [
      'Breaking local news comment threads',
      'Live neighborhood & city-wide polls',
      'Public debates & structured topic rooms',
      'GPS-pinned local incident reporting',
      'City Hall real-time public square chat',
      'Private KYC + public Trust Score ledger',
    ],
    visualMetric: 'Habit loop: Morning news trigger -> Debate -> Ward verification -> Trust points',
  },
  {
    phase: 'Phase 02',
    horizon: 'Social Density Expansion',
    title: 'Communities, Events & Urban Circles',
    thesis: 'Once citizens visit daily for news & civic issues, unlock interest-based IRL belonging.',
    modules: [
      'City events, meetups & cultural calendars',
      'Student & campus community channels',
      'Nightlife, food trails & heritage walks',
      'Verified friendship & interest circles',
      'Neighborhood micro-recommendations',
      'Topic-moderated community hosts',
    ],
    visualMetric: 'Habit loop: Weekend planning -> Shared rooms -> Offline city meetups',
  },
  {
    phase: 'Phase 03',
    horizon: 'Hyperlocal Economic Graph',
    title: 'Commerce, Farms, MSMEs & Civic Ads',
    thesis: 'Convert city attention into direct economic value for small producers, kiranas, and publishers.',
    modules: [
      'Seller storefronts at cityclove.com/shop/:slug',
      'Direct farmer, vegetable farm & dairy listings',
      'MSME wholesale & kirana Vyapari Sangh badges',
      'Ward-targeted local business discovery & inquiries',
      'Local shop coupon rewards for top contributors',
      'Event ticketing & municipal alerts integration',
    ],
    visualMetric: 'Habit loop: Discourse earns coupons -> Footfall at neighborhood stores',
  },
];

export const NEWS_PARTNERSHIP_LOOP = [
  {
    step: '01',
    actor: 'Local News Portals',
    icon: 'newspaper',
    gives: 'Bring existing city readership, daily breaking reporting, and established municipal trust.',
    gets: 'Gain monetization panels, structured engagement widgets, and distraction-free comment infrastructure.',
  },
  {
    step: '02',
    actor: 'Citizens & Commentators',
    icon: 'forum',
    gives: 'Discuss stories, verify ground facts by ward, vote on polls, and report civic issues.',
    gets: 'Earn Trust Score, community badges, and local shop coupon rewards for helpful contributions.',
  },
  {
    step: '03',
    actor: 'Farmers, Kiranas & MSMEs',
    icon: 'storefront',
    gives: 'Sponsor contributor coupons and list verified products/services per ward.',
    gets: 'Capture high-intent hyperlocal discovery and direct customer inquiries without ad waste.',
  },
];

export const RISK_MITIGATIONS = [
  {
    risk: 'Cold Start Problem',
    challenge: 'Social platforms fail if a city initially feels quiet or empty.',
    mitigation: 'Partner directly with local news portals & city pages + seed ward maps, City Hall rooms, and local seller directories first.',
  },
  {
    risk: 'Moderation Nightmare',
    challenge: 'Spam, rumor spreading, political manipulation, and toxicity.',
    mitigation: 'Ward-scoped context, publisher moderation panels, transparent reporting thresholds, and weighted Trust Score visibility.',
  },
  {
    risk: 'Anonymous Abuse',
    challenge: 'Unchecked anonymity encourages harassment at scale.',
    mitigation: 'Dual Identity Architecture: anonymous public posting is backed by a verified private identity vault so repeat offenders lose access across handles.',
  },
  {
    risk: 'Retention Challenge',
    challenge: 'Citizens leave if there is no clear daily utility.',
    mitigation: 'Pair high-frequency news/weather/civic pulse with practical ward commerce, daily dairy/produce availability, and local inquiry messaging.',
  },
  {
    risk: 'Indirect Competition',
    challenge: 'Instagram, Facebook Groups, WhatsApp, Reddit, Discord, Telegram.',
    mitigation: 'None of those combines ward-level mapping, dual-identity discourse, and MSME/farmer storefronts in a city-first architecture.',
  },
];

export const TRUST_BADGES = [
  {
    id: 'trusted_local',
    title: 'Trusted Local',
    icon: 'workspace_premium',
    scoreReq: 'Trust Score 75+',
    tone: 'emerald',
    desc: 'Consistently contributes accurate ward observations, polite debate, and helpful answers verified by neighbors.',
  },
  {
    id: 'verified_citizen',
    title: 'Verified Citizen',
    icon: 'verified',
    scoreReq: 'Private KYC Matched',
    tone: 'teal',
    desc: 'Real identity verified privately via Gmail/OTP vault. Eligible to open storefronts, rate shops, and lead room polls.',
  },
  {
    id: 'helpful_contributor',
    title: 'Helpful Contributor',
    icon: 'volunteer_activism',
    scoreReq: 'Top 10% Upvoted Utility',
    tone: 'amber',
    desc: 'Unlocks sponsored local shop coupon drops from participating kirana stores, cafes, and dairy cooperatives.',
  },
  {
    id: 'report_hero',
    title: 'Report Hero',
    icon: 'health_and_safety',
    scoreReq: '10+ Ground Reports',
    tone: 'slate',
    desc: 'Publishes GPS-accurate civic issues, traffic/rain alerts, and neighborhood safety updates visible on the satellite map.',
  },
];

export const INVESTOR_PILLARS = [
  {
    icon: 'public',
    title: 'Large Addressable Urban Market',
    desc: 'Every Tier-1, Tier-2, and Tier-3 Indian city represents an active digital economy of residents, local newsreaders, farmers, and MSME merchants.',
  },
  {
    icon: 'all_inclusive',
    title: 'Hyperlocal Density Moat',
    desc: 'Once critical density forms inside a city’s wards, daily civic news + neighborhood reviews + shop messaging become self-sustaining and hard to clone.',
  },
  {
    icon: 'repeat',
    title: 'Daily Civic + Commerce Habit',
    desc: 'News triggers morning opens; polls & City Hall drive midday debate; direct farm/kirana/MSME storefronts convert attention into local transactions.',
  },
  {
    icon: 'payments',
    title: 'Multi-Stream Monetization Stack',
    desc: 'Local business promoted ward listings, publisher revenue-share panels, coupon sponsorships, MSME catalogs, and event ticketing.',
  },
];
