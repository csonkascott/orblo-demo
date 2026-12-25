/* Orblo sample: scripted data. Every person, company, page and number here is made up.
   Sources use .example addresses. Dates are counted against SAMPLE_DAY so "9 days ago" stays true. */
window.OB = (function () {
  'use strict';
  const SAMPLE_DAY = '2026-11-12';
  const REPLY_DAY = '2026-11-13';

  const ME = {
    name: 'Scott Csonka', first: 'Scott', initials: 'SC',
    company: 'Crema Works', site: 'cremaworks.example',
    offer: 'Espresso machine servicing and repair for cafes'
  };

  // ---------- Onboarding: what Orb reads, asks and finds ----------
  // Choices marked site came from the sample site. They are marked, never picked for you.
  // What can go wrong for each type of business, and the changes that mean good timing, as the app lists them. The words
  // in `about` are never shown: they only decide which problems sit closest to what you sell.
  const BANKS = {
    cafes: {
      pains: [
        { label: 'A machine or a fridge breaks in the middle of a rush', about: 'repair breakdown maintenance servicing' },
        { label: 'We\'re short on staff at busy times' }, { label: 'Weekdays are slow and weekends are packed' }, { label: 'Food costs keep going up' },
        { label: 'Online orders and bookings are hard to keep up with' }, { label: 'There\'s no time for anything but service' }
      ],
      signals: [
        { label: 'Opening a new location', want: 'new_location', seen: 'their own site, permits and map listings' }, { label: 'Hiring a baker or kitchen staff', want: 'hiring', seen: 'job posts' },
        { label: 'New menu or brunch launch', seen: 'their own site' }, { label: 'Listed for a local market or event', seen: 'event pages' },
        { label: 'New owner or reopening', seen: 'business registries and their own site' }, { label: 'Extended hours', seen: 'map listings and their own site' }
      ]
    },
    retail: {
      pains: [
        { label: 'Stock sits on the shelf too long' }, { label: 'We run out of our best sellers' }, { label: 'Fewer people walk in than before' },
        { label: 'Our online store is hard to keep up' }, { label: 'Counting stock takes whole evenings' }, { label: 'Orders from suppliers come late' }, { label: 'Staff leave before they learn the shop' }
      ],
      signals: [
        { label: 'Opening a new location', want: 'new_location', seen: 'their own site, permits and map listings' }, { label: 'New line or seasonal collection', want: 'launched', seen: 'their own site' },
        { label: 'Hiring shop staff', want: 'hiring', seen: 'job posts' }, { label: 'New owner or reopening', seen: 'business registries and their own site' }, { label: 'Listed for a local market or pop up', seen: 'event pages' }
      ]
    },
    clinics: {
      pains: [
        { label: 'Patients don\'t show up' }, { label: 'The front desk is on the phone all day' }, { label: 'Equipment is down and patients wait', about: 'repair downtime' },
        { label: 'Hard to fill cancelled slots' }, { label: 'Hard to hire and keep front desk staff' }, { label: 'New patients are slow to find us' }, { label: 'The waiting room backs up' }
      ],
      signals: [
        { label: 'Opening a new clinic', want: 'new_location', seen: 'their own site, permits and map listings' }, { label: 'Hiring a practitioner or staff', want: 'hiring', seen: 'job posts' },
        { label: 'Extended hours', seen: 'map listings and their own site' }, { label: 'Listed for a community event', seen: 'event pages' }, { label: 'New owner or reopening', seen: 'business registries and their own site' }
      ]
    },
    offices: {
      pains: [
        { label: 'Chasing clients for documents' }, { label: 'Billing gets sent late' }, { label: 'Busy season swamps the team' },
        { label: 'Files are still on paper' }, { label: 'Client emails pile up' }, { label: 'New clients take too long to set up' }, { label: 'Deadlines get tight' }
      ],
      signals: [
        { label: 'Opening a new office', want: 'new_location', seen: 'their own site, permits and map listings' }, { label: 'Hiring a new partner or staff', want: 'hiring', seen: 'job posts' },
        { label: 'New owner or merged firm', seen: 'business registries and their own site' }, { label: 'Hosting a seminar or event', seen: 'event pages' }, { label: 'Launched a new service area', want: 'launched', seen: 'their own site' }
      ]
    },
    hospitality: {
      pains: [
        { label: 'Rooms sit empty midweek' }, { label: 'Booking sites take a big cut of each stay' }, { label: 'Event enquiries wait days for a quote' },
        { label: 'We\'re short on staff at busy times' }, { label: 'Guests book and then don\'t show up' }, { label: 'Last minute changes throw off an event' }, { label: 'Rooms aren\'t ready when guests arrive' }
      ],
      signals: [
        { label: 'Opening a new venue or adding rooms', want: 'new_location', seen: 'their own site, permits and map listings' }, { label: 'Hiring front desk or event staff', want: 'hiring', seen: 'job posts' },
        { label: 'New menu or event packages', seen: 'their own site' }, { label: 'Listed at a wedding or trade show', seen: 'event pages' }, { label: 'New owner or reopening after a refit', seen: 'business registries and their own site' }
      ]
    },
    studios: {
      pains: [
        { label: 'Clients book and don\'t show up' }, { label: 'Classes run with empty spots' }, { label: 'Members sign up, then stop coming' },
        { label: 'We miss calls and messages during sessions' }, { label: 'The staff schedule changes every week' }, { label: 'Membership payments fail and we chase them' }, { label: 'We run out of products we use and sell' }
      ],
      signals: [
        { label: 'Opening a new location', want: 'new_location', seen: 'their own site, permits and map listings' }, { label: 'Hiring a trainer, stylist or instructor', want: 'hiring', seen: 'job posts' },
        { label: 'New class or service on their site', want: 'launched', seen: 'their own site' }, { label: 'Listed at a local fair or open day', seen: 'event pages' }, { label: 'New owner or new name', seen: 'business registries and their own site' }
      ]
    },
    general: {
      pains: [
        { label: 'It takes too long today' }, { label: 'It costs more than it should' }, { label: 'The quality is up and down' }, { label: 'Hard to find someone reliable' },
        { label: 'There are too many steps' }, { label: 'Things get missed' }, { label: 'There\'s no time to fix it' }
      ],
      signals: [
        { label: 'Opening a new location', want: 'new_location', seen: 'their own site, permits and map listings' }, { label: 'Hiring new staff', want: 'hiring', seen: 'job posts' }, { label: 'New website', seen: 'their own site' },
        { label: 'Launched something new', want: 'launched', seen: 'their own site' }, { label: 'New owner or reopening', seen: 'business registries and their own site' }, { label: 'Listed for a local event', seen: 'event pages' }
      ]
    }
  };
  const ONBOARD = {
    title: 'Let\'s find your first customers',
    sub: 'About 3 minutes. Only 2 answers are required, and you can skip the rest.',
    readLog: ['> reading your site', 'read: ' + ME.site, 'found: 3 lines about your business'],
    offer: ME.offer,
    kinds: [
      { id: 'supply', label: 'Something I make or supply', detail: 'Food, goods, parts, materials', example: 'fresh pastries delivered each morning to cafes' },
      { id: 'service', label: 'A service I do for them', detail: 'Repairs, cleaning, design, bookkeeping', example: 'espresso machine repair for cafes' },
      { id: 'software', label: 'Software or an app', detail: 'A tool they sign in to and use', example: 'route planning software for small fleets' },
      { id: 'lessons', label: 'Lessons, coaching or classes', detail: 'Teaching, training, workshops', example: 'barista training for new cafe staff' },
      { id: 'other', label: 'Something else', detail: 'Anything that doesn\'t fit above', example: 'weekly bookkeeping for small shops' }
    ],
    buyers: [
      { id: 'businesses', label: 'Businesses', detail: 'Shops, offices, clinics, companies', site: true },
      { id: 'people', label: 'People and households', detail: 'Individuals buying for themselves' },
      { id: 'both', label: 'Both', detail: 'A mix of the two' }
    ],
    industries: [
      { id: 'cafes', label: 'Restaurants and cafes', says: 'restaurants and cafes', site: { quote: 'Most of our customers are independent cafes and bakeries in Vancouver.', from: 'cremaworks.example/about' } },
      { id: 'retail', label: 'Shops and retail', says: 'retail shops' },
      { id: 'clinics', label: 'Clinics and dental offices', says: 'dental clinics' },
      { id: 'offices', label: 'Law, accounting and other offices', says: 'law and accounting offices' },
      { id: 'hospitality', label: 'Hotels, venues and events', says: 'hotels and event venues' },
      { id: 'studios', label: 'Gyms, salons and studios', says: 'gyms and salons' }
    ],
    banks: BANKS,
    // The problem the sample site itself talks about, and lines Orblo writes for what the sample sells.
    painSite: { label: 'A machine or a fridge breaks in the middle of a rush', quote: 'We service and repair espresso machines for independent cafes.', from: 'cremaworks.example/services' },
    suggested: ['Our espresso machine goes down in the morning rush', 'The coffee tastes different from one day to the next', 'We wait days for a repair person to come out'],
    where: [
      { id: 'near', label: 'Near me', site: true },
      { id: 'places', label: 'A few cities, provinces or states' },
      { id: 'all', label: 'All of the United States and Canada' },
      { id: 'us', label: 'United States only', says: 'In the United States' },
      { id: 'ca', label: 'Canada only', says: 'In Canada' }
    ],
    town: 'Vancouver', km: 40,
    // Quoted from the sample site on the review screen. Each line says where it came from.
    quoted: [
      { k: 'What you sell', v: 'Espresso machine servicing and repair', from: 'cremaworks.example/services', quote: 'We service and repair espresso machines for independent cafes.' },
      { k: 'Who buys it', v: 'Independent cafes and bakeries', from: 'cremaworks.example/about', quote: 'Most of our customers are independent cafes and bakeries in Vancouver.' },
      { k: 'Good timing', v: 'A second site opening', from: 'cremaworks.example/about', quote: 'Most of our customers call us the week a second site opens.' }
    ],
    // What the build screen lists, and the word each part carries. `at` is the step of the build that makes it ready.
    built: [
      { name: 'Your company', sub: 'Saved to your company profile', at: 0 },
      { name: 'Your voice', sub: 'Defaults for now, change them any time', at: 0 },
      { name: 'Who to look for', sub: 'Your saved search', at: 1 },
      { name: 'Pipeline', sub: 'Your deals live here', at: 0 },
      { name: 'First companies', sub: 'Your first look, it keeps going after this', at: 3, live: 2 },
      { name: 'First brief', sub: 'Written for the first strong fit', waits: 'Waits for a strong fit' },
      { name: 'Coach', sub: 'Keeps your goal in view', at: 0 }
    ],
    buildSteps: ['Your company, your voice, who to look for', 'Your pipeline and your coach', 'Your first companies, and the look keeps going after this', 'Your first brief waits for a strong fit'],
    // What the onboarding writes into About you. Each line says where it came from.
    learned: [
      { k: 'You sell', v: 'Espresso machine servicing and repair for cafes', from: 'From your site, cremaworks.example/services' },
      { k: 'Who buys it', v: 'Businesses: restaurants and cafes', from: 'Your pick. Your site mentions cafes' },
      { k: 'What they need', v: 'A machine or a fridge breaks in the middle of a rush', from: 'Your pick. Your site talks about repairs' },
      { k: 'Where', v: 'Near Vancouver, within 40 km', from: 'Your pick' },
      { k: 'Good timing', v: 'Opening a new location', from: 'Your pick. Your site says "most of our customers call us the week a second site opens"' }
    ]
  };

  // ---------- Discover ----------
  // Questions you write (Signals W1). Each look asks them of every company, and This week shows which ones win.
  const QUESTIONS = [
    { q: 'Did they open, or announce, a new location in the last 60 days?', from: 'Suggested from your site' },
    { q: 'Are they hiring baristas or a shift lead?', from: 'Suggested from your site' },
    { q: 'Did the city issue them a new business licence?', from: 'You added this' }
  ];
  const LOOK_STEPS = [
    'Read who you are looking for and your three questions',
    'Checked new business licences from the city, last 60 days',
    'Checked public job boards for barista and shift lead posts',
    'Read dated local news',
    'Read each company site to confirm the reason',
    'Kept companies with two kinds of dated reason. Left the rest out, each with why'
  ];
  const FOUND = [
    {
      id: 'harbour', name: 'Harbour Street Cafe', place: 'Mount Pleasant, Vancouver', fit: 'strong',
      summary: 'Independent cafe, opening a second location on Main Street.',
      answers: [true, true, true],
      signals: [
        { kind: 'Their site', text: 'Second cafe opens on Main Street in late November', date: '2026-10-28', src: 'harbourstreetcafe.example/news', quote: 'Our second cafe opens on Main Street in late November. Same beans, same team spirit, twice the counter.' },
        { kind: 'City licence', text: 'Business licence issued for 3120 Main Street', date: '2026-10-21', src: 'vancouver-opendata.example/licences/41877', quote: 'Licence issued. Harbour Street Cafe Ltd. 3120 Main St. Restaurant, class 1.' },
        { kind: 'Job post', text: 'Hiring four baristas and a shift lead for Main Street', date: '2026-11-03', src: 'jobs.lever.example/harbourstreetcafe', quote: 'We are hiring four baristas and a shift lead for our new Main Street location. Training starts the week of the 23rd.' }
      ],
      whyNow: 'A second cafe means a second espresso machine to keep running, with a new team behind it. The licence came through on 21 Oct, the opening is set for late November, and they are hiring the people who will use the machine.'
    },
    { id: 'kits', name: 'Kits Coffee Bar', place: 'Kitsilano', left: 'Closed for renovation until spring. Nobody to write to yet.' },
    {
      id: 'tideline', name: 'Tideline Bistro', place: 'Kitsilano, Vancouver', fit: 'strong',
      summary: 'Bistro adding weekend brunch, with a coffee bar.',
      answers: [false, true, false],
      signals: [
        { kind: 'Local news', text: 'Adds weekend brunch from November', date: '2026-10-30', src: 'kitsdaily.example/food/tideline-brunch', quote: 'Tideline Bistro will open for weekend brunch from November, with a full coffee bar for the first time.' },
        { kind: 'Job post', text: 'Hiring two baristas for weekend brunch', date: '2026-11-05', src: 'tidelinebistro.example/careers', quote: 'Two baristas for Saturday and Sunday brunch. Experience on a two group machine is a plus.' }
      ],
      whyNow: 'Their first coffee bar opens with brunch this month, and the job post asks for people who know a two group machine. A new bar with a new team is when machines need the most care.'
    },
    { id: 'northside', name: 'Northside Roasters', place: 'Strathcona', left: 'They service espresso machines themselves. Their site says so.' },
    {
      id: 'granville', name: 'Granville Bakehouse', place: 'Fairview, Vancouver', fit: 'possible',
      summary: 'Bakery adding a coffee counter.',
      answers: [false, false, true],
      signals: [
        { kind: 'City licence', text: 'Licence amended to add a coffee counter', date: '2026-11-02', src: 'vancouver-opendata.example/licences/39210', quote: 'Licence amended. Granville Bakehouse. Adds food service: coffee counter.' }
      ],
      whyNow: 'One type of reason so far: the city licence. Orblo keeps looking for a second before it calls this strong.'
    },
    { id: 'diner', name: 'Main Street Diner', place: 'Riley Park', left: 'The only reason is a job post from March. Older than 60 days.' }
  ];

  // ---------- Research: find the right person and a work email ----------
  const PEOPLE = [
    { id: 'maria', name: 'Maria Lopez', role: 'Owner', why: 'Owner, matches who you sell to.' },
    { id: 'james', name: 'James Chen', role: 'General manager', why: 'Runs the floor day to day.' },
    { id: 'priya', name: 'Priya Shah', role: 'Shift lead', why: 'Uses the machine every day, but does not decide.' }
  ];
  // Each step is something Orblo really runs. The contact lookup does not say which provider found what, so neither does Orblo.
  const WATERFALL = [
    { id: 'people', step: 'Who works there', source: 'Contact lookup', status: 'found',
      results: [{ value: 'Owner', quality: 'unknown' }, { value: 'General manager', quality: 'unknown' }, { value: 'Shift lead', quality: 'unknown' }] },
    { id: 'fit', step: 'Best fit for you', source: 'Orblo', status: 'found',
      results: [{ value: 'Owner, matches who you sell to.', quality: 'usable' }, { value: 'General manager', quality: 'unknown' }, { value: 'Shift lead', quality: 'unknown' }] },
    { id: 'phone', step: 'Public business phone', source: 'Their website', status: 'found',
      results: [{ value: 'Phone found, listed on their site. 604 555 0143', quality: 'unknown', icon: 'phone' }] },
    { id: 'site', step: 'People on their own site', source: 'Their website', status: 'found',
      results: [{ value: 'Their about page names Maria Lopez as the owner.', quality: 'unknown' }] },
    { id: 'email', step: 'Work email for Maria Lopez', source: 'Contact lookup', status: 'found',
      results: [{ value: 'Email found, deliverable. maria@harbourstreetcafe.example', quality: 'usable', icon: 'mail' }, { value: 'Email found, catch all. m.lopez@harbourstreetcafe.example', quality: 'risky', icon: 'mail' }] }
  ];
  const ENRICH_SUMMARY = { most: 1.5, credits: 1.5, left: 18, perDay: 20 };

  // ---------- Research: the pages research saves, and the brief written only from them ----------
  const SOURCES = [
    { n: 1, title: 'News: our second cafe', url: 'harbourstreetcafe.example/news', date: '2026-10-28', excerpt: 'Our second cafe opens on Main Street in late November. Same beans, same team spirit, twice the counter.' },
    { n: 2, title: 'Business licence, 3120 Main St', url: 'vancouver-opendata.example/licences/41877', date: '2026-10-21', excerpt: 'Licence issued. Harbour Street Cafe Ltd. Restaurant, class 1.' },
    { n: 3, title: 'Barista and shift lead, Main Street', url: 'jobs.lever.example/harbourstreetcafe', date: '2026-11-03', excerpt: 'Hiring four baristas and a shift lead for our new Main Street location. Training starts the week of the 23rd.' },
    { n: 4, title: 'About us', url: 'harbourstreetcafe.example/about', date: '2026-11-12', excerpt: 'Maria opened Harbour Street in 2019 with one espresso machine and a lot of patience. It is still running.' },
    { n: 5, title: 'Main Street gets two new cafes this fall', url: 'mountpleasantnews.example/2026/10/main-street-cafes', date: '2026-10-24', excerpt: 'Harbour Street, a neighbourhood favourite on its home block, is the bigger of the two openings.' }
  ];
  const RESEARCH_LOG = ['Read their site: news and about', 'Read the city licence record', 'Read the job post on their board', 'Read dated local news', 'Saved 5 public pages, each with its date'];
  const BRIEF = {
    fit: { rating: 'strong', reasons: [
      { text: 'They run a busy espresso bar, and a second one opens this month.', cite: 1 },
      { text: 'A new team will learn the new machine from scratch.', cite: 3 }
    ] },
    whyNow: [
      { text: 'Licence for the Main Street site issued 21 Oct.', cite: 2 },
      { text: 'Opening set for late November. Training starts the week of the 23rd.', cite: 3 }
    ],
    who: [
      { text: 'Opened in 2019 by Maria Lopez, who still runs it.', cite: 4 },
      { text: 'Proud that their first machine is still running.', cite: 4 },
      { text: 'Local news calls them a neighbourhood favourite.', cite: 5 }
    ],
    objections: [
      { text: 'Someone may already service their first machine.', kind: 'Inferred' },
      { text: 'Opening month is busy. A short note with one small ask fits that.', kind: 'Inferred' }
    ],
    gaps: ['Who services their machine today', 'Which machine the new site will use', 'Whether Maria or James books repairs'],
    approach: { channel: 'Email', timing: 'This week, before the opening', note: 'Open with the opening. Ask one small question about the first week.' }
  };

  // ---------- Outreach ----------
  const DRAFTS = {
    email: {
      label: 'Email', switchTo: 'Switch to a direct message',
      subject: 'Main Street opening',
      body: 'Hi Maria,\n\nI saw your second cafe opens on Main Street later this month, and that training starts the week of the 23rd.\n\nA new machine with a new team often needs a few small adjustments in its first weeks. I service espresso machines for cafes in Mount Pleasant and could look it over during that first week.\n\nWould a free check during your first week be useful?\n\nScott\nCrema Works, cremaworks.example\nIf this is not for you, reply "no thanks" and I will not write again.',
      fact: 'second cafe opens on Main Street'
    },
    dm: {
      label: 'Direct message', switchTo: 'Switch to email',
      subject: '',
      body: 'Hi Maria, I saw your second cafe opens on Main Street this month. I service espresso machines in Mount Pleasant, so I could have yours set right before your new team opens. Would a free check that week be useful?',
      fact: 'second cafe opens on Main Street'
    }
  };
  const TRY_LINE = 'Can we hop on a quick call next week to discuss?';
  const PRACTICE = [
    { id: 'interested', label: 'Interested', reply: 'Thanks for the note. This could be useful for us. What would the next step be?' },
    { id: 'question', label: 'A question', reply: 'Thanks. How would this work for a cafe our size? We are a small team.' },
    { id: 'price', label: 'How much?', reply: 'Thanks for the note. Roughly how much does this cost?' },
    { id: 'not_now', label: 'Not now', reply: 'Thanks, but now is not a good time for us. We have a lot on this month.' }
  ];

  // ---------- Customers ----------
  const REPLY = {
    from: 'Maria Lopez', company: 'Harbour Street Cafe', day: REPLY_DAY,
    body: 'Hi Scott, good timing. The new machine arrives on the 24th and nobody on the new team has used one like it. What would the first week check cost, and could you do the 26th?',
    read: 'Interested',
    note: 'She asks the price and names a day. Answer both before you ask anything of your own.',
    next: 'Send Maria the price for a first week check, and confirm the 26th',
    nextDue: '2026-11-14'
  };
  const STAGES = [
    { id: 'talk', name: 'First talk', kind: 'open' },
    { id: 'quote', name: 'Quote sent', kind: 'open' },
    { id: 'agreed', name: 'Agreed', kind: 'open' },
    { id: 'won', name: 'Won', kind: 'won' },
    { id: 'lost', name: 'Lost', kind: 'lost' }
  ];
  const DEALS = [
    { id: 'd-fern', name: 'Fernwood Pizza', contact: 'Ravi Patel, owner', amount: 1800, stage: 'quote', days: 4, next: 'Ravi said he would decide by Friday' },
    { id: 'd-juniper', name: 'Juniper Tea House', contact: 'Emma Wilson, manager', amount: 1200, stage: 'talk', days: 2, next: 'Visit Tuesday to see the machine' },
    { id: 'd-cedar', name: 'Cedar Lane Kitchen', contact: 'Daniel Kim, chef owner', amount: 3000, stage: 'agreed', days: 9, next: 'Sign the service plan' },
    { id: 'd-pine', name: 'Pine Street Deli', contact: 'Laura Brown, owner', amount: 900, stage: 'lost', days: 21, lost: 'Chose a plan from the machine dealer' }
  ];
  const NEW_DEAL = { id: 'd-harbour', name: 'Harbour Street Cafe', contact: 'Maria Lopez, owner', amount: 2600, stage: 'talk', days: 0, next: 'First week check on the 26th' };
  const WIN_LEARN = 'Orblo will look harder for cafes opening a second site. "Did they open a new location?" led to this win, so it moves up your questions.';

  const TASKS = [
    { t: 'Follow up with Emma Wilson', d: 'Sent 6 days ago, no reply. Bring one new thing: the visit time that suits her.', b: 'Due today' },
    { t: 'Send Ravi Patel the service plan', d: 'Promised on Tuesday\'s call.', b: 'Due today' },
    { t: 'Cedar Lane Kitchen agreement', d: 'Daniel said he would sign this week.', b: 'Friday' }
  ];
  const LEADS = [
    { name: 'Emma Wilson', role: 'Manager', company: 'Juniper Tea House', status: 'Sent', fit: 'strong', when: '2026-11-06' },
    { name: 'Ravi Patel', role: 'Owner', company: 'Fernwood Pizza', status: 'Talking', fit: 'strong', when: '2026-11-02' },
    { name: 'Daniel Kim', role: 'Chef owner', company: 'Cedar Lane Kitchen', status: 'Talking', fit: 'possible', when: '2026-10-27' }
  ];

  const WEEK = {
    lead: { k: 'Replies, this week', v: 3, change: 'Up from 1 last week' },
    tiles: [
      { k: 'Notes you sent', v: '6', d: 'All sent by you, from your own email' },
      { k: 'Deals started', v: '2', d: 'From replies' },
      { k: 'Won', v: '$2,600', d: 'A year, one deal' }
    ],
    questions: [
      { q: 'Did they open a new location?', sent: 3, replies: 2 },
      { q: 'Are they hiring baristas?', sent: 2, replies: 1 },
      { q: 'New business licence?', sent: 1, replies: 0 }
    ]
  };

  const GUIDES = [
    { slug: 'research', title: 'How to research someone in 5 minutes', lede: 'You are looking for one true thing about them, not a file on them.',
      steps: [
        ['Minute 1: what changed', 'Read the dated reasons Orblo shows. A new location, a job post or a new licence tells you what is on their mind this month.'],
        ['Minutes 2 and 3: their own words', 'Open their site. Read the home page and the About page. Notice how they describe their customers and what they are proud of.'],
        ['Minute 4: who decides', 'In a small business it is usually the owner. Find the name on the About page or the listing. If you cannot find one, write to the business.'],
        ['Minute 5: one sentence', 'Write down the one fact that makes this a good week to write to them. If you cannot find one, skip them. That is a good result too.']
      ], keep: 'One real, dated fact beats ten things you could say to anyone.' },
    { slug: 'first-line', title: 'Writing a first line that\'s about them', lede: 'The first line decides whether the rest gets read.',
      steps: [
        ['Start with what happened on their side', 'Name the thing you noticed and when. They know at once that the note was written for them.'],
        ['Leave yourself out of it', 'Your name, your company and what you sell can wait for the second or third sentence.'],
        ['Say why it matters to them', 'Add one line on what that change usually brings. Now they can see you understand their week.'],
        ['Check it', 'Could you send this exact line to another business? If yes, it needs a fact that is only true of them.']
      ], keep: 'A fact, a date, and why it matters to them. Then stop.' },
    { slug: 'follow-up', title: 'A good second note', lede: 'Silence usually means busy, not no.',
      steps: [
        ['Wait five days', 'Sooner feels like pressure. Orblo reminds you when it is time, so you do not have to keep count.'],
        ['Bring one new thing', 'A new fact about them, a short example from a customer like them, or an answer to a question they might have.'],
        ['Keep it shorter than the first', 'Two or three sentences. One easy question at the end.'],
        ['Stop at two', 'Orblo never suggests more than two follow ups. After that, leave them be.']
      ], keep: 'Each note should be worth reading even if they never saw the one before it.' }
  ];

  // Discover: why a skip was off, and ideas for finding buyers. Each idea says which answer it came from.
  const SKIP_REASONS = ['Wrong size', 'Wrong place', 'Wrong industry', 'Not a fit for another reason', 'Already know them'];
  const IDEAS = [
    { id: 'hours', kind: 'A moment to watch for', title: 'Extended hours', why: 'Longer hours mean more shots a day on the same machine. Your search does not look for this yet.', ground: 'From your site: "a machine pulling shots fourteen hours a day needs a check every quarter"' },
    { id: 'hotels', kind: 'Another type of buyer', title: 'Hotels, venues and events', why: 'Hotel lobbies and event venues run espresso machines too. Your search does not look at them yet.', ground: 'From your site: "we look after the machines in two hotel lobbies downtown"' }
  ];

  // Ask Orb: scripted questions with answers. Each link opens what the answer used. Missing things are said, never guessed.
  const ORB = {
    home: [
      { q: 'What should I do first today?', a: 'Write the note to Harbour Street Cafe. You kept it, and the reason is fresh: their second cafe opens on Main Street in late November [1]. Then the follow up to Emma Wilson, which is due today [2].', links: [{ label: 'Harbour Street Cafe', href: '#/accounts/harbour' }, { label: 'Leads', href: '#/leads' }],
        replied: { a: 'Answer Maria Lopez first. She asked what the first week check costs and named the 26th [1]. Then the follow up to Emma Wilson, which is due today [2].', links: [{ label: 'Maria Lopez', href: '#/leads/maria' }, { label: 'Today', href: '#/today' }] },
        later: { a: 'The follow up to Emma Wilson is due today, 6 days after your note [1]. Then send Ravi Patel the service plan you promised on Tuesday\'s call [2].', links: [{ label: 'Today', href: '#/today' }, { label: 'Leads', href: '#/leads' }] } },
      { q: 'Who looks most worth my time?', a: 'Harbour Street Cafe, then Tideline Bistro. Both have two kinds of dated reason. Granville Bakehouse has one so far, so it can wait [1].', links: [{ label: 'Discover', href: '#/discover' }] },
      { q: 'How do I write a good first message?', a: 'Open with the one dated thing that changed on their side, say why it matters to them, and ask one small question. Keep it short enough to read on a phone [1].', links: [{ label: 'Writing a first line that\'s about them', href: '#/guides/first-line' }] }
    ],
    lead: [
      { q: 'Why is now a good time to write to them?', a: 'Their second cafe opens on Main Street in late November [1], the city issued the licence on 21 Oct [2], and they are hiring the team who will use the new machine [3]. A new machine with a new team is when service matters most.', links: [{ label: 'News: our second cafe', src: 1 }, { label: 'Business licence, 3120 Main St', src: 2 }, { label: 'Barista and shift lead, Main Street', src: 3 }] },
      { q: 'What should my first line be?', a: 'Start with the opening: "I saw your second cafe opens on Main Street later this month." It comes from their own news page [1], so it is true, and only true of them.', links: [{ label: 'News: our second cafe', src: 1 }] },
      { q: 'What if they say how much?', a: 'Give a number or a range first, then one line on what it covers. Your company profile has no price saved yet, so add one before she asks. I will not guess it.', links: [] }
    ]
  };

  return { SAMPLE_DAY, REPLY_DAY, ME, ONBOARD, QUESTIONS, LOOK_STEPS, FOUND, PEOPLE, WATERFALL, ENRICH_SUMMARY, SOURCES, RESEARCH_LOG, BRIEF, DRAFTS, TRY_LINE, PRACTICE, REPLY, STAGES, DEALS, NEW_DEAL, WIN_LEARN, TASKS, LEADS, WEEK, GUIDES, ORB, SKIP_REASONS, IDEAS };
})();
