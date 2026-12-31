// Plain-English glossary used by Learn mode tooltips and the Learn page.
export const G = {
  lagna: ["Lagna / Ascendant", "The sign rising on the eastern horizon at the moment of birth. It becomes house 1, and every other house is counted from it. It changes about every two hours, so it depends on the birth time."],
  rashi: ["Rashi", "A sign of the zodiac: one of twelve 30° slices of the sky the Sun, Moon and planets travel through."],
  house: ["House (bhava)", "One of twelve parts of life (self, money, siblings, home…). In this chart each sign is one house, counted from the Lagna."],
  nakshatra: ["Nakshatra", "One of 27 lunar mansions, each 13°20′ wide. The Moon spends about a day in each. Your birth nakshatra is where the Moon was."],
  pada: ["Pada", "A quarter of a nakshatra (3°20′). Each pada maps to one Navamsha sign."],
  dignity: ["Dignity", "How comfortable a planet is in its sign: exalted (strongest), own sign, friend's sign, neutral, enemy's sign, or debilitated (weakest)."],
  exalted: ["Exalted (uchcha)", "The sign where a planet gives its best results."],
  debilitated: ["Debilitated (neecha)", "The sign where a planet is weakest. Other factors can cancel this (Neecha Bhanga)."],
  moolatrikona: ["Moolatrikona", "A planet's 'office' sign: strong and purposeful, just below exaltation."],
  retrograde: ["Retrograde (vakri)", "Seen from Earth the planet appears to move backwards. Traditionally it acts with extra force and turns inward."],
  combust: ["Combust (asta)", "Too close to the Sun, so the planet's light is hidden; its significations can be weakened."],
  aspect: ["Aspect (drishti)", "Where a planet 'looks'. Every planet looks at the 7th house from itself. Mars also at the 4th and 8th, Jupiter at the 5th and 9th, Saturn at the 3rd and 10th."],
  lord: ["House lord", "The planet that rules the sign on a house. Where the lord sits tells you where that house's energy goes."],
  ayanamsa: ["Ayanamsa", "The gap between the tropical zodiac (seasons) and the sidereal zodiac (stars) used in Jyotish, about 24° today. Lahiri is the Indian government standard."],
  dasha: ["Dasha", "A period of life ruled by one planet. Vimshottari gives 120 years split among nine planets, starting from the Moon's nakshatra at birth."],
  antardasha: ["Antardasha", "A sub-period inside a main dasha. The main period sets the theme, the sub-period the current chapter."],
  varga: ["Divisional chart (varga)", "A finer chart made by dividing each sign into parts. Each one zooms into one area of life: D9 marriage, D10 career, and so on."],
  navamsha: ["Navamsha (D9)", "Each sign split into nine. The most-used divisional chart: marriage and the inner strength of every planet."],
  yoga: ["Yoga", "A special combination of planets described in the classical texts, said to give particular results."],
  tithi: ["Tithi", "A lunar day: each 12° the Moon gains on the Sun. 30 tithis make a lunar month."],
  karana: ["Karana", "Half a tithi (6°). Used to pick good times."],
  pyoga: ["Yoga (Panchanga)", "One of 27 parts of the combined Sun + Moon longitude; one of the five limbs of the day."],
  vara: ["Vara", "The weekday, counted from sunrise to sunrise."],
  panchanga: ["Panchanga", "The five limbs of time: tithi, vara, nakshatra, yoga and karana."],
  rahukala: ["Rahu kala", "About an eighth of the daytime each day, traditionally avoided for starting new things."],
  sadesati: ["Sade Sati", "The 7½ years when Saturn moves through the 12th, 1st and 2nd signs from your Moon: a time of pressure, discipline and growth."],
  kp: ["KP lords", "Krishnamurti Paddhati: sign lord, star (nakshatra) lord and sub lord of a point. KP uses the sub lord for fine timing."],
  rahu: ["Rahu", "The Moon's north node, where its path crosses the Sun's path going north. A shadow planet of desire and the new."],
  ketu: ["Ketu", "The Moon's south node, opposite Rahu. A shadow planet of detachment and the past."],
  kendra: ["Kendra (angle)", "Houses 1, 4, 7 and 10: the pillars of the chart. Planets here are prominent."],
  trikona: ["Trikona (trine)", "Houses 1, 5 and 9: houses of fortune and merit."],
  dusthana: ["Dusthana", "Houses 6, 8 and 12: houses of struggle, change and loss."],
  sidereal: ["Sidereal zodiac", "The zodiac fixed to the stars, used in Jyotish. Western astrology uses the tropical zodiac tied to the seasons."],
};

export function term(key, label) {
  const g = G[key];
  return `<span class="term" data-term="${key}">${label || (g ? g[0] : key)}</span>`;
}
