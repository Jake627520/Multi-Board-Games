/**
 * Original common-word lists for this game.
 * They are not the New York Times Wordle answer or guess lists.
 * Answers are the daily pool. Guesses are every answer plus extra accepted words.
 */

const ANSWER_TEXT = `
crane slate stare raise arise snare crate trace react cater
apple speed abbey berry alley puppy paper erase eerie mamma
kayak radar level civic rotor bobby grape peach mango lemon
melon olive maple daisy tulip lotus bread honey sugar spice
chair table glass clock phone train plane horse sheep tiger
zebra mouse whale eagle robin water stone river plant cloud
storm flame music heart dream story power human house world
place light night early happy lucky quiet round sharp sweet
fresh clear heavy young right small large black white green
brown point thing woman often great never every under while
being still those where after first could would there their
these other about which three sound again begin among given
later until since might shall using child grape
actor admit adopt adult agent agree ahead alarm album alert
allow alone along angry apart apply argue aside avoid awake
bacon basic beach beard begin bench birth blame blank blast
board brain brand brave bread break brick brief bring broad
brook brown build cabin camel candy carry catch cause chain
charm chart chase cheap check chest chief child claim class
clean clear climb clock close cloth cloud coast color count
court cover craft crash cream crime cross crowd crown cycle
daily dance dream drink drive earth empty enjoy enter equal
error event exact extra faith false fancy fatal favor field
fight final flame flash floor focus force frame fresh front
fruit funny ghost giant glass globe grace grain grand grant
grass grave great green greet group guard guess guest guide
happy harsh heart heavy hello honey honor horse hotel house
human humor hurry ideal image index inner input irony issue
jelly jewel joint judge juice known label large laser
later laugh layer learn leave legal lemon level light limit
local logic loose lover lower lucky lunch magic major march
marry match maybe mayor media mercy metal meter minor minus
model money month moral motor mount mouse mouth movie music
nerve never night noise north novel nurse ocean offer often
olive order other outer owner paint paper party peace penny
phase phone photo piano piece pilot pitch place plain plane
plant plate point polar pound power press price pride prime
print prior prize proof proud prove queen quick quiet radio
raise range rapid reach react ready realm rebel refer reign
relax reply right river royal rural
`;

const EXTRA_TEXT = `
actor acute admit adopt adult after agent agree ahead alarm
album alert alien allow alone along alter amber amuse angel
angle angry ankle apart apple apply apron argue armor aroma
aside asset atlas attic audio audit avoid awake award aware
bacon badge baker balmy banjo barge basic basin batch beach
beard beast begin being belly bench berry birth black blade
blame blank blast blaze bleed blend bless blind block blood
bloom board boast bonus boost booth bound brain brake
brand brass brave bread break breed brick bride brief bring
broad brook broom brown brush build bunch burst cabin cable
camel candy canoe cargo carol carry carve catch cause chain
chair chalk charm chart chase cheap check cheek chest chief
child chili chill china choir chord chunk churn cider cigar
civil claim clamp clash class clean clear clerk click cliff
climb cling clock close cloth cloud clown coast cocoa colon
color comet comic coral could count court cover craft crash
crate crazy cream creed creep crest crime crisp cross
crowd crown crude cruel crumb crush crust crypt cumin curry
cycle daily dairy daisy dance
`;

function tokens(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .map((word) => word.toLowerCase());
}

export const WORDLE_ANSWERS: readonly string[] = [...new Set(tokens(ANSWER_TEXT))];

export const WORDLE_GUESSES: ReadonlySet<string> = new Set([...WORDLE_ANSWERS, ...tokens(EXTRA_TEXT)]);
