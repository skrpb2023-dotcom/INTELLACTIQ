import { Subject, Chapter, MCQ, LAQ } from './types';

export const INITIAL_SUBJECTS: Subject[] = [
  {
    id: 'math',
    name: 'Mathematics (গণিত)',
    icon: 'Calculator',
    description: 'Arithmetic, Algebra, Geometry, Trigonometry, Mensuration & Statistics'
  },
  {
    id: 'phys',
    name: 'Physical Science (ভৌত বিজ্ঞান)',
    icon: 'Zap',
    description: 'Concerns about our Environment, Behaviour of Gases, Physics and Chemistry sections'
  },
  {
    id: 'life',
    name: 'Life Science (জীবন বিজ্ঞান)',
    icon: 'HeartPulse',
    description: 'Control & Coordination, Continuity of Life, Heredity, Evolution & Environment'
  },
  {
    id: 'geo',
    name: 'Geography (ভূগোল ও পরিবেশ)',
    icon: 'Compass',
    description: 'Physical Geography, Atmosphere, Hydrosphere, Waste Management, Geography of India'
  },
  {
    id: 'hist',
    name: 'History (ইতিহাস ও পরিবেশ)',
    icon: 'History',
    description: 'Ideas of History, Reform, Resistance & Rebellion, Nationalism & Movements'
  },
  {
    id: 'lang1',
    name: 'First Language (প্রথম ভাষা - বাংলা)',
    icon: 'BookOpen',
    description: 'WBBSE Prose & Poetry, Drama (Siraj-ud-Daulah), Bengali Grammar, Koni supplementary story'
  },
  {
    id: 'lang2',
    name: 'Second Language (English)',
    icon: 'Book',
    description: 'English Literature (Prose & Poetry), Rapid Reader, English Grammar & Formal Writing'
  }
];

export const INITIAL_CHAPTERS: Chapter[] = [
  // 1. Mathematics Chapters (WBBSE Madhyamik Syllabus)
  {
    id: 'math-1',
    subjectId: 'math',
    title: '১. একচল বিশিষ্ট দ্বিঘাত সমীকরণ (Quadratic Equation in One Variable)',
    description: 'Quadratic equations of the form ax² + bx + c = 0, nature of roots, Sridhar Acharya formula.'
  },
  {
    id: 'math-2',
    subjectId: 'math',
    title: '২. সরল সুদকষা (Simple Interest)',
    description: 'Formula I = Ptr/100, calculations of principal, rate, time, and total amount.'
  },
  {
    id: 'math-3',
    subjectId: 'math',
    title: '৩. বৃত্ত সম্পর্কিত উপপাদ্য (Theorems Related to Circle)',
    description: 'Theorems regarding chord, perpendicular from the center, equal chords symmetry.'
  },
  {
    id: 'math-4',
    subjectId: 'math',
    title: '৪. আয়তঘন (Rectangular Parallelopiped or Cuboid)',
    description: 'Surface areas, volumes, and diagonal lengths of rectangular prisms and cubes.'
  },
  {
    id: 'math-5',
    subjectId: 'math',
    title: '৫. অনুপাত ও সমানুপাত (Ratio and Proportion)',
    description: 'Basic ratios, continued proportions, k-method, and properties like componendo-dividendo.'
  },
  {
    id: 'math-6',
    subjectId: 'math',
    title: '৬. চক্রবৃদ্ধি সুদ ও সমহার বৃদ্ধি বা হ্রাস (Compound Interest)',
    description: 'Compounded interest formulas, uniform growth of population, and depreciation rate.'
  },
  {
    id: 'math-7',
    subjectId: 'math',
    title: '৭. বৃত্তস্থ কোণ সম্পর্কিত উপপাদ্য (Theorems on Angles in a Circle)',
    description: 'Theorems showing the angle at the center is double the angle at the circumference.'
  },
  {
    id: 'math-8',
    subjectId: 'math',
    title: '৮. লম্ব বৃত্তাকার চোঙ (Right Circular Cylinder)',
    description: 'Curved surface area, total surface area, and volume computations of solid or hollow cylinders.'
  },
  {
    id: 'math-9',
    subjectId: 'math',
    title: '৯. দ্বিঘাত করণী (Quadratic Surds)',
    description: 'Simplifying pure and mixed quadratic surds, conjugate surds, and rationalization.'
  },
  {
    id: 'math-10',
    subjectId: 'math',
    title: '১০. বৃত্তস্থ চতুর্ভুজ সংক্রান্ত উপপাদ্য (Theorems on Cyclic Quadrilateral)',
    description: 'Theorems showing opposite angles of a cyclic quadrilateral are supplementary.'
  },
  {
    id: 'math-11',
    subjectId: 'math',
    title: '১১. বৃত্তের স্পর্শক অঙ্কন (Construction of Tangent to a Circle)',
    description: 'Geometric construction of single tangent or a pair of tangents to a circle.'
  },
  {
    id: 'math-12',
    subjectId: 'math',
    title: '১২. গোলক (Sphere)',
    description: 'Formula for surface area and volume of solid/hollow spheres and hemispheres.'
  },
  {
    id: 'math-13',
    subjectId: 'math',
    title: '১৩. ভেদ (Variation)',
    description: 'Direct variation, inverse variation, joint variation theorems and mathematical application.'
  },
  {
    id: 'math-14',
    subjectId: 'math',
    title: '১৪. অংশীদারি কারবার (Partnership Business)',
    description: 'Simple and compound partnership business, profit sharing ratio based on capital and time.'
  },
  {
    id: 'math-15',
    subjectId: 'math',
    title: '১৫. বৃত্তের স্পর্শক সংক্রান্ত উপপাদ্য (Theorems on Tangents to a Circle)',
    description: 'Tangent is perpendicular to the radius through the point of contact theorems.'
  },
  {
    id: 'math-16',
    subjectId: 'math',
    title: '১৬. লম্ব বৃত্তাকার শঙ্কু (Right Circular Cone)',
    description: 'Slant height, curved surface area, total surface area and volume of cones.'
  },
  {
    id: 'math-17',
    subjectId: 'math',
    title: '১৭. পরিবৃত্ত ও অন্তর্বৃত্ত অঙ্কন (Circumcircle and Incircle Construction)',
    description: 'Geometric construction steps for placing circumcircles and incircles inside triangles.'
  },
  {
    id: 'math-18',
    subjectId: 'math',
    title: '১৮. সদৃশতা (Similarity)',
    description: 'Properties of similar geometric figures, Thales theorem, similarity of triangles.'
  },
  {
    id: 'math-19',
    subjectId: 'math',
    title: '১৯. বিভিন্ন ঘনবস্তু সংক্রান্ত বাস্তব সমস্যা (Real-life Problems on Solids)',
    description: 'Solving composite volume, melting, casting, and combined solid shapes puzzles.'
  },
  {
    id: 'math-20',
    subjectId: 'math',
    title: '২০. ত্রিকোণমিতি: কোণ পরিমাপের ধারণা (Measurement of Trigonometric Angle)',
    description: 'Sexagesimal (degree) and circular (radian) systems of measurements and conversions.'
  },
  {
    id: 'math-21',
    subjectId: 'math',
    title: '২১. মধ্যসমানুপাতী অঙ্কন (Geometric Mean Proportional Construction)',
    description: 'Geometric construction to draw mean proportionals and finding square roots of integers.'
  },
  {
    id: 'math-22',
    subjectId: 'math',
    title: '২২. পিথাগোরাসের উপপাদ্য (Pythagoras Theorem)',
    description: 'Proof of Pythagoras theorem, converse theorems, and simple numerical problems.'
  },
  {
    id: 'math-23',
    subjectId: 'math',
    title: '২৩. ত্রিকোণমিতিক অনুপাত ও অভেদাবলী (Trigonometric Ratios and Identities)',
    description: 'Ratios like sin, cos, tan, cosec, sec, cot, and basic trigonometric identity relations.'
  },
  {
    id: 'math-24',
    subjectId: 'math',
    title: '২৪. পূরক কোণের ত্রিকোণমিতিক অনুপাত (Ratios of Complementary Angles)',
    description: 'Trigonometric functions of angles of the type (90° - θ) and identities.'
  },
  {
    id: 'math-25',
    subjectId: 'math',
    title: '২৫. ত্রিকোণমিতিক অনুপাতের প্রয়োগ: উচ্চতা ও দূরত্ব (Heights & Distances)',
    description: 'Angles of elevation and depression, solving real-world height, width, and distance coordinates.'
  },
  {
    id: 'math-26',
    subjectId: 'math',
    title: '২৬. রাশিবিজ্ঞান: গড়, মধ্যমা, ওজাইভ, সংখ্যাগুরুমান (Statistics)',
    description: 'Calculation of Mean (Direct, Assumed Mean, Step Deviation), Median, Mode, and plotting Ogives.'
  },

  // 2. Physical Science and Environment Chapters
  {
    id: 'phys-1',
    subjectId: 'phys',
    title: '১. পরিবেশের জন্য ভাবনা (Concerns about our Environment)',
    description: 'Structure of the atmosphere, greenhouse effect, ozone layer hole, non-conventional energy (biomass, wind).'
  },
  {
    id: 'phys-2',
    subjectId: 'phys',
    title: '২. গ্যাসের আচরণ (Behaviour of Gases)',
    description: 'Boyle\'s law, Charles\'s law, combined gas equation, Avogadro\'s law, Ideal Gas equation PV = nRT.'
  },
  {
    id: 'phys-3',
    subjectId: 'phys',
    title: '৩. রাসায়নিক গণনা (Chemical Calculations)',
    description: 'Law of conservation of mass, molecular mass stoichiometry, finding reactant weights and product volumes.'
  },
  {
    id: 'phys-4',
    subjectId: 'phys',
    title: '৪. তাপের ঘটনাসমূহ (Thermal Phenomena)',
    description: 'Real and apparent expansion of liquids, thermal expansion of solids and gases, thermal conductivity.'
  },
  {
    id: 'phys-5',
    subjectId: 'phys',
    title: '৫. আলো (Light)',
    description: 'Spherical mirrors, refraction, Snell\'s law, lenses, dispersion, electromagnetic spectrum, scattering.'
  },
  {
    id: 'phys-6',
    subjectId: 'phys',
    title: '৬. চলতড়িৎ (Current Electricity)',
    description: 'Coulomb\'s law, electric potential, Ohm\'s law, resistivity, series/parallel combinations, heating effects, household wiring.'
  },
  {
    id: 'phys-7',
    subjectId: 'phys',
    title: '৭. পরমাণুর নিউক্লিয়াস (Atomic Nucleus)',
    description: 'Radioactivity, alpha/beta/gamma emissions, nuclear binding energy, nuclear fission and fusion.'
  },
  {
    id: 'phys-8-1',
    subjectId: 'phys',
    title: '৮.১ পর্যায়সারণী ও মৌলদের ধর্মের পর্যায়বৃত্ততা (Periodic Table)',
    description: 'Mendeleev and Modern periodic tables, electronegativity, ionization energy trends.'
  },
  {
    id: 'phys-8-2',
    subjectId: 'phys',
    title: '৮.২ আয়নীয় ও সমযোজী বন্ধন (Ionic and Covalent Bonding)',
    description: 'Lewis dot formulas, electrovalent and covalent bond formations, properties comparison.'
  },
  {
    id: 'phys-8-3',
    subjectId: 'phys',
    title: '৮.৩ তড়িৎপ্রবাহ ও রাসায়নিক বিক্রিয়া (Electricity & Chemical Reactions)',
    description: 'Electrolytes, voltameter, electrolysis of water and copper sulfate, electroplating rules (gold, nickel).'
  },
  {
    id: 'phys-8-4',
    subjectId: 'phys',
    title: '৮.৪ পরীক্ষাগার ও রাসায়নিক শিল্পে অজৈব রসায়ন (Inorganic Chemistry)',
    description: 'Laboratory production of Ammonia (NH3), Hydrogen Sulfide (H2S), Nitrogen (N2), Haber and Contact industrial synthesis.'
  },
  {
    id: 'phys-8-5',
    subjectId: 'phys',
    title: '৮.৫ ধাতুবিদ্যা (Metallurgy)',
    description: 'Ores of Aluminium, Iron, Copper, Zinc, alloy compositions, and rust prevention methods.'
  },
  {
    id: 'phys-8-6',
    subjectId: 'phys',
    title: '৮.৬ জৈব রসায়ন (Organic Chemistry)',
    description: 'Isomerism, IUPAC nomenclature of alkanes, alkenes, alkynes, polymer materials (PVC, polythene), biodegradable polymers.'
  },

  // 3. Life Science and Environment Chapters
  {
    id: 'life-1',
    subjectId: 'life',
    title: '১. জীবজগতে নিয়ন্ত্রণ ও সমন্বয় (Control & Coordination in Organisms)',
    description: 'Plant movements (tropic, nastic), plant hormones (auxin, gibberellin), animal hormones (thyroxine, insulin), nervous system, human eye.'
  },
  {
    id: 'life-2',
    subjectId: 'life',
    title: '২. জীবনের প্রবাহমানতা (Continuity of Life)',
    description: 'Cell division, chromosome layout, mitosis vs meiosis differences, sexual and asexual reproduction, life cycle alternation.'
  },
  {
    id: 'life-3',
    subjectId: 'life',
    title: '৩. বংশগতি এবং কয়েকটি সাধারণ জিনগত রোগ (Heredity & Genetic Diseases)',
    description: 'Mendel\'s genetics laws, monohybrid and dihybrid crosses, Thalassemia, Hemophilia and Color Blindness details.'
  },
  {
    id: 'life-4',
    subjectId: 'life',
    title: '৪. অভিব্যক্তি ও অভিযোজন (Evolution & Adaptation)',
    description: 'Lamarckism, Darwinism, evolutionary structures, adaptation of Cactus, Sundari, Pigeon air sac, Honeybee.'
  },
  {
    id: 'life-5',
    subjectId: 'life',
    title: '৫. পরিবেশ, তার সম্পদ এবং তাদের সংরক্ষণ (Environment & Conservation)',
    description: 'Nitrogen cycle, biomagnification, greenhouse gases, national parks, biosphere reserves (Sunderban).'
  },

  // 4. Geography and Environment Chapters
  {
    id: 'geo-1',
    subjectId: 'geo',
    title: '১. বহির্জাত প্রক্রিয়া ও সৃষ্ট ভূমিরূপ (Exogenetic Processes & Resultant Landforms)',
    description: 'Erosional and depositional activities of Rivers, Glaciers, and Winds.'
  },
  {
    id: 'geo-2',
    subjectId: 'geo',
    title: '২. বায়ুমণ্ডল (Atmosphere)',
    description: 'Structure, radiation heat budget, global pressure belts, planetary winds, monsoon, cyclones.'
  },
  {
    id: 'geo-3',
    subjectId: 'geo',
    title: '৩. বারিমণ্ডল (Hydrosphere)',
    description: 'Ocean currents (Warm vs Cold), tide mechanics, syzygy, spring and neap tides.'
  },
  {
    id: 'geo-4',
    subjectId: 'geo',
    title: '৪. বর্জ্য ব্যবস্থাপনা (Waste Management)',
    description: 'Biodegradable and non-biodegradable waste, segregation, three R\'s, sanitary landfills, recycling.'
  },
  {
    id: 'geo-5-1',
    subjectId: 'geo',
    title: '৫.১ ভারতের প্রাকৃতিক পরিবেশ (India - Physical Geography)',
    description: 'Physiography of India, climate, major river basins (Ganga, Indus, Brahmaputra), soil types, natural flora.'
  },
  {
    id: 'geo-5-2',
    subjectId: 'geo',
    title: '৫.২ ভারতের অর্থনৈতিক পরিবেশ (India - Economic Geography)',
    description: 'Indian agriculture crops, iron and steel industry, petro-chemical plants, IT clusters, transport grids.'
  },
  {
    id: 'geo-6',
    subjectId: 'geo',
    title: '৬. উপগ্রহ চিত্র ও ভূবৈচিত্র্যসূচক মানচিত্র (Satellite Imagery & Maps)',
    description: 'Active vs passive sensors, map scales, contour lines interpretation, and topographical grids.'
  },

  // 5. History and Environment Chapters
  {
    id: 'hist-1',
    subjectId: 'hist',
    title: '১. ইতিহাসের ধারণা (Ideas of History)',
    description: 'Modern historiography, social history, history of sports, foodways, performing arts, and subaltern records.'
  },
  {
    id: 'hist-2',
    subjectId: 'hist',
    title: '২. সংস্কার: বৈশিষ্ট্য ও পর্যালোচনা (Reform: Characteristics & Observations)',
    description: '19th century newspapers (Somprakash, Bamabodhini), Brahmo movement, Western education growth, Calcutta Medical College.'
  },
  {
    id: 'hist-3',
    subjectId: 'hist',
    title: '৩. প্রতিরোধ ও বিদ্রোহ (Resistance and Rebellion: Characteristics & Analyses)',
    description: 'Chuar, Santhal, Sannyasi-Fakir, Indigo, Kol, Wahabi, Munda, and Faraizi rebellions in Bengal.'
  },
  {
    id: 'hist-4',
    subjectId: 'hist',
    title: '৪. সঙ্ঘবদ্ধতার গোড়ার কথা (Early Collective Action: Characteristics & Analyses)',
    description: 'Revolt of 1857, Queen Victoria\'s proclamation of 1858, early political associations, Anandamath and Gora.'
  },
  {
    id: 'hist-5',
    subjectId: 'hist',
    title: '৫. বিকল্প চিন্তা ও উদ্যোগ (Alternative Ideas and Initiatives)',
    description: 'Bengali printing trade (U. Ray & Sons), technical education (NCE, Jadavpur), scientific institutes (Bose Institute).'
  },
  {
    id: 'hist-6',
    subjectId: 'hist',
    title: '৬. বিশ শতকে কৃষক, শ্রমিক ও বামপন্থী আন্দোলন (Peasant & Labour Movements)',
    description: 'Non-cooperation, Civil disobedience, Quit India and left movements, AIKS, and Tebhaga.'
  },
  {
    id: 'hist-7',
    subjectId: 'hist',
    title: '৭. ভারতে নারী, ছাত্র ও প্রান্তিক আন্দোলন (Women, Student & Marginal Movements)',
    description: 'Armed secret revolutionary societies, Pritilata, Surya Sen, Dipali Sangha, Namasudra and Dalit movements.'
  },
  {
    id: 'hist-8',
    subjectId: 'hist',
    title: '৮. উত্তর-ঔপনিবেশিক ভারত (Post-Colonial India (1947–1964))',
    description: 'Refugee crisis, integration of Hyderabad and Kashmir, language reorganization of states, Nehru-Liaquat pact.'
  },

  // 6. First Language (Bengali) Chapters
  // Prose (গদ্য)
  {
    id: 'lang1-p1',
    subjectId: 'lang1',
    title: 'Prose — Gyan-Chokkhu (জ্ঞানচক্ষু) — Ashapurna Devi',
    description: 'তপনের সাহিত্যচর্চার প্রয়াস, গল্প লেখার অনুভূতি এবং লেখক ছোটমেসো কর্তৃক তা ‘সন্ধ्याতারা’ পত্রিকায় প্রকাশের ঘটনাপ্রবাহের সামাজিক সত্যতা।'
  },
  {
    id: 'lang1-p2',
    subjectId: 'lang1',
    title: 'Prose — Pathere Dabi (পথের দাবী) — Sarat Chandra Chattopadhyay',
    description: 'গিরীশ মহাপাত্রের অদ্ভুত সাজপোশাক ও আচরণ, অপূর্ব ও রামদাসের কথোপকথন এবং বিপ্লবী সব্যসাচী মল্লিকের খোঁজে পুলিশের তল্লাশি।'
  },
  {
    id: 'lang1-p3',
    subjectId: 'lang1',
    title: 'Prose — Odhikari (অধিকারী) / Chhutir Dine (ছুটির দিনে)',
    description: 'সাহিত্য পাঠ্যাংশের বিশেষ সংকলন এবং এর অন্তর্নিহিত সমাজবাস্তবতা ও মনস্তত্ত্বের রূপরেখা।'
  },
  {
    id: 'lang1-p4',
    subjectId: 'lang1',
    title: 'Prose — Bangla Bhashay Bigyan (বাংলা ভাষায় বিজ্ঞান) — Rajshekhar Basu',
    description: 'বাংলায় বিজ্ঞান রচনার সমস্যা, পারিভাষিক শব্দের অভাব এবং বিজ্ঞান মনস্কতা গঠনের প্রয়োজনীয় পদক্ষেপ।'
  },
  {
    id: 'lang1-p5',
    subjectId: 'lang1',
    title: 'Prose — Nodir Bidroho (নদীর বিদ্রোহ) — Manik Bandopadhyay',
    description: 'স্টেশন মাস্টার নদেরচাঁদের নদীর প্রতি অস্বাভাবিক ভালোবাসা, নদীর বাঁধ ভাঙার আকাঙ্ক্ষা এবং যন্ত্রসভ্যতার নির্মম সত্য।'
  },
  // Poetry (কবিতা)
  {
    id: 'lang1-po1',
    subjectId: 'lang1',
    title: 'Poetry — Oshukhi Ekjon (অসুখী একজন) — Pablo Neruda',
    description: 'যুদ্ধের বীভৎসতা, বাড়ি ও শহরের ধ্বংসসাধন এবং অপেক্ষারতা সেই মেয়েটির অবিনাশী প্রেম ও প্রেমের অমরত্ব।'
  },
  {
    id: 'lang1-po2',
    subjectId: 'lang1',
    title: 'Poetry — Ay Aro Bedhe Bedhe Thaki (আয় আরো বেঁধে বেঁধে থাকি) — Shankha Ghosh',
    description: 'বিপন্ন ও আশ্রয়হীন মানুষের চরম অস্তিত্বের সংকট, একতাবদ্ধভাবে জীবনের পথে চলার ঐতিহাসিক আহ্বান।'
  },
  {
    id: 'lang1-po3',
    subjectId: 'lang1',
    title: 'Poetry — Abhishek (অভিষেক) — Michael Madhusudan Dutt',
    description: 'মেঘনাদ কর্তৃক যুদ্ধযাত্রার চরম সঙ্কল্প, লঙ্কার প্রমোদ উদ্যানে লক্ষ্মী দেবীর ছদ্মবেশে লঙ্কার দুঃখ প্রকাশ।'
  },
  {
    id: 'lang1-po4',
    subjectId: 'lang1',
    title: 'Poetry — Pralayollas (প্রলয়োল্লাস) — Kazi Nazrul Islam',
    description: 'মহাকালের ঝঞ্ঝার মাঝে যুবশক্তির জেগে ওঠার আহ্বান এবং ধ্বংসের মধ্য দিয়ে নতুনের সৃষ্টি ও মুক্তির বার্তা।'
  },
  {
    id: 'lang1-po5',
    subjectId: 'lang1',
    title: 'Poetry — Sindhutire (সিন্ধুতীরে) — Syed Alaol',
    description: 'সমুদ্রের তীরে পদ্মাবতীর সংজ্ঞাহীন দেহ প্রাপ্তি এবং চন্দ্রমুখী সখীদের আন্তরিক প্রচেষ্টায় জীবন ফিরে পাওয়ার আখ্যান।'
  },
  {
    id: 'lang1-po6',
    subjectId: 'lang1',
    title: 'Poetry — Tomake Bhalobashi (তোমাকে ভালোবাসি) — Joy Goswami',
    description: 'আবেগপ্রবণ ভালোবাসা ও সমকালীন জটিল জীবন প্রবাহে ব্যক্তির আত্মিক সংযোগ ও অনুভূতির কাব্যিক প্রকাশ।'
  },
  // Supplementary / Rapid Reader (সহায়ক পাঠ)
  {
    id: 'lang1-koni',
    subjectId: 'lang1',
    title: 'Supplementary — Koni (কোনি) — Moti Nandi',
    description: 'গঙ্গার ঘাটে সাঁতারুর সন্ধান, ক্ষিতীশ সিনহার কঠোর প্রশিক্ষণ এবং কোনির জাতীয় পর্যায়ের সাঁতার প্রতিযোগিতার রোমাঞ্চকর লড়াই।'
  },
  // Grammar & Writing
  {
    id: 'lang1-grammar',
    subjectId: 'lang1',
    title: 'বাংলা ব্যাকরণ (Bengali Grammar & Linguistics)',
    description: 'কারক ও অকারক সম্পর্ক, সমাস, বাক্য প্রকরণ (সরল, জটিল, যৌগিক), বাচ্য ও বাচ্যের রূপান্তর।'
  },
  {
    id: 'lang1-writing',
    subjectId: 'lang1',
    title: 'নির্মিতি ও প্রতিবেদন লিখন (Bengali Composition Skills)',
    description: 'কাল্পনিক সংলাপ রচনা, সংবাদপত্র প্রতিবেদন রচনা, ইংরেজি থেকে বাংলায় অনুবাদ (বঙ্গানুবাদ)।'
  },

  // 7. Second Language (English) Chapters
  {
    id: 'lang2-l1',
    subjectId: 'lang2',
    title: "Lesson 1: Father's Help — R.K. Narayan",
    description: "Swami's excuses for not going to school, his father's challenging letter to the headmaster, and Swami's internal conflict regarding Samuel."
  },
  {
    id: 'lang2-l2',
    subjectId: 'lang2',
    title: 'Lesson 2: Fable — Ralph Waldo Emerson',
    description: 'A poetic dialogue between a mountain and a squirrel discussing spatial equality, individual significance, and talents.'
  },
  {
    id: 'lang2-l3',
    subjectId: 'lang2',
    title: 'Lesson 3: The Passing Away of Bapu — Nayantara Sehgal',
    description: "Personal recount of Mahatma Gandhi's death, the funeral procession, internal grief, and finding hope in his legacy."
  },
  {
    id: 'lang2-l4',
    subjectId: 'lang2',
    title: 'Lesson 4: My Own True Family — Ted Hughes',
    description: "A child's magical dream in an oakwood, an encounter with the oak-trees speaking of mankind's cruelty and the promise to plant more trees."
  },
  {
    id: 'lang2-l5',
    subjectId: 'lang2',
    title: 'Lesson 5: Our Runaway Kite — Lucy Maud Montgomery',
    description: "Life on Big Half Moon island, building a beautiful red kite, losing it, and how the kite miraculously reunited long-lost relatives."
  },
  {
    id: 'lang2-l6',
    subjectId: 'lang2',
    title: 'Lesson 6: Sea Fever — John Masefield',
    description: 'A passionate lyric poem expressing the speaker\'s irresistible call to return to the lonely sea, vagrant gypsy life, and sailing.'
  },
  {
    id: 'lang2-l7',
    subjectId: 'lang2',
    title: 'Lesson 7: The Cat — Andrew Barton Paterson',
    description: "Humorous and deep exploration of a cat's real personality, daily struggles, domestic diplomacy, and active nightlife."
  },
  {
    id: 'lang2-l8',
    subjectId: 'lang2',
    title: 'Lesson 8: The Snail — William Cowper',
    description: "Detailed poetic observation of the snail's self-contained and secure life within its house, shunning danger and excess."
  },
  {
    id: 'lang2-grammar',
    subjectId: 'lang2',
    title: 'English Grammar & Vocabulary Rules',
    description: 'Voice change, Narration change, Clauses (joining/splitting), Prepositions & Articles, Phrasal Verbs list.'
  },
  {
    id: 'lang2-writing',
    subjectId: 'lang2',
    title: 'Composition & Formal Writing Tasks',
    description: 'Formal Letter draft, Editorial Letter, Paragraph writing, Newspaper Report, Biography, Process writing.'
  }
];

export const INITIAL_MCQS: MCQ[] = [
  // Geography -> Chapter 1 (Exogenetic processes)
  {
    id: 'geo-1-mcq-1',
    subjectId: 'geo',
    chapterId: 'geo-1',
    question: 'যে প্রক্রিয়ার দ্বারা ভূপৃষ্ঠের উচ্চতা বৃদ্ধি পায়, তাকে কী বলে?',
    options: [
      'অবরোহণ প্রক্রিয়া (Degradation)',
      'আরোহণ প্রক্রিয়া (Aggradation)',
      'আবহবিকার (Weathering)',
      'নগ্নীভবন (Denudation)'
    ],
    correctAnswerIndex: 1,
    explanation: 'নদীর পলি বা হিমবাহের সঞ্চয় কার্যের ফলে ভূপৃষ্ঠে বালি-নুড়ি জমে উচ্চতা বৃদ্ধি পাওয়ার প্রক্রিয়াকে আরোহণ (Aggradation) বলে।'
  },
  // Geography -> Chapter 2 (Atmosphere)
  {
    id: 'geo-2-mcq-1',
    subjectId: 'geo',
    chapterId: 'geo-2',
    question: 'বায়ুমণ্ডলের কোন্ স্তরে বেতার তরঙ্গ প্রতিফলিত হয়ে ফিরে আসে?',
    options: [
      'মেসোস্ফিয়ার',
      'স্ট্র্যাটোস্ফিয়ার',
      'আয়নোস্ফিয়ার / থার্মোস্ফিয়ার',
      'এক্সোস্ফিয়ার'
    ],
    correctAnswerIndex: 2,
    explanation: 'আয়নোস্ফিয়ারে আয়নিত কণা উপস্থিত থাকার ফলে বেতার তরঙ্গ প্রতিফলিত হয়ে পৃথিবীতে ফিরে আসতে পারে।'
  },
  {
    id: 'geo-2-mcq-2',
    subjectId: 'geo',
    chapterId: 'geo-2',
    question: 'ক্যারিবিয়ান সাগরে সৃষ্ট তীব্র ক্রান্তীয় ঘূর্ণবাতকে কী বলা হয়?',
    options: [
      'টাইফুন (Typhoon)',
      'হারিকেন (Hurricane)',
      'টর্নেডো (Tornado)',
      'উইলি-উইলি (Willy-Willy)'
    ],
    correctAnswerIndex: 1,
    explanation: 'পশ্চিম ভারতীয় দ্বীপপুঞ্জ বা ক্যারিবিয়ান সাগরে সৃষ্ট মারাত্মক শক্তিশালী ক্রান্তীয় ঘূর্ণবাতকে হারিকেন বলে।'
  },

  // History -> Chapter 1 (Ideas of History)
  {
    id: 'hist-1-mcq-1',
    subjectId: 'hist',
    chapterId: 'hist-1',
    question: 'ভারতে প্রথম ফুটবল খেলা কারা প্রবর্তন করেন?',
    options: [
      'ইংরেজরা',
      'ফরাসীরা',
      'ওলন্দাজরা',
      'পর্তুগিজরা'
    ],
    correctAnswerIndex: 0,
    explanation: 'উনিশ শতকের মাঝামাঝি সময়ে ব্রিটিশ সেনানায়ক ও সাহেবরা ভারতে তথা কলকাতায় প্রথম ফুটবল খেলার প্রচলন ঘটান।'
  },
  // History -> Chapter 2 (Reform)
  {
    id: 'hist-2-mcq-1',
    subjectId: 'hist',
    chapterId: 'hist-2',
    question: 'কলকাতা মেডিকেল কলেজ কত সালে আনুষ্ঠানিকভাবে প্রতিষ্ঠিত হয়?',
    options: [
      '১৮৩৫ সালে',
      '১৮২৪ সালে',
      '১৮৫৭ সালে',
      '১৮৮৪ সালে'
    ],
    correctAnswerIndex: 0,
    explanation: 'কলকাতা মেডিকেল কলেজ লর্ড উইলিয়াম বেন্টিঙ্কের উদ্যোগে ১৮৩৫ সালে প্রতিষ্ঠিত হয়।'
  },

  // Physical Science -> Chapter 1 (Environment Concerns)
  {
    id: 'phys-1-mcq-1',
    subjectId: 'phys',
    chapterId: 'phys-1',
    question: 'বায়ুমণ্ডলের কোন স্তরে সমস্ত ঝড়-বৃষ্টি ও মেঘের মেঘলাভাব দেখা যায়?',
    options: [
      'স্ট্র্যাটোস্ফিয়ার',
      'ট্রপোস্ফিয়ার',
      'মেসোস্ফিয়ার',
      'থার্মোস্ফিয়ার'
    ],
    correctAnswerIndex: 1,
    explanation: 'ট্রপোস্ফিয়ারে ধূলিকণা ও জলীয় বাষ্প প্রচুর থাকায় একে অশান্ত বা ক্ষুব্ধ মণ্ডল বলা হয়।'
  },
  {
    id: 'phys-1-mcq-2',
    subjectId: 'phys',
    chapterId: 'phys-1',
    question: 'ওজোন স্তর (Ozone Layer) ধ্বংসে প্রধান কোন气体টির অবদান সবচেয়ে বেশি?',
    options: [
      'CO2',
      'CH4',
      'CFC (ক্লোরোফ্লুরোকার্বন)',
      'N2O'
    ],
    correctAnswerIndex: 2,
    explanation: 'CFC থেকে নির্গত সক্রিয় ক্লোরিন পরমাণু ওজোন গ্যাস স্তর ক্ষয় করাতে দায়ী থাকে।'
  },

  // Life Science -> Chapter 1 (Control and Coordination)
  {
    id: 'life-1-mcq-1',
    subjectId: 'life',
    chapterId: 'life-1',
    question: 'উদ্ভিদের ট্রপিক চলন (Tropic Movement) নিয়ন্ত্রণে কোন হরমোনের প্রভাব মুখ্য?',
    options: [
      'জিব্বেরেলিন',
      'অক্সিন',
      'সাইটোকাইনিন',
      'ইথিলিন'
    ],
    correctAnswerIndex: 1,
    explanation: 'উদ্ভিদের কাণ্ড ও মূলের অগ্রভাগে অবস্থিত অক্সিন হরমোন ট্রপিক চলন সম্পন্ন করে।'
  },

  // Mathematics -> Chapter 2 (Simple Interest)
  {
    id: 'math-2-mcq-1',
    subjectId: 'math',
    chapterId: 'math-2',
    question: 'বার্ষিক r% সরল সুদের হারে কোনো মূলধনের t বছরের সুদ I টাকা হলে, সঠিক সমীকরণটি কোনটি?',
    options: [
      'I = Ptr / 100',
      'P = Itr / 100',
      'I = 100Ptr',
      'কোনোটিই নয়'
    ],
    correctAnswerIndex: 0,
    explanation: 'সরল সুদের মূল সূত্রানুযায়ী সুদ I = Ptr / 100, যেখানে P হলো আসল বা মূলধন সংগ্রহ।'
  },

  // First Language Bengali -> Chapter 6 (Bengali Grammar)
  {
    id: 'lang1-6-mcq-1',
    subjectId: 'lang1',
    chapterId: 'lang1-grammar',
    question: 'বাংলা ব্যাকরণ অনুযায়ী পদ কয় প্রকার ও কী কী?',
    options: [
      '৩ প্রকার',
      '৫ প্রকার (বিশেষ্য, বিশেষণ, সর্বনাম, অব্যয়, ক্রিয়া)',
      '৪ প্রকার',
      '২ প্রকার'
    ],
    correctAnswerIndex: 1,
    explanation: 'বাংলা ব্যাকরণ অনুযায়ী পদ মোট ৫ প্রকার যথা বিশেষ্য, বিশেষণ, সর্বনাম, অব্যয় ও ক্রিয়া।'
  },

  // Second Language English -> Chapter 3 (English Grammar)
  {
    id: 'lang2-3-mcq-1',
    subjectId: 'lang2',
    chapterId: 'lang2-grammar',
    question: 'Identify the correct passive voice: "The chef cooked a special meal."',
    options: [
      'A special meal was cooked by the chef.',
      'A special meal is cooked by the chef.',
      'The chef was cooking a special meal.',
      'A special meal had been cooked by the chef.'
    ],
    correctAnswerIndex: 0,
    explanation: 'The sentence is in simple past tense, so passive voice requires "was/were + past participle (cooked)".'
  }
];

export const INITIAL_LAQS: LAQ[] = [
  // Geography -> Chapter 1
  {
    id: 'geo-1-laq-1',
    subjectId: 'geo',
    chapterId: 'geo-1',
    question: 'নদীর ক্ষয়কার্যের ফলে সৃষ্ট তিনটি প্রধান ভূমিরূপ সচিত্র বর্ণনা করো।',
    keyPoints: [
      'V-আকৃতির উপত্যকা: পার্বত্য অঞ্চলে প্রবল নিম্নক্ষয়ের কারণে গভীর উপত্যকা গঠন।',
      'গিরিখাত (Gorge): বৃষ্টিবহুল পার্বত্য শিলায় গভীর সংকীর্ণ রূপ।',
      'জলপ্রপাত (Waterfall): কঠিন ও কোমল শিলার অসম ক্ষয়ের প্রভাবে খাড়া ঢালে জলের পতন।'
    ],
    sampleAnswer: 'পার্বত্য গতিতে নদীর প্রবল বেগ ও ঘর্ষণ শক্তির ফলে নিম্নক্ষয় ঘটে। প্রধান তিনটি ভূমিরূপ নিম্নরূপ: ১) ভি ও আই-আকৃতির নদী উপত্যকা: পার্বত্য অংশে নদী প্রবল বেগে নিম্নক্ষয় করে এবং দুই পাশের মাটি ধসে ভি-আকৃতি ধারণ করে। ২) গিরিখাত ও ক্যানিয়ন: অতি গভীর পার্বত্য গিরিপথকে গিরিখাত এবং শুষ্ক অঞ্চলের খাড়া গিরিখাতকে ক্যানিয়ন বলে। ৩) জলপ্রপাত: নদীর গতিপথে কঠিন ও নরম শিলাস্তর ক্রমান্বয়ে থাকলে নদী নিচের নরম শিলা বেশি ক্ষয় করে জলকে উপর থেকে খাড়াভাবে নিচে পড়তে বাধ্য করে।'
  },

  // History -> Chapter 2
  {
    id: 'hist-2-laq-1',
    subjectId: 'hist',
    chapterId: 'hist-2',
    question: 'নারী শিক্ষা বিস্তারে বা সমাজ সংস্কারে ঈশ্বরচন্দ্র বিদ্যাসাগরের অবদান সংক্ষেপে লেখো।',
    keyPoints: [
      'বেথুন স্কুলের প্রতিষ্ঠা ও সখ্যতা (১৮৪৯)',
      'স্ত্রীশিক্ষা বিধায়নী সভার মাধ্যমে জেলায় জেলায় স্কুল প্রতিষ্ঠা',
      'ব্যক্তিগত অর্থে বালিকা বিদ্যালয়ের ব্যয়ভার বহন'
    ],
    sampleAnswer: 'ঊনবিংশ শতকের বাংলায় নারী শিক্ষার প্রসারে ঈশ্বরচন্দ্র বিদ্যাসাগরের অবদান ছিল যুগান্তকারী। তিনি বেথুন স্কুল প্রতিষ্ঠায় অন্যতম পৃষ্ঠপোষক ছিলেন। তিনি নদীয়া, মেদিনীপুর, হুগলি ও বর্ধমান জেলায় পরিদর্শক থাকাকালীন নিজের উদ্যোগে ও খরচে আনুমানিক ৩৫টি বালিকা বিদ্যালয় স্থাপন করেন। সমাজ সংস্কার ও কুসংস্কার মোচনে বালিকাদের সাধারণ শিক্ষার বিকাশে তার ঐতিহাসিক অবদান স্মরণীয়।'
  }
];
