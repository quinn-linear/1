// Answer | two meanings | tempting alternatives for the individual clues
const rows = `BAT|A flying mammal|Baseball gear|Fox|Glove|Owl
BARK|A dog’s sound|A tree’s coat|Growl|Leaf|Howl
MOUSE|A tiny rodent|Moves your cursor|Rat|Keyboard|Shrew
SPRING|A season|A metal coil|Fall|Wire|Summer
WAVE|A beach breaker|A silent hello|Tide|Nod|Surf
MATCH|Starts a fire|A tennis contest|Spark|Set|Torch
PALM|A tropical tree|Part of a hand|Fig|Thumb|Wrist
SEAL|A marine mammal|Closes an envelope|Otter|Glue|Whale
ROCK|A music genre|A chunk of stone|Jazz|Pebble|Pop
CRANE|A long-legged bird|Lifts steel beams|Heron|Hoist|Stork
JAM|A toast topping|Traffic at a standstill|Butter|Queue|Honey
CLUB|A golf implement|A night spot|Tee|Bar|Pub
KEY|Opens a lock|Part of a piano|Code|Pedal|String
RING|A boxing venue|Finger jewelry|Arena|Bandage|Gym
DATE|A sweet fruit|A romantic outing|Plum|Dinner|Fig
TIE|A neck accessory|A level score|Scarf|Draw|Bow
FAN|Moves air|A devoted admirer|Pump|Follower|Blower
BAND|A group of musicians|A strip of rubber|Choir|Tube|Orchestra
NET|A fishing tool|Pay after taxes|Hook|Gross|Rod
LIGHT|Not heavy|What a lamp gives off|Small|Heat|Thin
PITCH|A sales proposal|How high a note is|Bid|Volume|Tone
POST|A fence support|A social media update|Stake|Story|Rail
TAP|A gentle touch|A water fixture|Pat|Sink|Brush
BILL|A duck’s beak|What a waiter brings|Wing|Menu|Tray
SOLE|Bottom of a shoe|The only one|Heel|Single|Lace
CHEST|A storage box|Part of the torso|Crate|Waist|Trunk
BOARD|Get on a plane|A panel of directors|Fly|Council|Cabinet
TRUNK|An elephant’s nose|Car luggage space|Tusk|Boot|Hood
SCALE|Weighs you|A series of musical notes|Balance|Chord|Melody
BOOK|Reserve a room|A bound story|Rent|Novel|Hold
TRAIN|A line of rail cars|Prepare for a race|Tram|Stretch|Coach
DRAFT|A rough version|A cold current of air|Sketch|Breeze|Chill
PEN|A writing tool|A livestock enclosure|Pencil|Barn|Brush
PARK|Leave your car|A public green space|Stop|Garden|Square
CAN|A metal container|Be able to|Tin|May|Jar
BOLT|A flash of lightning|A threaded fastener|Spark|Screw|Nail
CROWN|A royal headpiece|A dental cap|Tiara|Filling|Helmet
FOLD|Bend paper over|Quit a poker hand|Crease|Pass|Check
PLANE|A flying vehicle|A flat surface|Jet|Table|Glider
BEAT|A musical pulse|Defeat a rival|Tempo|Win|Rhythm
POOL|A place to swim|A game with cues|Lake|Darts|Bath
MINT|A breath freshener|Where coins are made|Gum|Bank|Vault
CAP|A hat|An upper limit|Beanie|Ceiling|Roof
CELL|A prison room|A unit of life|Block|Atom|Organ
DISH|A satellite receiver|A prepared meal|Antenna|Plate|Course
DRESS|A one-piece outfit|Prepare a salad|Gown|Toss|Skirt
FILE|A digital document|Smooth a rough nail|Folder|Clip|Buff
STICK|A small branch|Adhere to a surface|Twig|Glue|Tape
PUPIL|A student|The dark center of an eye|Learner|Iris|Lens
COMIC|A stand-up performer|A story in panels|Clown|Cartoon|Actor
CHARGE|Fill a battery|Ask for payment|Plug|Invoice|Refill
TIRE|A rubber wheel covering|Grow weary|Rim|Fade|Yawn
CAST|A film’s actors|A broken arm support|Crew|Sling|Brace
BANK|Beside a river|Stores your savings|Shore|Vault|Beach
BOWL|A soup container|Roll a ball at pins|Cup|Throw|Pot
POINT|A sharp tip|A unit of score|Edge|Goal|Spike
FINE|A money penalty|Very thin in texture|Fee|Silky|Soft
WATCH|A wrist timepiece|Keep an eye on|Clock|Guard|Look
SUIT|A matching outfit|A legal action|Uniform|Case|Claim
BACK|Opposite of front|Support a candidate|Rear|Fund|Vote
SINK|A kitchen basin|Go underwater|Tub|Dive|Drain
SECOND|A unit of time|Right after first|Minute|Next|Hour
WELL|A source of water|In good health|Stream|Fit|Lake
FALL|A season|Lose your footing|Winter|Slip|Trip
NUT|A hard-shelled snack|Fits on a bolt|Seed|Washer|Bean
SPACE|Beyond the atmosphere|A gap between words|Sky|Pause|Void
LEAD|Guide the way|A heavy metal|Direct|Iron|Gold
TYPE|A category|Use a keyboard|Kind|Write|Class
LAP|Once around a track|Where a cat might sit|Mile|Sofa|Bed
COURT|A tennis surface|Where trials happen|Grass|Jury|Hall
BAR|A unit of pressure|A place to get a drink|Pascal|Pub|Cafe
TICK|A tiny parasite|The sound of a clock|Flea|Chime|Mite`;
const themes = {
  Christmas: `STAR|A tree topper|A famous performer|Angel|Actor|Bow
PRESENT|A wrapped gift|Here right now|Box|Today|Past
WRAP|Cover a holiday gift|A rolled sandwich|Fold|Taco|Bag
STOCKING|Hung by the fireplace|Filling store shelves|Sock|Packing|Wreath
SLEIGH|Santa’s ride|Rhymes with “play”|Cart|Snow|Sled
CAROL|A festive song|A woman’s first name|Hymn|Alice|Tune
POLE|Santa’s North ___|A long rod|Star|Stick|Ice
BELL|A sleigh noisemaker|Calls pupils to class|Horn|Clock|Drum
PINE|An evergreen tree|Long for something|Fir|Wish|Oak
LIGHTS|Strung on a tree|Camera, action’s partner|Tinsel|Film|Candles
SPIRIT|Holiday cheer|A ghost|Joy|Shade|Magic
SNOW|Falls in winter|White TV static|Ice|Frost|Noise
CANE|Candy ___|A walking aid|Stick|Crutch|Mint
CHEER|Festive good mood|Shout in support|Hope|Clap|Smile
BOW|Tied on a present|Bend after a performance|Ribbon|Knot|Wave
CRACKER|A pull-apart British Christmas treat|A crisp biscuit|Popper|Cookie|Pie
ROAST|A holiday main course|A comedy tribute with insults|Ham|Joke|Toast
HOLLY|Red-berried holiday greenery|A girl’s first name|Tinsel|Grace|Pine
COLD|Winter temperature|A sniffly illness|Flu|Frost|Chill
TOAST|Raise a glass|Browned bread|Cheers|Roll|Cake`,
  Food: `PEAR|A green orchard fruit|Sounds like two of a kind|Apple|Plum|Peach
ROLL|A small bread bun|Move like a wheel|Loaf|Spin|Bun
BEET|A red root vegetable|Sounds like a drum pulse|Radish|Carrot|Turnip
SQUASH|A gourd|A racket sport|Pumpkin|Tennis|Melon
CHIP|A potato snack|A casino token|Fry|Coin|Crisp
BATTER|Cake mixture|A baseball hitter|Dough|Pitcher|Cream
DIP|Salsa, for one|A quick swim|Sauce|Dive|Salsa
JAM|A fruit preserve|A traffic snarl|Jelly|Queue|Honey
SPREAD|Butter, for example|Open out wide|Oil|Stretch|Cream
DATE|A palm fruit|A calendar entry|Fig|Day|Plum
PEPPER|A table seasoning|Shower with questions|Salt|Ask|Spice
MINT|A fragrant herb|A coin factory|Basil|Bank|Dill
WAFFLE|A grid-shaped breakfast|Go back and forth on a decision|Pancake|Waver|Toast
CHOP|A cut of pork|Slice with quick blows|Steak|Dice|Rib
CURRY|A spiced dish|To ___ favor|Stew|Seek|Soup
DRESSING|Salad topping|Putting on clothes|Oil|Changing|Sauce
SAGE|A culinary herb|A wise person|Thyme|Guru|Mint
STOCK|Soup base|A share in a company|Broth|Bond|Gravy
ICING|Cake topping|A hockey violation|Glaze|Foul|Cream
PUNCH|A party drink|A fist strike|Juice|Kick|Soda`,
  Sports: `SERVE|Start a tennis point|Bring food to a table|Volley|Wait|Rally
GOAL|A soccer score|A personal ambition|Kick|Dream|Point
PITCH|A soccer field|A musical frequency|Court|Tone|Track
RACKET|A tennis implement|A loud commotion|Bat|Noise|Net
DRIVE|A long golf shot|Operate a car|Putt|Steer|Chip
CATCH|Field a fly ball|A hidden drawback|Throw|Risk|Grab
DRAFT|Player selection event|A rough manuscript|Trade|Copy|Pick
DRAW|A tied match|Sketch a picture|Tie|Paint|Win
COURT|Where basketball is played|Where a judge presides|Field|Bench|Gym
FOUL|A rule violation|Smelling awful|Fault|Sour|Penalty
BLOCK|Stop a volleyball attack|A city street segment|Save|Road|Spike
RING|Boxing venue|A piece of jewelry|Arena|Chain|Gym
CLUB|A golf implement|An association of members|Tee|Group|Ball
POOL|A cue sport|A place to swim|Darts|Lake|Bath
DUNK|Slam the ball through the hoop|Dip a cookie in milk|Shoot|Soak|Layup
TRACK|An oval for runners|A song on a record|Lane|Tune|Field
BENCH|Where substitutes sit|A long park seat|Stand|Chair|Dugout
COACH|Leads team practice|A long-distance bus|Captain|Train|Van
RELAY|A race with a baton|Pass on a message|Sprint|Send|Dash
MEDAL|An Olympic award|Sounds like “meddle”|Cup|Prize|Trophy`,
  Movies: `UP|A direction|Pixar’s balloon adventure|North|Brave|High
JAWS|They hold your teeth|Spielberg shark movie|Gums|Reef|Bones
CARS|Vehicles on a road|Pixar racing movie|Trucks|Speed|Wheels
FROZEN|Turned to ice|Disney musical set in Arendelle|Cold|Moana|Tangled
DUNE|A hill of sand|Sci-fi film set on Arrakis|Desert|Alien|Ridge
HEAT|High temperature|Mann’s LA heist film|Fire|Thief|Drive
SPEED|Distance over time|A bus that can’t slow down|Rate|Rush|Crash
ALIEN|A visitor from space|Horror film aboard the Nostromo|Martian|Life|Guest
ROCKY|Covered in stones|Stallone boxing film|Rough|Creed|Gravel
GHOST|A wandering spirit|Romance with a pottery scene|Phantom|Casper|Soul
HER|“I saw ___” (female pronoun)|Romance with an operating system|His|Us|She
IT|A two-letter pronoun|Horror film set in Derry|We|Scream|Us
COCO|First name of designer Chanel|Pixar’s Land of the Dead film|Karl|Soul|Luca
BRAVE|Showing courage|Pixar movie set in Scotland|Bold|Onward|Fearless
GRAVITY|A force of attraction|Bullock’s space survival film|Pull|Arrival|Orbit
CARRIE|A common first name|Stephen King’s prom nightmare|Annie|Misery|Rose
SCREAM|A loud cry|Slasher set in Woodsboro|Yell|Halloween|Panic
CREDITS|Names after a film|Units earned at college|Cast|Grades|Titles
TRAILER|Towed behind a truck|A preview at the cinema|Cart|Teaser|Ad
EXTRA|More than needed|A background actor|Spare|Double|Bonus`,
  Tech: `COOKIE|A baked treat|Small bit of browser data|Cake|Cache|Pie
CLOUD|A mass of water droplets|Remote computing, with “the”|Fog|Web|Sky
BUG|A little insect|A software defect|Ant|Glitch|Error
CHIP|A thin potato snack|A tiny integrated circuit|Crisp|Board|Snack
WINDOW|A pane in a wall|A draggable app frame|Glass|Tab|Door
TAB|A running bar bill|One of many in a browser|Check|Page|Menu
PORT|A harbor|A place to plug in USB|Bay|Socket|Cable
CRASH|A car collision|An app suddenly quits|Dent|Freeze|Lag
VIRUS|Causes the flu|Self-replicating malware|Germ|Spam|Cold
THREAD|Goes through a needle|A chain of replies|Yarn|Feed|Chat
STREAM|A small river|Broadcast live online|Creek|Post|Upload
KEY|Opens a padlock|Press one to type|Code|Button|Switch
PYTHON|A large snake|A language with indentation rules|Boa|Ruby|Cobra
RUBY|A red gemstone|The language behind Rails|Garnet|Java|Opal
JAVA|A cup of coffee|Language that runs on the JVM|Brew|Rust|Tea
RUST|Corrosion on iron|Language with a borrow checker|Oxide|Go|Decay
FORK|A dinner utensil|A copy of a code repository|Knife|Clone|Branch
PATCH|A fabric repair|A software fix|Stitch|Update|Tape
SHELL|A snail’s home|A command interpreter|Nest|Prompt|Script
CACHE|A hidden stash|Fast storage for reused data|Hoard|Disk|Stack`,
  Music: `NOTE|A short written message|A single musical sound|Memo|Chord|Letter
REST|Take a break|A symbol for silence|Sleep|Pause|Stop
BRIDGE|Crosses a river|Contrasting part of a song|Ferry|Verse|Hook
HOOK|Catches a fish|A catchy musical idea|Net|Riff|Beat
TRACK|A running oval|One song on an album|Lane|Single|Field
SCORE|Points in a game|Music written for a film|Goal|Theme|Count
FLAT|A British apartment|Lowered by a semitone|House|Sharp|Low
SHARP|Like a knife’s edge|Raised by a semitone|Keen|Flat|High
BASS|A freshwater fish|A low singing voice|Trout|Tenor|Alto
MAJOR|A college field of study|Key of a scale like C–D–E–F–G–A–B|Degree|Minor|Class
MINOR|Someone under legal age|Key type with a lowered third|Child|Major|Youth
BOW|Launches arrows|Drawn across violin strings|Quiver|Pick|Stick
ORGAN|A kidney, for example|An instrument with pipes|Tissue|Flute|Piano
FRET|Worry about something|A metal strip on a guitar neck|Panic|String|Peg
JAM|A fruit spread|Improvise together|Honey|Sing|Butter
COVER|A book’s outer layer|A remake of someone’s song|Spine|Remix|Page
SINGLE|Not in a relationship|One song released on its own|Solo|Album|Alone
BEAT|Defeat an opponent|The pulse of a song|Win|Tempo|Pace
SAMPLE|A free taste|Audio reused in a new track|Bite|Loop|Clip
PITCH|A sales presentation|How high a sound is|Offer|Volume|Tone`,
  "Pop Culture": `SWIFT|Very fast|Taylor’s last name|Quick|Perry|Grande
GRANDE|A coffee size|Ariana’s last name|Tall|Swift|Venti
STYLES|Ways of dressing|Harry of One Direction|Trends|Payne|Looks
STONE|A piece of rock|Emma of La La Land|Pebble|Watson|Wood
BLACK|The darkest color|Jack of School of Rock|Blue|White|Brown
WEST|Sunset direction|Kanye’s surname|East|North|South
PINK|A mix of red and white|Singer of “So What”|Rose|Adele|Red
QUEEN|A royal ruler|Band behind “Bohemian Rhapsody”|King|Prince|Muse
PRINCE|A royal son|Artist behind “Purple Rain”|Duke|King|Sting
STING|What a bee can do|Lead singer of The Police|Buzz|Bono|Bite
DRAKE|A male duck|Rapper behind “Hotline Bling”|Goose|Usher|Jay
USHER|Shows you to your seat|Singer of “Yeah!”|Host|Drake|Guide
WEDNESDAY|Day after Tuesday|Netflix’s Addams series|Friday|Dark|Sunday
FRIENDS|Your pals|Sitcom with Central Perk|Peers|Cheers|Family
LOST|Unable to find the way|TV drama about Flight 815|Gone|Manifest|Dark
SURVIVOR|Someone who makes it out alive|Reality show with a tribal council|Winner|Alone|Hero
VOGUE|What’s in fashion|Madonna’s dance hit|Trend|Holiday|Style
AVATAR|Your virtual persona|Cameron’s Pandora blockbuster|Icon|Titanic|Profile
TITANIC|Enormous in size|Film featuring a doomed liner|Giant|Jaws|Huge
MATRIX|A grid of numbers|“The ___”, red or blue pill?|Table|Choice|Grid`,
};
function parse(text: string) {
  return text.split("\n").map((line) => {
    const [answer, left, right, ...traps] = line.split("|");
    return { answer, left, right, traps };
  });
}
export const deck = parse(rows);
export const categories = [
  "Mixed",
  "Movies",
  "Tech",
  "Pop Culture",
  "Music",
  "Christmas",
  "Food",
  "Sports",
] as const;
export type Category = (typeof categories)[number];
export function run(seed: number, category: Category = "Mixed") {
  let state = (seed % 2147483646) + 1;
  function shuffle<T>(values: T[]) {
    const a = values.slice();
    for (let i = a.length - 1; i > 0; i--) {
      state = (state * 16807) % 2147483647;
      const j = state % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  return shuffle(category === "Mixed" ? deck : parse(themes[category])).map(
    ({ answer, left, right, traps }) => ({
      answer,
      clues: shuffle([left, right]),
      choices: shuffle([answer, ...traps.map((t) => t.toUpperCase())]),
    }),
  );
}
export const limit = (index: number) => Math.max(1700, 6300 - 260 * index);
export const dayKey = () => new Date().toISOString().slice(0, 10);
export const daily = (day: string, category: Category = "Mixed") =>
  run(Date.parse(day) / 86400000, category).slice(0, 20);
