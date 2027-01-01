export type PatternId =
  | 'none'
  | 'concentric'
  | 'metatron'
  | 'sunburst'
  | 'stipple_stars'
  | 'lunar_grid'
  | 'arcane_lattice';

export type PrintId =
  | 'none'
  | 'hypnotic_portal'
  | 'nocturne_veil'
  | 'kinetic_sunburst'
  | 'eclipse_monolith'
  | 'twin_pillars'
  | 'astral_nebula';

export type BorderId =
  | 'none'
  | 'celestial_filigree'
  | 'double_arch'
  | 'eye_corners'
  | 'kinetic_runes'
  | 'starburst_frame'
  | 'minimal_gallery';

export type SigilId =
  | 'all_seeing_eye'
  | 'reaching_hand'
  | 'hypnotic_sphere'
  | 'luna_moth'
  | 'coiled_serpent'
  | 'radiant_sun'
  | 'crescent_moon'
  | 'sacred_chalice'
  | 'cosmic_hourglass'
  | 'astral_raven'
  | 'botanical_rose'
  | 'monolith_palm';

export interface PlacedSigil {
  uid: string;
  sigilId: SigilId;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipX: boolean;
  color: string;
  foil: boolean;
}

export interface TarotCardDesign {
  stockColor: string;
  secondaryGlowColor: string;
  patternId: PatternId;
  patternColor: string;
  patternOpacity: number;
  printId: PrintId;
  printAccentColor: string;
  borderId: BorderId;
  borderColor: string;
  romanNumeral: string;
  title: string;
  subtitle: string;
  holoIntensity: number;
  sigils: PlacedSigil[];
}

export interface TarotCardItem {
  id: string;
  houseId: string;
  roman: string;
  name: string;
  archetype: string;
  whisper: string;
  upright: string;
  reversed: string;
  engraverNote: string;
  edition: string;
  imageUrl: string;
  design: TarotCardDesign;
}

export interface TarotHouse {
  id: string;
  artistName: string;
  houseTitle: string;
  tagline: string;
  whisper: string;
  bio: string;
  element: string;
  accentColor: string;
  cards: TarotCardItem[];
}

export const SIGIL_CATALOG: {
  id: SigilId;
  name: string;
  meaning: string;
  oraclePhrase: string;
}[] = [
  { id: 'all_seeing_eye', name: 'All-Seeing Eye', meaning: 'Clarity beyond illusion', oraclePhrase: 'An unseen truth crystallizes the moment you stop looking away.' },
  { id: 'reaching_hand', name: 'Reaching Hand', meaning: 'Threshold & agency', oraclePhrase: 'What you reach toward is already reaching back through the veil.' },
  { id: 'hypnotic_sphere', name: 'Hypnotic Orb', meaning: 'Cycles & magnetism', oraclePhrase: 'A recurring spiral invites you to step off the rim and enter the center.' },
  { id: 'luna_moth', name: 'Luna Moth', meaning: 'Nocturnal metamorphosis', oraclePhrase: 'Quiet transformation unfolds best under lavender moonlight.' },
  { id: 'coiled_serpent', name: 'Coiled Serpent', meaning: 'Alchemy & shedding', oraclePhrase: 'Shed an outdated armor; your sharpest wisdom lies beneath.' },
  { id: 'radiant_sun', name: 'Radiant Sun', meaning: 'Kinetic vitality', oraclePhrase: 'Golden momentum breaks through hesitation—claim the open stage.' },
  { id: 'crescent_moon', name: 'Crescent Moon', meaning: 'Intuition & tides', oraclePhrase: 'Trust the low-tide silence before the next crest arrives.' },
  { id: 'sacred_chalice', name: 'Sacred Chalice', meaning: 'Overflowing vessel', oraclePhrase: 'Pour only into vessels that resonate with your truest craft.' },
  { id: 'cosmic_hourglass', name: 'Hourglass', meaning: 'Kairos & timing', oraclePhrase: 'Time bends in favor of patience paired with decisive motion.' },
  { id: 'astral_raven', name: 'Astral Raven', meaning: 'Messenger of omens', oraclePhrase: 'A sudden coincidence carries a deliberate message from ahead.' },
  { id: 'botanical_rose', name: 'Velvet Rose', meaning: 'Devotion & thorns', oraclePhrase: 'Beauty and boundary are cut from the exact same stem.' },
  { id: 'monolith_palm', name: 'Mirage Monolith', meaning: 'Sanctuary in the void', oraclePhrase: 'Even on an austere horizon, an oasis grows where you plant intention.' },
];

export const PATTERN_CATALOG: { id: PatternId; name: string }[] = [
  { id: 'none', name: 'None' },
  { id: 'concentric', name: 'Hypnotic Rings' },
  { id: 'metatron', name: 'Sacred Grid' },
  { id: 'sunburst', name: 'Kinetic Rays' },
  { id: 'stipple_stars', name: 'Stipple Void' },
  { id: 'lunar_grid', name: 'Moon Phases' },
  { id: 'arcane_lattice', name: 'Foil Lattice' },
];

export const PRINT_CATALOG: { id: PrintId; name: string }[] = [
  { id: 'none', name: 'Pure Stock' },
  { id: 'hypnotic_portal', name: 'Hypnotic Portal' },
  { id: 'nocturne_veil', name: 'Nocturne Veil' },
  { id: 'kinetic_sunburst', name: 'Solar Burst' },
  { id: 'eclipse_monolith', name: 'Eclipse Monolith' },
  { id: 'twin_pillars', name: 'Twin Pillars' },
  { id: 'astral_nebula', name: 'Astral Stipple' },
];

export const BORDER_CATALOG: { id: BorderId; name: string }[] = [
  { id: 'none', name: 'Borderless' },
  { id: 'celestial_filigree', name: 'Gilded Filigree' },
  { id: 'double_arch', name: 'Temple Arch' },
  { id: 'eye_corners', name: 'Ocular Corners' },
  { id: 'kinetic_runes', name: 'Arcane Ticker' },
  { id: 'starburst_frame', name: 'Solar Frame' },
  { id: 'minimal_gallery', name: 'Gallery Hairline' },
];

export const STOCK_PRESETS: { name: string; hex: string; glow: string }[] = [
  { name: 'Obsidian Plum', hex: '#210B2C', glow: '#BC96E6' },
  { name: 'Void Velvet', hex: '#13051B', glow: '#FFD166' },
  { name: 'Amethyst Dusk', hex: '#341448', glow: '#FFD166' },
  { name: 'Mystic Lavender', hex: '#BC96E6', glow: '#210B2C' },
  { name: 'Pale Lilac Vellum', hex: '#EDE2F8', glow: '#210B2C' },
  { name: 'Midnight Indigo', hex: '#151236', glow: '#BC96E6' },
  { name: 'Solar Ochre', hex: '#4A2B13', glow: '#FFD166' },
  { name: 'Nocturne Ink', hex: '#0D0912', glow: '#BC96E6' },
];

function makeDesign(
  roman: string,
  title: string,
  sigil: SigilId,
  printId: PrintId,
  patternId: PatternId,
  borderId: BorderId
): TarotCardDesign {
  return {
    stockColor: '#210B2C',
    secondaryGlowColor: '#BC96E6',
    patternId,
    patternColor: '#BC96E6',
    patternOpacity: 0.34,
    printId,
    printAccentColor: '#BC96E6',
    borderId,
    borderColor: '#FFD166',
    romanNumeral: roman,
    title,
    subtitle: 'RWS 1909 · ATELIER',
    holoIntensity: 0.65,
    sigils: [
      {
        uid: `${roman}-${title}-main`,
        sigilId: sigil,
        x: 0.5,
        y: 0.46,
        scale: 0.5,
        rotation: 0,
        flipX: false,
        color: '#FFD166',
        foil: true,
      },
    ],
  };
}

type RawCardTuple = [
  id: string,
  roman: string,
  name: string,
  archetype: string,
  imageFile: string,
  whisper: string,
  upright: string,
  reversed: string,
  sigil: SigilId,
];

const MAJOR_RAW: RawCardTuple[] = [
  ['rws-00', '0', 'THE FOOL', 'Major Arcana · Uranus', 'rws-00-fool.jpg', 'At the cliff’s bright edge, trust outruns the map.', 'Spontaneous beginnings, unburdened wonder, a leap of faith into fresh creative territory.', 'Hesitation at the edge, fear of looking inexperienced, or leaping without checking the ground.', 'botanical_rose'],
  ['rws-01', 'I', 'THE MAGICIAN', 'Major Arcana · Mercury', 'rws-01-magician.jpg', 'All four elements already rest upon your table.', 'Manifestation, mastery of craft, focused will, turning intangible vision into reality.', 'Scattered focus, untapped potential, or mistaking spectacle for true substance.', 'reaching_hand'],
  ['rws-02', 'II', 'THE HIGH PRIESTESS', 'Major Arcana · Moon', 'rws-02-high-priestess.jpg', 'Between twin pillars, she reads what stays unspoken.', 'Deep intuition, sacred stillness, inner knowing revealed beyond surface logic.', 'Ignoring quiet instincts or letting outside noise drown out inner clarity.', 'crescent_moon'],
  ['rws-03', 'III', 'THE EMPRESS', 'Major Arcana · Venus', 'rws-03-empress.jpg', 'Abundance flowers wherever care meets patience.', 'Creative fertility, sensory richness, nurturing growth, and flourishing abundance.', 'Creative burnout, neglecting rest, or over-giving without refilling your own sanctuary.', 'botanical_rose'],
  ['rws-04', 'IV', 'THE EMPEROR', 'Major Arcana · Aries', 'rws-04-emperor.jpg', 'Stone foundations endure long after the storm forgets.', 'Grounded authority, architectural structure, disciplined leadership, and protective clarity.', 'Excessive rigidity, control where trust is needed, or resisting necessary structure.', 'monolith_palm'],
  ['rws-05', 'V', 'THE HIEROPHANT', 'Major Arcana · Taurus', 'rws-05-hierophant.jpg', 'Two crossed keys bridge ancient craft and living wisdom.', 'Tradition, mentorship, shared values, studying timeless foundations of a discipline.', 'Questioning outdated dogma, forging an unconventional path, breaking inherited rules.', 'all_seeing_eye'],
  ['rws-06', 'VI', 'THE LOVERS', 'Major Arcana · Gemini', 'rws-06-lovers.jpg', 'True alignment is both a mirror and a choice.', 'Deep harmony, heartfelt union, resonance of values, and choosing with complete integrity.', 'Internal conflict, postponed choice, or disharmony between head and heart.', 'radiant_sun'],
  ['rws-07', 'VII', 'THE CHARIOT', 'Major Arcana · Cancer', 'rws-07-chariot.jpg', 'Opposing sphinxes pull forward only when steered as one.', 'Focused momentum, willpower, decisive victory, harnessing contrasting forces toward one goal.', 'Spinning wheels, lack of direction, or forcing speed before aligning your course.', 'coiled_serpent'],
  ['rws-08', 'VIII', 'STRENGTH', 'Major Arcana · Leo', 'rws-08-strength.jpg', 'Gentle composure tames what brute force only provokes.', 'Quiet courage, compassionate endurance, inner fortitude, and graceful mastery over impulse.', 'Self-doubt, raw fatigue, or reacting from impatience rather than steady calm.', 'radiant_sun'],
  ['rws-09', 'IX', 'THE HERMIT', 'Major Arcana · Virgo', 'rws-09-hermit.jpg', 'A single star-lantern illuminates the next honest step.', 'Wise solitude, introspection, stepping away from noise to recover authentic direction.', 'Over-isolation, avoiding counsel, or mistaking withdrawal for reflection.', 'cosmic_hourglass'],
  ['rws-10', 'X', 'WHEEL OF FORTUNE', 'Major Arcana · Jupiter', 'rws-10-wheel.jpg', 'What rises on the rim is steadied at the hub.', 'Pivotal turning point, serendipity, destiny shifting into motion, embracing a new cycle.', 'Resisting inevitable change or clinging to a chapter whose momentum has passed.', 'hypnotic_sphere'],
  ['rws-11', 'XI', 'JUSTICE', 'Major Arcana · Libra', 'rws-11-justice.jpg', 'Truth weighs nothing, yet balances everything.', 'Lucid fairness, honest accountability, balanced cause and effect, and clear judgment.', 'Avoiding an overdue reckoning, bias, or tipping the scale with wishful thinking.', 'all_seeing_eye'],
  ['rws-12', 'XII', 'THE HANGED MAN', 'Major Arcana · Neptune', 'rws-12-hanged-man.jpg', 'Inverted above the ground, the halo begins to glow.', 'Deliberate pause, radical shift in perspective, surrendering control to see a hidden angle.', 'Pointless stalling, stubborn resistance to a fresh viewpoint, or waiting out of fear.', 'crescent_moon'],
  ['rws-13', 'XIII', 'DEATH', 'Major Arcana · Scorpio', 'rws-13-death.jpg', 'Beyond the white mystic rose, dawn already gilds the hills.', 'Profound transformation, clean closure of an outgrown era, making fertile ground for rebirth.', 'Lingering in transition, clinging to expired attachments, delaying liberating renewal.', 'luna_moth'],
  ['rws-14', 'XIV', 'TEMPERANCE', 'Major Arcana · Sagittarius', 'rws-14-temperance.jpg', 'Opposites fuse smoothly only in a patient crucible.', 'Alchemical balance, moderation, blending contrasting worlds into a seamless whole.', 'Impatience in the mixing chamber, extremes pulling out of tune, rushed pacing.', 'sacred_chalice'],
  ['rws-15', 'XV', 'THE DEVIL', 'Major Arcana · Capricorn', 'rws-15-devil.jpg', 'Look closely—the iron collars rest loose enough to lift.', 'Confronting attachments, fierce ambition, recognizing self-made chains and reclaiming power.', 'Breaking free from limiting habits, sudden detachment, and personal liberation.', 'coiled_serpent'],
  ['rws-16', 'XVI', 'THE TOWER', 'Major Arcana · Mars', 'rws-16-tower.jpg', 'Lightning clears only what was already too small for your sky.', 'Sudden breakthrough, liberating upheaval, dismantling fragile illusions for honest footing.', 'Bracing against an overdue shift or quietly restructuring before pressure erupts.', 'monolith_palm'],
  ['rws-17', 'XVII', 'THE STAR', 'Major Arcana · Aquarius', 'rws-17-star.jpg', 'Eight stars pour quiet renewal back into earth and water.', 'Hope, serenity after upheaval, spiritual replenishment, and unguarded inspiration.', 'Weariness testing faith, creative disconnect, forgetting to refill your own vessel.', 'sacred_chalice'],
  ['rws-18', 'XVIII', 'THE MOON', 'Major Arcana · Pisces', 'rws-18-moon.jpg', 'Between twin towers, the winding path crosses the dream-tide.', 'Subconscious depth, vivid dreams, navigating mystery and shadow with instinctive poise.', 'Lifting fog, dispelling confusion, confronting unspoken anxieties in clear light.', 'crescent_moon'],
  ['rws-19', 'XIX', 'THE SUN', 'Major Arcana · Sun', 'rws-19-sun.jpg', 'Nothing hidden remains in shadow when the golden disc rises.', 'Radiant vitality, unmistakable success, warmth, clarity, and joyful creative freedom.', 'Temporary clouding of enthusiasm or dimming a brilliance meant to be shared.', 'radiant_sun'],
  ['rws-20', 'XX', 'JUDGEMENT', 'Major Arcana · Pluto', 'rws-20-judgement.jpg', 'Hear the clear note that calls your truest name.', 'Awakening, vocational calling, absolution of past doubts, rising into a larger chapter.', 'Self-criticism, second-guessing your readiness when the threshold is already open.', 'astral_raven'],
  ['rws-21', 'XXI', 'THE WORLD', 'Major Arcana · Saturn', 'rws-21-world.jpg', 'Inside the laurel wreath, every scattered thread locks whole.', 'Fulfillment, completion of a grand cycle, mastery, integration, and global resonance.', 'A cycle inches from completion—tying off final loose ends before a fresh orbit.', 'hypnotic_sphere'],
];

const WANDS_RAW: RawCardTuple[] = [
  ['rws-wands-01', 'ACE', 'ACE OF WANDS', 'Suit of Wands · Fire', 'rws-wands-01.jpg', 'A fresh green shoot bursts straight from the living staff.', 'Electrifying spark, bold creative ignition, raw enthusiasm, and new venture momentum.', 'A promising idea waiting for clear focus, delayed launch, or hesitation at the spark.', 'reaching_hand'],
  ['rws-wands-02', 'II', 'TWO OF WANDS', 'Suit of Wands · Fire', 'rws-wands-02.jpg', 'Holding the globe on the parapet, the horizon awaits your mark.', 'Strategic vision, bold planning, standing between familiar walls and wider territory.', 'Playing it too safe, fear of the unknown, or over-planning without setting sail.', 'hypnotic_sphere'],
  ['rws-wands-03', 'III', 'THREE OF WANDS', 'Suit of Wands · Fire', 'rws-wands-03.jpg', 'Your ships have left the harbor—watch the golden tide return.', 'Expansion, foresight, early momentum paying off, broader horizons opening ahead.', 'Minor delays in transit, revisiting logistics, or shrinking your original ambition.', 'radiant_sun'],
  ['rws-wands-04', 'IV', 'FOUR OF WANDS', 'Suit of Wands · Fire', 'rws-wands-04.jpg', 'Beneath the flower canopy, hard-won joy welcomes you home.', 'Celebration, harmony, joyful milestone, warm community, and welcoming sanctuary.', 'Transition at home, pausing to celebrate smaller victories along the road.', 'botanical_rose'],
  ['rws-wands-05', 'V', 'FIVE OF WANDS', 'Suit of Wands · Fire', 'rws-wands-05.jpg', 'Crossed staffs spark friction—and sharpen every contender.', 'Spirited competition, creative debate, playful sparring, diverse ideas clashing into gold.', 'Avoiding unnecessary conflict, resolving tension, or inner friction seeking release.', 'coiled_serpent'],
  ['rws-wands-06', 'VI', 'SIX OF WANDS', 'Suit of Wands · Fire', 'rws-wands-06.jpg', 'Laurel-crowned on the white steed, effort meets recognition.', 'Public triumph, earned recognition, rising confidence, and victorious progress.', 'Seeking validation from within rather than applause, or humbling a brief setback.', 'radiant_sun'],
  ['rws-wands-07', 'VII', 'SEVEN OF WANDS', 'Suit of Wands · Fire', 'rws-wands-07.jpg', 'You already hold the high ground—stand firm in your craft.', 'Courageous perseverance, defending your vision, holding convictions under pressure.', 'Exhaustion from constant defense, picking battles wisely, or yielding strategically.', 'monolith_palm'],
  ['rws-wands-08', 'VIII', 'EIGHT OF WANDS', 'Suit of Wands · Fire', 'rws-wands-08.jpg', 'Eight arrows of clear sky arrive faster than expected.', 'Swift movement, rapid breakthroughs, clear messages, aligned momentum in flight.', 'Sudden slowdown, crossing signals, or catching your breath before rushing ahead.', 'astral_raven'],
  ['rws-wands-09', 'IX', 'NINE OF WANDS', 'Suit of Wands · Fire', 'rws-wands-09.jpg', 'Battle-tested and still standing—the final mile is yours.', 'Resilience, grit, guarding what you built, drawing on deep reserves near the finish.', 'Letting down a heavy guard, accepting support, or recovering from long fatigue.', 'monolith_palm'],
  ['rws-wands-10', 'X', 'TEN OF WANDS', 'Suit of Wands · Fire', 'rws-wands-10.jpg', 'Set down the extra weight so you can see the town ahead.', 'Heavy responsibility, nearing completion of a demanding climb, carrying too much alone.', 'Delegating burdens, simplifying priorities, releasing obligations that are no longer yours.', 'cosmic_hourglass'],
  ['rws-wands-11', 'PAGE', 'PAGE OF WANDS', 'Suit of Wands · Fire', 'rws-wands-11.jpg', 'Curious eyes study the budding staff under desert sun.', 'Playful exploration, exciting news, restless curiosity, fearless creative experimentation.', 'Unfocused restlessness, unfinished sketches, or waiting for permission to begin.', 'reaching_hand'],
  ['rws-wands-12', 'KNIGHT', 'KNIGHT OF WANDS', 'Suit of Wands · Fire', 'rws-wands-12.jpg', 'Salamander-cloaked and charging—boldness outpaces doubt.', 'Daring energy, passionate pursuit, adventurous charisma, swift action and courage.', 'Impulsive detours, burning too hot too fast, or channeling raw speed into discipline.', 'coiled_serpent'],
  ['rws-wands-13', 'QUEEN', 'QUEEN OF WANDS', 'Suit of Wands · Fire', 'rws-wands-13.jpg', 'Sunflower in hand, black cat at heel—magnetic and unafraid.', 'Radiant confidence, charismatic artistry, warmth, fierce independence, and creative command.', 'Self-doubt dimming a bold presence, or reclaiming quiet self-assurance.', 'radiant_sun'],
  ['rws-wands-14', 'KING', 'KING OF WANDS', 'Suit of Wands · Fire', 'rws-wands-14.jpg', 'Visionary fire tempered by sovereign mastery.', 'Bold leadership, entrepreneurial vision, inspiring mastery, turning grand ideas into reality.', 'Impatience with slower paces, tempering ambition with listening and steadiness.', 'all_seeing_eye'],
];

const CUPS_RAW: RawCardTuple[] = [
  ['rws-cups-01', 'ACE', 'ACE OF CUPS', 'Suit of Cups · Water', 'rws-cups-01.jpg', 'Five bright streams spill over the rim of an open heart.', 'Emotional renewal, overflowing inspiration, deep compassion, and creative grace.', 'Guarded feelings, creative block, or learning to trust your own tenderness again.', 'sacred_chalice'],
  ['rws-cups-02', 'II', 'TWO OF CUPS', 'Suit of Cups · Water', 'rws-cups-02.jpg', 'Two chalices raised beneath the winged lion of harmony.', 'Mutual devotion, balanced partnership, genuine kinship, and heartfelt recognition.', 'Misaligned expectations, healing a rift, or restoring balance within yourself first.', 'sacred_chalice'],
  ['rws-cups-03', 'III', 'THREE OF CUPS', 'Suit of Cups · Water', 'rws-cups-03.jpg', 'Three vessels clink in harvest light—joy multiplies shared.', 'Friendship, creative community, joyful collaboration, and celebratory abundance.', 'Need for quiet solitude after social noise, or realigning with true allies.', 'botanical_rose'],
  ['rws-cups-04', 'IV', 'FOUR OF CUPS', 'Suit of Cups · Water', 'rws-cups-04.jpg', 'Look up from the three familiar cups—a fourth floats in the cloud.', 'Quiet contemplation, re-evaluating satisfaction, noticing an overlooked gift right in front of you.', 'Renewed engagement, stepping out of apathy, welcoming a fresh invitation.', 'crescent_moon'],
  ['rws-cups-05', 'V', 'FIVE OF CUPS', 'Suit of Cups · Water', 'rws-cups-05.jpg', 'Behind the three spilled vessels, two still stand brimming.', 'Honest grief or regret, yet enduring hope waiting the moment you turn toward what remains.', 'Acceptance, gentle healing, moving forward with clearer perspective.', 'luna_moth'],
  ['rws-cups-06', 'VI', 'SIX OF CUPS', 'Suit of Cups · Water', 'rws-cups-06.jpg', 'White star-flowers bloom inside golden childhood vessels.', 'Warm nostalgia, innocence, sincere kindness, revisiting timeless roots and joyful memory.', 'Releasing the past to embrace the present, outgrowing an older comfort zone.', 'botanical_rose'],
  ['rws-cups-07', 'VII', 'SEVEN OF CUPS', 'Suit of Cups · Water', 'rws-cups-07.jpg', 'Seven mirages drift in the cloud—choose the one with real weight.', 'Rich imagination, enticing possibilities, daydreaming, discerning true desire from illusion.', 'Grounding a fantasy into one decisive choice, cutting through overwhelm.', 'hypnotic_sphere'],
  ['rws-cups-08', 'VIII', 'EIGHT OF CUPS', 'Suit of Cups · Water', 'rws-cups-08.jpg', 'Under an eclipsed moon, walking away toward deeper meaning.', 'Courageous departure, outgrowing superficial fulfillment in search of authentic depth.', 'Lingering in familiar waters out of habit, or confirming whether to stay or venture on.', 'crescent_moon'],
  ['rws-cups-09', 'IX', 'NINE OF CUPS', 'Suit of Cups · Water', 'rws-cups-09.jpg', 'Nine golden chalices arc behind a quiet, contented smile.', 'Wish fulfillment, heartfelt satisfaction, gratitude, savoring emotional abundance.', 'Looking beyond surface comforts for deeper, lasting contentment.', 'sacred_chalice'],
  ['rws-cups-10', 'X', 'TEN OF CUPS', 'Suit of Cups · Water', 'rws-cups-10.jpg', 'A rainbow of ten vessels spans the peaceful valley.', 'Emotional wholeness, enduring harmony, loving sanctuary, and shared fulfillment.', 'Mending small disharmonies, honoring authentic peace over picture-perfect appearances.', 'radiant_sun'],
  ['rws-cups-11', 'PAGE', 'PAGE OF CUPS', 'Suit of Cups · Water', 'rws-cups-11.jpg', 'A silver fish peeks curiously from the seaside chalice.', 'Gentle creative muse, intuitive surprise, tender message, childlike wonder and art.', 'Self-conscious creativity, trusting unconventional sparks before judging them.', 'luna_moth'],
  ['rws-cups-12', 'KNIGHT', 'KNIGHT OF CUPS', 'Suit of Cups · Water', 'rws-cups-12.jpg', 'Winged helmet poised—an invitation carried by devotion.', 'Romantic idealism, artistic pursuit, heartfelt offer, following beauty with grace.', 'Daydreaming without follow-through, grounding high ideals into steady action.', 'sacred_chalice'],
  ['rws-cups-13', 'QUEEN', 'QUEEN OF CUPS', 'Suit of Cups · Water', 'rws-cups-13.jpg', 'She gazes into the closed chalice and hears every tide.', 'Empathic wisdom, psychic calm, artistic depth, and compassionate emotional mastery.', 'Absorbing others’ storms—remembering your own calm shoreline and boundaries.', 'crescent_moon'],
  ['rws-cups-14', 'KING', 'KING OF CUPS', 'Suit of Cups · Water', 'rws-cups-14.jpg', 'Steady upon a rolling sea, calm anchors every wave.', 'Emotional maturity, diplomatic grace, compassionate counsel, and poise amid turbulence.', 'Suppressing genuine feelings or restoring quiet equilibrium after stress.', 'all_seeing_eye'],
];

const SWORDS_RAW: RawCardTuple[] = [
  ['rws-swords-01', 'ACE', 'ACE OF SWORDS', 'Suit of Swords · Air', 'rws-swords-01.jpg', 'One clean vertical stroke parts the mist of doubt.', 'Breakthrough clarity, incisive truth, intellectual victory, and razor-sharp focus.', 'Clouded thinking, second-guessing a clear insight, or over-complicating a simple truth.', 'coiled_serpent'],
  ['rws-swords-02', 'II', 'TWO OF SWORDS', 'Suit of Swords · Air', 'rws-swords-02.jpg', 'Crossed blades hold the tide at bay until the blindfold lifts.', 'Delicate stalemate, weighing an important decision, pausing to listen past noise.', 'Indecision lifting, facing an avoided truth, breaking free from analysis paralysis.', 'crescent_moon'],
  ['rws-swords-03', 'III', 'THREE OF SWORDS', 'Suit of Swords · Air', 'rws-swords-03.jpg', 'Rain clears the air once an unspoken ache is finally named.', 'Honest heartbreak or sharp realization that clears illusion and initiates true healing.', 'Releasing old sorrow, forgiveness, clouds parting after emotional weather.', 'luna_moth'],
  ['rws-swords-04', 'IV', 'FOUR OF SWORDS', 'Suit of Swords · Air', 'rws-swords-04.jpg', 'In stained-glass hush, stillness sharpens the returning mind.', 'Restorative pause, quiet sanctuary, mental recovery, stepping back to recharge.', 'Restlessness resisting rest, or emerging refreshed and ready to re-engage.', 'cosmic_hourglass'],
  ['rws-swords-05', 'V', 'FIVE OF SWORDS', 'Suit of Swords · Air', 'rws-swords-05.jpg', 'Ask whether winning an argument costs more than the peace it breaks.', 'Sharp friction, hollow victory, learning when pride outweighs true resolution.', 'De-escalation, laying down an old quarrel, choosing constructive peace.', 'astral_raven'],
  ['rws-swords-06', 'VI', 'SIX OF SWORDS', 'Suit of Swords · Air', 'rws-swords-06.jpg', 'From choppy waters, the ferryman glides toward a quiet shore.', 'Necessary transition, leaving turbulence behind, steady movement toward calmer ground.', 'Hesitation to depart familiar stress, or completing an emotional crossing.', 'crescent_moon'],
  ['rws-swords-07', 'VII', 'SEVEN OF SWORDS', 'Suit of Swords · Air', 'rws-swords-07.jpg', 'Clever strategy moves quietly—yet integrity anchors every step.', 'Resourceful tactics, independent thinking, unconventional shortcuts, subtle strategy.', 'Coming clean, rethinking a workaround, choosing transparent directness.', 'astral_raven'],
  ['rws-swords-08', 'VIII', 'EIGHT OF SWORDS', 'Suit of Swords · Air', 'rws-swords-08.jpg', 'The circle of blades stands open behind you—step out of the story.', 'Feeling hemmed in by self-imposed doubts, overthinking, perceiving limits that can be untied.', 'Self-liberation, fresh perspective dissolving old mental traps, reclaiming agency.', 'all_seeing_eye'],
  ['rws-swords-09', 'IX', 'NINE OF SWORDS', 'Suit of Swords · Air', 'rws-swords-09.jpg', 'Midnight worries loom ten times taller than they stand at dawn.', 'Sleepless anxiety, spiralling thoughts, harsh inner critic magnifying shadows.', 'Morning clarity, speaking worries aloud to shrink them, gentle mental relief.', 'luna_moth'],
  ['rws-swords-10', 'X', 'TEN OF SWORDS', 'Suit of Swords · Air', 'rws-swords-10.jpg', 'Even beneath the darkest sky, gold light breaks along the sea.', 'Final ending of a draining cycle—the worst has passed and a bright new horizon begins.', 'Recovery, rising from burnout, refusing to let an old chapter define what comes next.', 'radiant_sun'],
  ['rws-swords-11', 'PAGE', 'PAGE OF SWORDS', 'Suit of Swords · Air', 'rws-swords-11.jpg', 'Wind-swept and alert, sharp curiosity scans every cloud.', 'Quick intellect, inquisitive energy, truthful communication, vigilant fresh ideas.', 'All talk without grounded action, or softening blunt words with tact.', 'astral_raven'],
  ['rws-swords-12', 'KNIGHT', 'KNIGHT OF SWORDS', 'Suit of Swords · Air', 'rws-swords-12.jpg', 'Charging headlong through storm-wind with unmistakable conviction.', 'Fierce momentum, bold directness, rapid problem-solving, cutting straight to the heart.', 'Rushing past vital details, pausing to breathe before speaking or acting.', 'coiled_serpent'],
  ['rws-swords-13', 'QUEEN', 'QUEEN OF SWORDS', 'Suit of Swords · Air', 'rws-swords-13.jpg', 'Clear sky above the clouds—she speaks with graceful precision.', 'Unbiased discernment, sharp wit, honest boundaries, and eloquent independence.', 'Guarded detachment—pairing keen intellect with warmth and openness.', 'astral_raven'],
  ['rws-swords-14', 'KING', 'KING OF SWORDS', 'Suit of Swords · Air', 'rws-swords-14.jpg', 'Upright steel and clear mountain air—reason in sovereign balance.', 'Intellectual authority, ethical clarity, strategic mastery, impartial truth and precision.', 'Over-intellectualizing emotion or misusing sharp logic without empathy.', 'all_seeing_eye'],
];

const PENTS_RAW: RawCardTuple[] = [
  ['rws-pents-01', 'ACE', 'ACE OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-01.jpg', 'Beyond the rose archway lies a tangible golden seed.', 'Prosperous new venture, grounded opportunity, craftsmanship bearing lasting fruit.', 'Overlooking practical foundations, delayed harvest, or clarifying real-world plans.', 'botanical_rose'],
  ['rws-pents-02', 'II', 'TWO OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-02.jpg', 'Within the infinity ribbon, rhythm turns juggling into dance.', 'Nimble adaptability, balancing priorities, playful resourcefulness amid changing tides.', 'Overcommitted schedule—simplifying what you carry to restore steady rhythm.', 'hypnotic_sphere'],
  ['rws-pents-03', 'III', 'THREE OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-03.jpg', 'Under vaulted arches, master craft meets thoughtful collaboration.', 'Skilled teamwork, craftsmanship, learning from masters, laying prized architectural work.', 'Misaligned roles, refining process, or honoring quality over hurried output.', 'monolith_palm'],
  ['rws-pents-04', 'IV', 'FOUR OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-04.jpg', 'Security protects the seed—yet open palms let it grow.', 'Financial stability, careful stewardship, conserving resources, protecting hard-won ground.', 'Holding too tightly out of scarcity fear, loosening grip to welcome healthy flow.', 'monolith_palm'],
  ['rws-pents-05', 'V', 'FIVE OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-05.jpg', 'Just above the snow, warm stained-glass sanctuary glows close by.', 'Weathered scarcity or feeling left out in the cold—remembering support stands nearer than it seems.', 'Turning the corner from hardship, accepting help, warmth returning after a lean winter.', 'cosmic_hourglass'],
  ['rws-pents-06', 'VI', 'SIX OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-06.jpg', 'Balanced scales turn generosity into living circulation.', 'Fair exchange, generosity, mentorship, shared prosperity, giving and receiving in balance.', 'Examining one-sided dynamics, setting healthy boundaries around your time and energy.', 'all_seeing_eye'],
  ['rws-pents-07', 'VII', 'SEVEN OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-07.jpg', 'Pause beside the vine—slow roots grow the richest harvest.', 'Patience, long-term investment, evaluating steady progress, cultivating lasting craft.', 'Impatience with slow growth, adjusting strategy so effort matches reward.', 'botanical_rose'],
  ['rws-pents-08', 'VIII', 'EIGHT OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-08.jpg', 'Each quiet hammer-stroke etches mastery into gold.', 'Dedicated craftsmanship, deep focus, refining skills through joyful repetition and precision.', 'Perfectionism stalling completion, or reconnecting with the why behind your craft.', 'cosmic_hourglass'],
  ['rws-pents-09', 'IX', 'NINE OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-09.jpg', 'In a self-built vineyard, luxury tastes of hard-won freedom.', 'Refined independence, creative self-sufficiency, savoring the fruits of disciplined craft.', 'Working relentlessly without pausing to enjoy the sanctuary you built.', 'astral_raven'],
  ['rws-pents-10', 'X', 'TEN OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-10.jpg', 'Ten gold coins trace the Tree of Life across generations.', 'Enduring legacy, architectural stability, shared abundance, and timeless craft.', 'Rethinking inherited blueprints to craft your own meaningful, lasting foundation.', 'monolith_palm'],
  ['rws-pents-11', 'PAGE', 'PAGE OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-11.jpg', 'Both hands cradle the golden coin—study turns wonder into skill.', 'Studious curiosity, tangible new opportunity, laying careful plans for real-world mastery.', 'Procrastination, scattered focus, turning good intentions into one concrete step.', 'reaching_hand'],
  ['rws-pents-12', 'KNIGHT', 'KNIGHT OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-12.jpg', 'Unrushed across tilled earth—reliability outlasts every sprint.', 'Steadfast diligence, methodical progress, dependability, finishing what you commit to.', 'Feeling stuck in routine, welcoming a fresh spark into steady discipline.', 'monolith_palm'],
  ['rws-pents-13', 'QUEEN', 'QUEEN OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-13.jpg', 'Surrounded by blooming roses, practicality becomes quiet magic.', 'Warm abundance, grounded elegance, nurturing resourcefulness, thriving sanctuary.', 'Balancing care for others with nurturing your own restorative space.', 'botanical_rose'],
  ['rws-pents-14', 'KING', 'KING OF PENTACLES', 'Suit of Pentacles · Earth', 'rws-pents-14.jpg', 'Vine-draped throne and golden orb—prosperity anchored in craft.', 'Abundant mastery, grounded leadership, dependable wealth, building empires that serve.', 'Re-examining priorities beyond material metrics, staying flexible amid success.', 'radiant_sun'],
];

function hydrateCards(
  houseId: string,
  editionPrefix: string,
  raw: RawCardTuple[],
  printId: PrintId,
  patternId: PatternId,
  borderId: BorderId
): TarotCardItem[] {
  return raw.map(([id, roman, name, archetype, imageFile, whisper, upright, reversed, sigil]) => ({
    id,
    houseId,
    roman,
    name,
    archetype,
    whisper,
    upright,
    reversed,
    engraverNote: `Rider–Waite–Smith 1909 (Pam-A Edition). Illustrated by Pamela Colman Smith under A. E. Waite.`,
    edition: `1909 Rider–Waite–Smith · ${editionPrefix}`,
    imageUrl: `/tarot/${imageFile}`,
    design: makeDesign(roman, name, sigil, printId, patternId, borderId),
  }));
}

/**
 * Complete 78-Card Authentic 1909 Rider-Waite-Smith Tarot Deck
 * Organized into the 5 Canonical Divisions:
 * Major Arcana (22) + Wands (14) + Cups (14) + Swords (14) + Pentacles (14) = 78 Cards
 */
export const TAROT_HOUSES: TarotHouse[] = [
  {
    id: 'major-arcana',
    artistName: 'Major Arcana',
    houseTitle: '22 Trumps · 0 – XXI',
    tagline: 'From The Fool to The World — the complete 22-card archetypal journey.',
    whisper: 'Twenty-two thresholds trace the whole arc of awakening.',
    bio: 'The complete 22 Major Arcana illustrated by Pamela Colman Smith in 1909, tracing the Fool’s Journey from spontaneous initiation through shadow alchemy to cosmic wholeness.',
    element: 'Aether · 22 Plates',
    accentColor: '#FFD166',
    cards: hydrateCards('major-arcana', 'Major Arcana', MAJOR_RAW, 'hypnotic_portal', 'stipple_stars', 'celestial_filigree'),
  },
  {
    id: 'suit-of-wands',
    artistName: 'Suit of Wands',
    houseTitle: '14 Cards · Fire · Ace – King',
    tagline: 'Living staffs of ignition, creative courage, and kinetic ambition.',
    whisper: 'Where spark meets courage, vision takes living flame.',
    bio: 'All 14 plates of the Suit of Wands—governing creative fire, initiative, passion, and bold artistic expansion.',
    element: 'Fire · 14 Plates',
    accentColor: '#FFD166',
    cards: hydrateCards('suit-of-wands', 'Suit of Wands', WANDS_RAW, 'kinetic_sunburst', 'sunburst', 'starburst_frame'),
  },
  {
    id: 'suit-of-cups',
    artistName: 'Suit of Cups',
    houseTitle: '14 Cards · Water · Ace – King',
    tagline: 'Overflowing chalices of intuition, artistry, devotion, and tide.',
    whisper: 'Every quiet reflection holds a deeper ocean beneath.',
    bio: 'All 14 plates of the Suit of Cups—governing intuition, emotional depth, kinship, and creative grace.',
    element: 'Water · 14 Plates',
    accentColor: '#BC96E6',
    cards: hydrateCards('suit-of-cups', 'Suit of Cups', CUPS_RAW, 'astral_nebula', 'lunar_grid', 'double_arch'),
  },
  {
    id: 'suit-of-swords',
    artistName: 'Suit of Swords',
    houseTitle: '14 Cards · Air · Ace – King',
    tagline: 'Crowned blades of clarity, intellect, truth, and storm-clearing wind.',
    whisper: 'One clean line of truth parts every lingering cloud.',
    bio: 'All 14 plates of the Suit of Swords—governing lucid intellect, truth, boundaries, and decisive clarity.',
    element: 'Air · 14 Plates',
    accentColor: '#BC96E6',
    cards: hydrateCards('suit-of-swords', 'Suit of Swords', SWORDS_RAW, 'nocturne_veil', 'concentric', 'eye_corners'),
  },
  {
    id: 'suit-of-pentacles',
    artistName: 'Suit of Pentacles',
    houseTitle: '14 Cards · Earth · Ace – King',
    tagline: 'Golden gardens of craft, stewardship, mastery, and tangible legacy.',
    whisper: 'Patient hands turn quiet seeds into enduring gold.',
    bio: 'All 14 plates of the Suit of Pentacles—governing craftsmanship, material abundance, patience, and lasting legacy.',
    element: 'Earth · 14 Plates',
    accentColor: '#FFD166',
    cards: hydrateCards('suit-of-pentacles', 'Suit of Pentacles', PENTS_RAW, 'twin_pillars', 'metatron', 'celestial_filigree'),
  },
];

export const DEFAULT_FORGE_DESIGN: TarotCardDesign = {
  stockColor: '#210B2C',
  secondaryGlowColor: '#BC96E6',
  patternId: 'stipple_stars',
  patternColor: '#BC96E6',
  patternOpacity: 0.38,
  printId: 'hypnotic_portal',
  printAccentColor: '#BC96E6',
  borderId: 'celestial_filigree',
  borderColor: '#FFD166',
  romanNumeral: 'XVII',
  title: 'THE CELESTIAL VEIL',
  subtitle: 'ARCANA ATELIER',
  holoIntensity: 0.65,
  sigils: [
    {
      uid: 'init-1',
      sigilId: 'all_seeing_eye',
      x: 0.5,
      y: 0.34,
      scale: 0.38,
      rotation: 0,
      flipX: false,
      color: '#FFD166',
      foil: true,
    },
    {
      uid: 'init-2',
      sigilId: 'reaching_hand',
      x: 0.5,
      y: 0.61,
      scale: 0.4,
      rotation: -1.52,
      flipX: false,
      color: '#BC96E6',
      foil: true,
    },
  ],
};
