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
export const deck = rows.split("\n").map((line) => {
  const [answer, left, right, ...traps] = line.split("|");
  return { answer, left, right, traps };
});
export function run(seed: number) {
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
  return shuffle(deck).map(({ answer, left, right, traps }) => ({
    answer,
    clues: shuffle([left, right]),
    choices: shuffle([answer, ...traps.map((t) => t.toUpperCase())]),
  }));
}
export const limit = (index: number) => Math.max(1700, 6300 - 260 * index);
export const dayKey = () => new Date().toISOString().slice(0, 10);
export const daily = (day: string) =>
  run(Date.parse(day) / 86400000).slice(0, 20);
