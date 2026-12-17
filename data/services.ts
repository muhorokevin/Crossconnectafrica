// One landing page per service, each with its own web address, so Google can match
// searches like "team building Nairobi" or "first aid training Kenya" to a specific page.
// Facts and prices come from the Company Profile 2026 v2 and Rate Card 2026 v8.

import { VideoService } from './videos';

export interface ServiceFaq { q: string; a: string }

export interface ServicePageData {
  slug: string;            // web address, e.g. /team-building
  name: string;            // short name for menus and links
  titleTag: string;        // browser tab and Google result title (under ~60 characters)
  metaDescription: string; // Google result snippet (under ~160 characters)
  eyebrow: string;
  h1: string;
  intro: string;
  priceLine: string;
  included: string[];
  forWho: string[];
  image: string;
  photos: string[];
  videoService?: VideoService;
  programId: string;       // preselected on the quote page
  faqs: ServiceFaq[];
}

const TRAVEL_FAQ: ServiceFaq = {
  q: 'Do you come to us, and do you work outside Nairobi?',
  a: 'Yes. We come to your office, school, church or chosen venue anywhere in Kenya. Within 50 km of Nairobi, travel is included in the price. Further out, you pay only the fuel and, if we need to stay over, rooms for our crew.'
};

const BOOKING_FAQ: ServiceFaq = {
  q: 'How do I book?',
  a: 'Use the quote page to see your price in a minute, then send it to us on WhatsApp or call 0710 974 670. We confirm in writing, and a 50% deposit secures your date.'
};

export const SERVICE_PAGES: ServicePageData[] = [
  {
    slug: 'team-building',
    name: 'Team building',
    titleTag: 'Team Building in Nairobi & Kenya | Cross Connect Africa',
    metaDescription: 'Corporate team building, staff retreats and fun days in Nairobi and anywhere in Kenya. Games planned around your goals. From KES 6,000. Get a quote in a minute.',
    eyebrow: 'Team building · Nairobi and anywhere in Kenya',
    h1: 'Team building in Nairobi and across Kenya',
    intro: 'Physical games that get everyone moving, laughing and working together. We plan the day around what you want your team to get out of it, and finish with a short talk on what the games teach about working together.',
    priceLine: 'From KES 6,000. Per-person rates with 5% to 20% off for groups of 30 and more.',
    included: [
      'Facilitators, plus all games, props and equipment',
      'Games built around your company values or goals',
      'A closing talk on teamwork and what the day showed',
      'Optional PA system, MC, photography and branded T-shirts',
      'We can arrange the venue, transport and catering in the same quote',
      'For church groups: prayer, a short devotion or a Bible reflection'
    ],
    forWho: ['Companies and staff retreats', 'Churches and ministries', 'Schools and youth groups', 'Chamas and community groups', 'NGOs'],
    image: '/images/team-sack-race.jpg',
    photos: ['/images/big-group-rope-bridge.jpg', '/images/team-water-relay.jpg', '/images/kadolta-team-fun.jpg'],
    videoService: 'team',
    programId: 'tb_corporate_fullday',
    faqs: [
      { q: 'How much does team building cost in Kenya?', a: 'Our team-building days are priced per person, with a minimum session fee, and start from KES 6,000. Groups of 30 or more get 5% off, rising to 20% off for 200 or more. The quote page shows your exact price.' },
      { q: 'How many people can you handle?', a: 'From small teams to large groups. In September 2026 we ran a staff team day for 250 people at CITAM Kadolta with a crew of seven and five colour teams.' },
      TRAVEL_FAQ,
      BOOKING_FAQ
    ]
  },
  {
    slug: 'first-aid-training',
    name: 'First aid & CPR training',
    titleTag: 'First Aid & CPR Training in Nairobi, Kenya | Cross Connect Africa',
    metaDescription: 'Hands-on first aid and CPR training for workplaces, schools and churches in Kenya, taught with Kenya Red Cross instructors. Certificates included. Get a quote.',
    eyebrow: 'First aid and CPR · Workplaces, schools, churches',
    h1: 'First aid and CPR training in Kenya',
    intro: 'CPR, choking, bleeding, burns, fractures and seizures, practised hands-on and taught with Kenya Red Cross instructors. Your team leaves knowing exactly what to do in the first minutes of an emergency.',
    priceLine: 'Basic first aid and CPR, one day: KES 30,000 programme fee plus KES 1,700 per person.',
    included: [
      'Adult, child and infant CPR, and how to use an AED',
      'Choking, bleeding, burns, fractures and seizures',
      'Hands-on practice on manikins',
      'Manuals, practice materials and certificates',
      'Yearly refresher at 15% off',
      'Combine with fire safety in one day'
    ],
    forWho: ['Offices and factories', 'Schools and colleges', 'Churches', 'Hotels, restaurants and clinics', 'Families at home'],
    image: '/images/first-aid-cpr.jpg',
    photos: ['/images/indoor-session.jpg', '/images/group-discussion.jpg', '/images/shop-aed.jpg'],
    videoService: 'first_aid',
    programId: 'first_aid',
    faqs: [
      { q: 'How much is first aid training for staff?', a: 'A one-day basic first aid and CPR course is KES 30,000 for the programme plus KES 1,700 per person, so 10 people come to KES 47,000. A combined fire and first aid day is KES 32,000 plus KES 1,750 per person.' },
      { q: 'Do participants get certificates?', a: 'Yes. Manuals, practice materials and certificates are included in the per-person fee.' },
      TRAVEL_FAQ,
      BOOKING_FAQ
    ]
  },
  {
    slug: 'fire-safety-training',
    name: 'Fire safety training',
    titleTag: 'Fire Safety Training in Kenya | Live Extinguisher Practice',
    metaDescription: 'Fire safety and fire warden training for offices, schools and churches in Kenya, with live extinguisher practice and evacuation planning. Get a quote in a minute.',
    eyebrow: 'Fire safety · Fire wardens · Extinguisher practice',
    h1: 'Fire safety training for workplaces and schools',
    intro: 'How fires start, how to choose and use the right extinguisher with live practice, how to evacuate, and what fire wardens do, all based on your own building.',
    priceLine: 'Half-day fire safety awareness: KES 18,000 programme fee plus KES 640 per person.',
    included: [
      'Fire science and how fires spread',
      'Choosing the right extinguisher, with live practice',
      'Evacuation routes and assembly points for your building',
      'Fire warden duties and head-counts',
      'Fire blanket and gas leak safety',
      'Add a site assessment before and a test after, and save 10%'
    ],
    forWho: ['Offices and warehouses', 'Schools and boarding schools', 'Churches and halls', 'Hotels and restaurants', 'Fire wardens and marshals'],
    image: '/images/fire-training.jpg',
    photos: ['/images/equipment-extinguishers.jpg', '/images/equipment-safety-point.jpg', '/images/marshal-radio.jpg'],
    videoService: 'fire',
    programId: 'fire_safety_training',
    faqs: [
      { q: 'How much is fire safety training?', a: 'Half-day fire safety awareness is KES 18,000 for the programme plus KES 640 per person, so 10 people come to KES 24,400. Occupational fire warden courses for up to 8 selected staff are a flat fee.' },
      { q: 'Do people actually use an extinguisher?', a: 'Yes. Live extinguisher practice is part of the training, so people know how it feels before they ever need it.' },
      TRAVEL_FAQ,
      BOOKING_FAQ
    ]
  },
  {
    slug: 'fire-drills',
    name: 'Fire & evacuation drills',
    titleTag: 'Fire & Evacuation Drills in Kenya | Cross Connect Africa',
    metaDescription: 'We plan and run fire and emergency evacuation drills with marshals, bring in emergency services if needed, and give you a written report. From KES 70,000.',
    eyebrow: 'Drills · Evacuation exercises · Written report',
    h1: 'Fire and evacuation drills, planned and run for you',
    intro: 'We plan and run evacuation drills with marshals, bring in emergency services if needed, and give you a written report afterwards showing what went well and what to fix.',
    priceLine: 'From KES 70,000, depending on the size of your site and crew needed.',
    included: [
      'A planning visit to your site',
      'Facilitators and marshals on the day',
      'Notifying the authorities',
      'Optional ambulance, fire engine and police liaison',
      'Timed evacuation and head-count',
      'A written report with recommendations'
    ],
    forWho: ['Office blocks', 'Schools', 'Factories and warehouses', 'Hotels and hospitals', 'Malls and churches'],
    image: '/images/event-marshal.jpg',
    photos: ['/images/marshal-radio.jpg', '/images/fire-training.jpg', '/images/equipment-safety-point.jpg'],
    videoService: 'fire',
    programId: 'fire_drill',
    faqs: [
      { q: 'How much does a fire drill cost?', a: 'Our drills start from KES 70,000 and depend on the size of your site. Emergency services are booked at cost plus a 10% handling fee.' },
      { q: 'What do we get after the drill?', a: 'A written report covering evacuation time, what worked, what did not, and what to fix before the next drill.' },
      TRAVEL_FAQ,
      BOOKING_FAQ
    ]
  },
  {
    slug: 'event-medics',
    name: 'Event medics',
    titleTag: 'Event Medics & Ambulance Standby in Kenya | Cross Connect Africa',
    metaDescription: 'Trained event medics, medical kits and ambulance standby for weddings, sports days, concerts and conferences in Kenya. From KES 19,500. Get a quote.',
    eyebrow: 'Medical standby · Weddings, sports, concerts',
    h1: 'Event medics and ambulance standby',
    intro: 'Trained medics, medical kits and an ambulance on standby for weddings, sports days, concerts and conferences, sized to your crowd and the risk of the event.',
    priceLine: 'From KES 19,500. Medics are KES 2,000 per hour, adjusted for event risk, with at least 2 medics and a 4-hour minimum.',
    included: [
      'Medics sized to your crowd: about 1 per 60 to 150 people, depending on risk',
      'A medical kit for every two medics',
      'Optional ambulance with driver and EMT',
      'Optional event medical plan and risk review',
      'Low, medium and high-risk events covered',
      'Combine with an MC for your event'
    ],
    forWho: ['Weddings and ceremonies', 'Sports days and marathons', 'Concerts and festivals', 'Conferences', 'Hikes and outdoor events'],
    image: '/images/event-marshal.jpg',
    photos: ['/images/warmup-crowd.jpg', '/images/shop-first-aid-box.jpg', '/images/big-group-rope-bridge.jpg'],
    programId: 'medic_standby',
    faqs: [
      { q: 'How many medics does my event need?', a: 'About one medic per 150 people for low-risk events like conferences and weddings, one per 100 for concerts and sports days, and one per 60 for marathons, hikes and large crowds. The quote page recommends a number for you.' },
      { q: 'Can you provide an ambulance?', a: 'Yes. An ambulance with driver and EMT for up to 8 hours is KES 32,000 for basic life support (BLS) or KES 38,000 for advanced cardiac life support (ACLS), then KES 3,000 per extra hour.' },
      TRAVEL_FAQ,
      BOOKING_FAQ
    ]
  },
  {
    slug: 'mc-services',
    name: 'MC & event hosting',
    titleTag: 'MC Services in Nairobi | Weddings, Galas & Company Events',
    metaDescription: 'Kevin Muhoro hosts weddings, galas, company, church and school events in English and Swahili. Briefing call and run-of-show included. From KES 10,000.',
    eyebrow: 'MC and hosting · English and Swahili',
    h1: 'An MC for your wedding, gala or company event',
    intro: 'Kevin hosts weddings, galas, company events, church and community events, school days and concerts, in English and Swahili, and keeps your programme on time.',
    priceLine: 'From KES 10,000, depending on the type of event. Extra hours available.',
    included: [
      'A briefing call before the event',
      'Run-of-show and cue sheet',
      'Your programme kept on time',
      'Games to get guests involved, if the programme allows',
      'Optional PA system with a technician',
      'Outside Nairobi: fuel and, if needed, a room'
    ],
    forWho: ['Weddings', 'Galas and dinners', 'Company events', 'Church and community events', 'School days and concerts'],
    image: '/images/mc-kevin.jpg',
    photos: ['/images/mc-wedding.jpg', '/images/kevin-leading.jpg', '/images/warmup-crowd.jpg'],
    programId: 'mc_service',
    faqs: [
      { q: 'How much does an MC cost in Nairobi?', a: 'Our MC packages start from KES 10,000 and depend on the type of event and hours. Extra hours are charged separately. The quote page shows the price for your event.' },
      { q: 'Do you host in Swahili?', a: 'Yes. Kevin hosts in English and Swahili.' },
      TRAVEL_FAQ,
      BOOKING_FAQ
    ]
  },
  {
    slug: 'site-assessments',
    name: 'Safety site assessments',
    titleTag: 'Fire & Safety Site Assessments in Kenya | Cross Connect Africa',
    metaDescription: 'We inspect your site for fire and safety risks and give you a written report, and can test staff before and after training. From KES 8,500. Get a quote.',
    eyebrow: 'Assessments · Written report',
    h1: 'Fire and safety site assessments',
    intro: 'We inspect your site and give you a written report of the gaps and what to fix. We can also test your staff before and after training, so you can see what improved.',
    priceLine: 'From KES 8,500. Flat fees based on the size of your site, not the number of staff.',
    included: [
      'Walk-through of exits, extinguishers, alarms and first aid points',
      'A written report with clear next steps',
      'Pre-training readiness check for staff',
      'Post-training practical test and report',
      'Book all steps with training and save 10%',
      'Equipment supply and servicing if you need it'
    ],
    forWho: ['Offices', 'Restaurants and butcheries', 'Schools', 'Shops and warehouses', 'Churches and halls'],
    image: '/images/equipment-safety-point.jpg',
    photos: ['/images/equipment-extinguishers.jpg', '/images/shop-first-aid-box.jpg', '/images/fire-training.jpg'],
    videoService: 'assessment',
    programId: 'readiness_assessment',
    faqs: [
      { q: 'How much does a safety assessment cost?', a: 'Assessments are flat fees based on your site size, from KES 8,500. A small site of up to 500 m² is KES 23,000 for the site assessment.' },
      { q: 'What happens after the assessment?', a: 'You get a written report. If you want, we then supply the missing equipment and train your staff, and test them afterwards.' },
      TRAVEL_FAQ,
      BOOKING_FAQ
    ]
  },
  {
    slug: 'family-safety',
    name: 'Family safety at home',
    titleTag: 'Home Fire Safety & First Aid for Families in Nairobi',
    metaDescription: 'We train families at home in fire safety and first aid, at one flat price for up to 6 people. Home Safety Pack available. From KES 8,000 in Nairobi.',
    eyebrow: 'Families at home · Nairobi',
    h1: 'Fire safety and first aid for your family, at home',
    intro: 'A walk-through of your house, extinguisher practice, putting out a pan fire, smoke alarm checks and a family escape plan, plus first aid for the whole household. One flat price for up to 6 people.',
    priceLine: 'From KES 8,000 for up to 6 people. Full bundle KES 27,000 with 10% off.',
    included: [
      'Home fire safety walk-through and escape plan',
      'Extinguisher and fire blanket practice',
      'First aid for the household, including CPR and choking',
      'Games and safety fun for children',
      'Home Safety Pack: extinguisher, fire blanket, smoke alarm and first aid kit',
      'A family fire exit plan and an emergency numbers card'
    ],
    forWho: ['Families with young children', 'Households with house help', 'Grandparents and carers', 'New homeowners'],
    image: '/images/family-outing.jpg',
    photos: ['/images/first-aid-cpr.jpg', '/images/equipment-extinguishers.jpg', '/images/shop-fire-extinguisher.jpg'],
    programId: 'family_packages',
    faqs: [
      { q: 'How much does home safety training cost?', a: 'Packages start from KES 8,000 for up to 6 people in one household. Home fire safety is KES 9,500, first aid KES 15,000, and the full bundle is KES 27,000 after 10% off.' },
      { q: 'Can you supply the equipment too?', a: 'Yes. Our Home Safety Pack includes an extinguisher, fire blanket, smoke alarm and home first aid kit.' },
      BOOKING_FAQ
    ]
  }
];

export const findService = (slug: string) => SERVICE_PAGES.find(s => s.slug === slug);
