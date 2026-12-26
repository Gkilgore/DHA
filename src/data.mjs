// Everything the pages say about services, projects and posts. Edit here, then run: npm run build
export const site = {
  origin: 'https://www.dhacontracting.com',
  phone: '(845) 826-5862', tel: 'tel:+18458265862', email: 'Dylan@dhacontracting.com',
  states: ['New Jersey', 'New York', 'Connecticut', 'Pennsylvania'], // where DHA is licensed and insured
  street: '15 Boulder Trail', town: 'Mahwah, NJ 07430',
  instagram: 'https://www.instagram.com/dha_contracting',
  facebook: 'https://www.facebook.com/p/DHA-Contracting-LLC-100079080518450/',
};

const P = 'assets/img/portfolio/', D = 'assets/img/Service_Detail_Pages/', A = 'assets/img/job_archive_photos/', S = 'assets/img/site/', T = 'assets/img/Serv_Thmbs/';

/* `select` is the option the quote form starts on. Its values must match the list in contact.php. */
export const services = [
  { file: 'Service-details_Scoreboards.html', name: 'Scoreboards', select: 'Scoreboard', filter: 'filter-score',
    title: 'Scoreboard Installation in NJ, NY, CT & PA | DHA Contracting', type: 'Scoreboard installation',
    desc: 'Indoor and outdoor scoreboard installation for schools, colleges and towns in NJ, NY, CT and PA. Daktronics, Nevco and other major brands.',
    intro: 'We install indoor and outdoor scoreboards for schools, colleges and towns in New Jersey, New York, Connecticut and Pennsylvania.',
    hero: [S + 'vikings.jpg', 'Vikings field scoreboard with a video panel'],
    lines: [
      ['Outdoor', 'Football, baseball, softball, soccer and lacrosse boards, on new steel or an existing structure.'],
      ['Indoor', 'Basketball and swimming boards, with player stat panels if you want them.'],
      ['Pricing', 'We get quotes from more than one manufacturer so you can compare.'],
      ['Custom boards', "If a stock board won't work, we help the manufacturer design one that does."],
    ],
    photos: [[S + 'union-wide.jpg', 'Union Farmers football scoreboard'], [D + 'Scoreboard/6.jpg', 'Golden Mules gym scoreboard with player stat panels'], [D + 'Scoreboard/8.jpg', 'Four-sided scoreboard hanging in a gym'], [D + 'Scoreboard/7.jpg', 'Hawks football scoreboard with an arched sign'], [D + 'Scoreboard/2.jpg', 'Bears baseball scoreboard in memory of Ricky Finelli'], [D + 'Scoreboard/5.jpg', 'Bulldogs gym scoreboard'], [D + 'Scoreboard/3.jpg', 'Gym scoreboard with player stat panels']],
    related: ['Union_SB', 'PrincetonDay_SB', 'SouthBrunswick_SB'] },

  { file: 'Service-details_Videoboards.html', name: 'Videoboards', select: 'Videoboard', filter: 'filter-video',
    title: 'LED Videoboard Installation for Schools | DHA Contracting', type: 'LED videoboard installation',
    desc: 'LED videoboard installation for stadiums and gyms in NJ, NY, CT and PA, including the footing and steel when a job needs them.',
    intro: 'We install LED videoboards in stadiums and gyms in New Jersey, New York, Connecticut and Pennsylvania, including the footing and steel when you need them.',
    hero: [S + 'horowitz.jpg', 'Lit videoboard at Coach Jerry Horowitz Football Field'],
    lines: [
      ['Games', 'Show the score, replays, live video and player profiles.'],
      ['Sponsors', 'Change ads and sponsor panels whenever you need to.'],
      ['Events', 'Use the field for movie nights and other events.'],
      ['Structure', 'We dig the footing, set the steel and hang the board.'],
    ],
    photos: [[D + 'Videoboard/3.jpg', 'Long Branch Public Schools videoboard'], [D + 'Videoboard/4.jpg', 'Mount Olive videoboard with an arched steel sign'], [D + 'Videoboard/6.jpg', 'Siena videoboard in the arena'], [A + 'videoboard (8).jpg', 'Videoboard at Denny Farrell Riverbank State Park'], [D + 'Videoboard/7.jpg', 'Manhattan Soccer Club videoboard and scoreboard'], [D + 'Videoboard/5.jpg', 'Harrisville Pirates gym videoboard'], [D + 'Videoboard/2.jpg', 'Madison Area YMCA videoboard']],
    related: ['MtOliveVB', 'Harrisville_VB'] },

  { file: 'Service-details_MsgCenters.html', name: 'Message centers', select: 'Msg Center', filter: 'filter-msg',
    title: 'LED Message Center Installation for Towns & Schools | DHA Contracting', type: 'Programmable message center installation',
    desc: 'LED message center installation for towns, schools and businesses in NJ, NY, CT and PA, including the footing and steel.',
    intro: 'We install programmable LED signs for towns, schools and businesses in New Jersey, New York, Connecticut and Pennsylvania.',
    hero: [S + 'charlotte-valley.jpg', 'Charlotte Valley Central School message center'],
    lines: [
      ['Messages', 'Show text, photos, video and animation.'],
      ['Scheduling', 'Set messages ahead of time. Nobody has to go out and change letters.'],
      ['Footing & steel', 'We pour the footing and build the structure the sign sits on.'],
    ],
    photos: [[A + 'MCenter_8.jpg', 'Borough of Woodcliff Lake message center'], [D + 'MsgCenter/1.jpg', 'Vernon Township message center'], [D + 'MsgCenter/3.jpg', 'Rahway message center'], [D + 'MsgCenter/6.jpg', 'Queensbury Union Free School District message center'], [D + 'MsgCenter/2.jpg', 'Fox Lane Campus message center'], [D + 'MsgCenter/5.jpg', 'Plays-in-the-Park message center'], [D + 'MsgCenter/7.jpg', 'Message center mounted on a brick building']],
    related: ['Aberdeen_MC', 'vernonMC'] },

  { file: 'Service-details_NewStructures.html', name: 'Structures', select: 'New Structure', filter: 'filter-structure',
    title: 'Scoreboard Footings & Steel Structures | DHA Contracting', type: 'Scoreboard footings and steel structures',
    desc: 'DHA Contracting digs and pours footings and puts up the steel that holds scoreboards, videoboards and message centers in NJ, NY, CT and PA.',
    intro: 'We build what holds the board up: footings, steel and suspension systems. We work in New Jersey, New York, Connecticut and Pennsylvania.',
    hero: [S + 'posts.jpg', 'Three steel posts going up beside a DHA truck'],
    lines: [
      ['Footings', 'Excavation, forms, rebar and concrete, including spread footings.'],
      ['Steel', 'Posts and frames for scoreboards, videoboards and message centers.'],
      ['Suspension', 'Systems for displays that hang instead of standing on posts.'],
      ['Existing structures', "We'll look at what you have and recommend keeping it or replacing it."],
    ],
    photos: [[D + 'Structures/5.jpg', 'Three posts braced beside a football field'], [D + 'Structures/4.jpg', 'Rebar cage in a formed footing'], [D + 'Structures/6.jpg', 'Steel posts braced in the rebar'], [A + 'structure (14).jpg', 'DHA digger truck on a field'], [D + 'Structures/2.jpg', 'Posts held in place with wood bracing'], [D + 'Structures/7.jpg', 'Steel frame hung in a gym']],
    related: ['MtOliveVB', 'Aberdeen_MC', 'vernonMC'] },

  { file: 'Service-details_Service.html', name: 'Repair', heading: 'Scoreboard repair', select: 'Repair/Service',
    title: 'Scoreboard Repair in NJ, NY, CT & PA | DHA Contracting', type: 'Scoreboard and videoboard troubleshooting and repair',
    desc: 'Scoreboard repair in NJ, NY, CT and PA. DHA Contracting troubleshoots scoreboards and signs from the major brands, orders parts and does warranty work.',
    intro: 'We repair scoreboards and signs from the major brands in New Jersey, New York, Connecticut and Pennsylvania.',
    hero: [T + 'service_LB.jpg', 'Ladder up at a Long Branch Public Schools scoreboard'],
    lines: [
      ['Troubleshooting', "We find out what's wrong and tell you what it takes to fix it."],
      ['Parts', 'We order the replacement parts and install them.'],
      ['Warranty', 'We do manufacturer warranty work.'],
    ],
    photos: [[D + 'Service/6.jpg', 'Circuit board and wiring inside a scoreboard'], [D + 'Service/3.jpg', 'Ladder up at the Mahwah Thunderbirds scoreboard'], [D + 'Service/5.jpg', 'Vic Kubu Warrior Field scoreboard during service'], [D + 'Service/2.jpg', 'Shabazz Bulldogs gym scoreboard']],
    related: [] },

  { file: 'Service-details_Other.html', name: 'Shot clocks', heading: 'Shot clocks & more', select: 'Other Installation', filter: 'filter-other',
    title: 'Shot Clock Installation for Gyms & Fields | DHA Contracting', type: 'Shot clock and gym equipment installation',
    desc: 'Shot clock installation in NJ, NY, CT and PA. DHA Contracting also installs end-of-period lights, locker room clocks, sound systems and roadway displays.',
    intro: 'We install shot clocks and the other equipment around the scoreboard in New Jersey, New York, Connecticut and Pennsylvania. We also do displays that have nothing to do with sports.',
    hero: [T + 'OtherEOP.jpg', 'Shot clock and end-of-period lights at Yorktown High School'],
    lines: [
      ['Shot clocks', 'Above the backboard or beside the field.'],
      ['End-of-period lights', 'LED strips around the backboard.'],
      ['Locker room clocks', 'So the team knows how much time is left.'],
      ['Sound systems', 'Speakers for gyms and fields.'],
      ['Roadway displays', 'Lane and toll booth signs, like the ones at the Cape May / Lewes Ferry.'],
    ],
    photos: [[D + 'Other/6.jpg', 'Cape May / Lewes Ferry toll booth displays'], [D + 'Other/5.jpg', 'Nevco shot clock reading 90'], [D + 'Other/4.jpg', 'End-of-period lights around a backboard'], [D + 'Other/3.jpg', 'Nevco locker room clock'], [D + 'Other/2.jpg', 'Outdoor shot clock on a blue building']],
    related: ['CapeMayFerry', 'Wagner_CLOCK'] },

  { file: 'Service-details_Rental.html', name: 'Rentals', heading: 'Scoreboard rentals', select: 'Scoreboard Rentals', unlisted: true,
    title: 'Scoreboard Rentals for Events | DHA Contracting', type: 'Temporary scoreboard rentals',
    desc: 'Rent a scoreboard for a season, a tournament or while you wait for a new one. DHA Contracting installs it for you.',
    intro: 'We rent scoreboards for a season, a tournament or as long as you need one.',
    hero: [D + 'Rental/rental1.jpg', 'Scoreboard on the wall of a school gym'],
    lines: [
      ['Full season', 'Football, baseball and other sports.'],
      ['Between boards', 'Use a rental while you wait for a new scoreboard or a new field.'],
      ['Tournaments', 'Add extra scoreboards for a weekend.'],
      ['Setup', 'We install the rental for you.'],
    ],
    photos: [], related: [] },
];

export const projects = [
  { id: 'MtOliveVB', name: 'Mt. Olive High School', short: 'Mt. Olive', title: 'Mount Olive High School Videoboard, NJ | DHA Contracting', line: 'Football videoboard, footing and custom steel, 2022', service: 'Videoboards',
    facts: [['Work', 'Videoboard, footing and custom steel'], ['Location', 'Flanders, NJ'], ['Completed', 'August 23, 2022']],
    text: ['We installed this videoboard at Mt. Olive High School\'s new football stadium. We also poured the spread footing and put up the custom steel structure that holds the board.'],
    photos: [['MOlive_VB/9', 'Mount Olive videoboard showing an American flag'], ['MOlive_VB/2', 'Rebar grid in the excavated footing'], ['MOlive_VB/4', 'Steel posts braced in the rebar'], ['MOlive_VB/3', 'Finished concrete footing'], ['MOlive_VB/6', 'Three steel posts standing on the footing'], ['MOlive_VB/7', 'Mount Olive videoboard lit up'], ['MOlive_VB/8', 'Mount Olive videoboard showing a photo of two children']] },
  { id: 'Union_SB', name: 'Union High School', short: 'Union', title: 'Union High School Football Scoreboard, NJ | DHA Contracting', line: 'Daktronics football scoreboard with an arched sign, 2021', service: 'Scoreboards',
    facts: [['Work', 'Football scoreboard'], ['Location', 'Union, NJ'], ['Equipment', 'Daktronics'], ['Completed', 'April 27, 2021']],
    text: ['We installed this Daktronics football scoreboard at Union High School in New Jersey. The arch across the top carries the school\'s name and logo.'],
    photos: [[S + 'union-wide.jpg', 'Union Farmers football scoreboard'], ['Union_SB/1', 'DHA crane truck lifting the Union scoreboard into place']] },
  { id: 'CapeMayFerry', name: 'Cape May / Lewes Ferry', short: 'Cape May / Lewes Ferry', title: 'Cape May / Lewes Ferry Toll Booth Displays | DHA Contracting', line: 'Daktronics toll booth and lane displays, 2023', service: 'Shot clocks',
    facts: [['Work', 'Toll booth and lane displays'], ['Equipment', 'Daktronics'], ['Completed', 'Spring 2023']],
    text: ['The ferry\'s toll booth was being renovated, and we replaced its old lane displays with a Daktronics system.', 'It has a scrolling text display for alerts, lane markers that show which booths are open, and a large fixed sign across the top.'],
    photos: [[S + 'cape-may.jpg', 'Finished Cape May / Lewes Ferry toll booth displays'], ['capeMayFerry/capeMayFerry4', 'Crew member in a lift working on the toll booth roof'], ['capeMayFerry/capeMayFerry5', 'Lift in front of the toll booth during the installation'], ['capeMayFerry/capeMayFerry2', 'Toll booth with lifts and a work truck'], ['capeMayFerry/capeMayFerry3', 'Cape May / Lewes Ferry sign seen from behind']] },
  { id: 'Aberdeen_MC', name: 'Aberdeen Township', short: 'Aberdeen Township', title: 'Aberdeen Township Message Center, NJ | DHA Contracting', line: 'Daktronics message center, footing and steel, 2020', service: 'Message centers',
    facts: [['Work', 'Message center, footing and steel'], ['Location', 'Aberdeen Township, NJ'], ['Equipment', 'Daktronics'], ['Completed', 'November 16, 2020']],
    text: ['We dug and poured a new spread footing, put up the steel and installed the Daktronics message center on top of it.'],
    photos: [['Aberdeen_MC/4', 'Finished Aberdeen Township message center'], ['Aberdeen_MC/1', 'Footing forms with anchor bolts'], ['Aberdeen_MC/2', 'Finished concrete footing before backfill'], ['Aberdeen_MC/3', 'Aberdeen Township message center from the side']] },
  { id: 'vernonMC', name: 'Vernon Township', short: 'Vernon Township', title: 'Vernon Township Message Center, NJ | DHA Contracting', line: 'Daktronics message center on a new steel structure, 2021', service: 'Message centers',
    facts: [['Work', 'Message center and steel structure'], ['Location', 'Vernon, NJ'], ['Equipment', 'Daktronics'], ['Completed', 'April 3, 2021']],
    text: ['We built a new steel structure for Vernon Township and installed a Daktronics message center on it.'],
    photos: [['Vernon_MC/4', 'Finished Vernon Township message center'], ['Vernon_MC/0', 'Crew member working on the steel frame'], ['Vernon_MC/1', 'Steel frame with ladders on both sides'], ['Vernon_MC/2', 'Finished steel frame'], ['Vernon_MC/3', 'Vernon Township message center before it was turned on']] },
  { id: 'PrincetonDay_SB', name: 'Princeton Day School', short: 'Princeton Day School', title: 'Princeton Day School Scoreboards, NJ | DHA Contracting', line: 'Nevco boards for baseball, softball, soccer and lacrosse', service: 'Scoreboards',
    facts: [['Work', 'Scoreboards for four sports'], ['Location', 'Princeton, NJ'], ['Equipment', 'Nevco']],
    text: ['We installed Nevco scoreboards at Princeton Day School for baseball, softball, soccer and lacrosse, over several visits.'],
    photos: [['PrincetonDay_SB/1', 'Princeton Day School baseball scoreboard'], ['PrincetonDay_SB/2', 'Panthers scoreboard with innings and runs'], ['PrincetonDay_SB/3', 'Jan Baker Field scoreboard'], ['PrincetonDay_SB/4', "Bill Smoyer '60 Field scoreboard"], ['PrincetonDay_SB/5', 'Bob Krueger Field scoreboard']] },
  { id: 'SouthBrunswick_SB', name: 'South Brunswick High School', short: 'South Brunswick', title: 'South Brunswick High School Scoreboards, NJ | DHA Contracting', line: 'Two Daktronics basketball scoreboards, 2020', service: 'Scoreboards',
    facts: [['Work', 'Two basketball scoreboards'], ['Location', 'South Brunswick, NJ'], ['Equipment', 'Daktronics'], ['Completed', 'January 22, 2020']],
    text: ['We installed two Daktronics basketball scoreboards in the South Brunswick High School gym. One of them has panels that show player stats.'],
    photos: [['SouthBrunswick_SB/1', 'South Brunswick Vikings gym scoreboard'], ['SouthBrunswick_SB/2', 'South Brunswick gym scoreboard with player stat panels']] },
  { id: 'Wagner_CLOCK', name: 'Wagner College', short: 'Wagner College', title: 'Wagner College Shot Clocks, NY | DHA Contracting', line: 'Shot clocks and locker room clocks, 2022', service: 'Shot clocks',
    facts: [['Work', 'Shot clocks and locker room clocks'], ['Location', 'Staten Island, NY'], ['Completed', 'October 23, 2022']],
    text: ['We installed new shot clocks in the Wagner College basketball gym and clocks in the locker rooms.'],
    photos: [['Wagner_Clocks/1', 'Shot clock above a backboard at Wagner College'], ['Wagner_Clocks/2', 'Locker room clock at Wagner College']] },
  { id: 'Harrisville_VB', name: 'Harrisville High School', short: 'Harrisville', title: 'Harrisville High School Videoboard, NY | DHA Contracting', line: 'Videoboard in the main gym', service: 'Videoboards',
    facts: [['Work', 'Videoboard'], ['Location', 'Harrisville, NY'], ['Room', 'Main gym']],
    text: ['We installed this videoboard in the main gym at Harrisville High School.'],
    photos: [['Harrisville_VB/1', 'Harrisville Pirates videoboard showing a basketball score layout'], ['Harrisville_VB/2', 'Harrisville Pirates videoboard before it was turned on']] },
].map(p => ({ ...p, file: `portfolio_Sites/portfolio_${p.id}.html`, photos: p.photos.map(([f, alt]) => [f.startsWith('assets') ? f : `${P}${f}.jpg`, alt]) }));

export const posts = [
  { file: 'blog/scoreboard-technology-advancements.html', body: 'post-scoreboards.html', name: 'What schools should know about new scoreboards', date: '2024-01-15', when: 'January 15, 2024',
    title: 'Buying a New School Scoreboard: What to Know | DHA Contracting',
    desc: 'What to look at when your school is buying a new scoreboard: brightness, controls, wiring, warranty and cost.',
    intro: 'Brightness, controls, wiring and warranty: what to ask about before you buy.', photo: [P + 'PrincetonDay_SB/4.jpg', "Bill Smoyer '60 Field scoreboard at Princeton Day School"] },
  { file: 'blog/videoboard-maintenance-tips.html', body: 'post-maintenance.html', name: 'How to take care of an LED videoboard', date: '2024-01-08', when: 'January 8, 2024',
    title: 'How to Maintain an LED Videoboard | DHA Contracting',
    desc: 'How to clean and inspect an LED videoboard, what to check each season, and when to call for service.',
    intro: 'What your own staff can check, and when to call someone.', photo: [P + 'Harrisville_VB/1.jpg', 'Harrisville High School videoboard'] },
];

/* A page for New Jersey schools that need shot clocks. The rule was checked in December 2026; its text is in src/shot-clocks-nj.html */
export const shotClocks = {
  file: 'new-jersey-shot-clocks.html', name: 'New Jersey shot clocks', service: 'Shot clocks',
  title: 'New Jersey High School Shot Clock Installation | DHA Contracting', type: 'High school shot clock installation',
  desc: 'New Jersey varsity basketball needs a 35-second shot clock starting in the 2027-28 season. What the rule says, what a gym needs, and how to get a quote.',
  intro: 'New Jersey varsity basketball needs a 35-second shot clock starting in the 2027–28 season. We install the clocks.',
  photo: ['assets/img/portfolio/Wagner_Clocks/1.jpg', 'Shot clock above a backboard at Wagner College'],
  photos: [[T + 'OtherEOP.jpg', 'Shot clock and end-of-period lights at Yorktown High School'], [D + 'Other/4.jpg', 'End-of-period lights around a backboard'], [D + 'Other/3.jpg', 'Nevco locker room clock']],
  related: 'Wagner_CLOCK', call: 'New Jersey schools need shot clocks for varsity basketball by the 2027–28 season.', more: 'See what the rule requires',
};

/* Our process: one page per kind of job. A step is [name, text, photo, what the photo shows, true when it is a drawing the live scene doesn't need] */
const PR = 'assets/img/process/';
const drawn = (id, list) => list.map(([name, text, alt], i) => [name, text, `${PR}${id}-${i + 1}.jpg`, alt, true]);
export const processes = [
  { id: 'new', file: 'process.html', name: 'New construction', scene: 'build-scene', job: 'newConstruction', extra: 'src/process-new.html',
    title: 'New Scoreboard Construction | DHA Contracting', desc: 'How DHA Contracting builds a new scoreboard structure: permits, excavation, steel, concrete, installation and power.',
    intro: 'A new footing, new steel and a new board, from permits to power.', line: 'New footing, new steel, new board',
    wide: PR + 'new-0.jpg', tall: PR + 'new-0-tall.jpg', still: PR + 'new-card.jpg',
    steps: [
      ['Site & permits', 'We help you choose a location, handle the permits and work with the town.'],
      ['Excavation', 'We dig out the footing.', 'assets/img/portfolio/MOlive_VB/2.jpg', 'Excavated footing with rebar'],
      ['Steel', 'The rebar goes in, and the posts are set and braced.', 'assets/img/portfolio/MOlive_VB/4.jpg', 'Steel posts braced in the rebar'],
      ['Concrete', 'We pour the footing with the steel in place.', 'assets/img/portfolio/MOlive_VB/3.jpg', 'Finished concrete footing'],
      ['Installation', 'The scoreboard or videoboard is lifted up and mounted to the steel.', A + 'videoboard (4).jpg', 'Crane truck behind a new videoboard'],
      ['Power', 'An electrician runs power to the board. We connect it and turn it on.', 'assets/img/Serv_Thmbs/Videoboard.jpg', 'Videoboard showing an American flag', true],
    ] },
  { id: 'outdoor', file: 'process-outdoor.html', name: 'Outdoor swap-out', scene: 'build-scene', job: 'outdoorSwap',
    title: 'Outdoor Scoreboard Replacement | DHA Contracting', desc: 'How DHA Contracting replaces an outdoor scoreboard on its existing posts: site visit, take down, steel, installation and power.',
    intro: 'If the posts are good to keep, the old board comes down and the new one goes up on the same steel.', line: 'New board on the posts you have',
    wide: PR + 'outdoor-0.jpg', tall: PR + 'outdoor-0-tall.jpg', still: PR + 'outdoor-card.jpg',
    steps: drawn('outdoor', [
      ['Site visit', 'We measure the old board and look over the posts and the power.', 'Drawing of an old scoreboard being measured'],
      ['Take down', 'The crane truck lifts the old board off the posts.', 'Drawing of bare posts after the old scoreboard has been taken down'],
      ['Steel', 'New mounting steel goes on the posts.', 'Drawing of new mounting steel on the posts'],
      ['Installation', 'The new board is lifted up and mounted to the steel.', 'Drawing of a crane truck next to the new scoreboard'],
      ['Power', 'We connect the board to the power already there and turn it on.', 'Drawing of the new scoreboard lit up at night'],
    ]) },
  { id: 'indoor', file: 'process-indoor.html', name: 'Indoor swap-out', scene: 'gym-scene', job: 'indoorSwap',
    title: 'Indoor Scoreboard Replacement | DHA Contracting', desc: 'How DHA Contracting replaces a gym scoreboard: site visit, floor cover and lift, take down, installation and power.',
    intro: 'The old gym board comes off the wall and the new one goes up in its place.', line: 'New board on the gym wall',
    wide: PR + 'indoor-0.jpg', tall: PR + 'indoor-0-tall.jpg', still: PR + 'indoor-card.jpg',
    steps: drawn('indoor', [
      ['Site visit', 'We measure the old board and look over the wall and the power.', 'Drawing of an old gym scoreboard being measured'],
      ['Set up', 'We cover the gym floor and bring in the lift.', 'Drawing of a covered gym floor and a scissor lift'],
      ['Take down', 'The old board is lowered to the floor and rolled out.', 'Drawing of the gym wall after the old scoreboard has been taken down'],
      ['Installation', 'New mounts go on the wall, and the new board is raised and fastened.', 'Drawing of the new scoreboard on the gym wall'],
      ['Power', 'We connect the board to the power already there and turn it on.', 'Drawing of the new gym scoreboard lit up'],
    ]) },
];
