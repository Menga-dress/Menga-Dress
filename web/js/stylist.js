// Stylist interno: compone gli outfit con regole di stile, senza AI esterne né costi.
import { NEUTRALS, SUBTYPES, findSubtype } from './catalog.js';

// Formalità ideale per occasione (1 molto casual … 5 molto elegante).
const OCCASION_FORMALITY = {
  lavoro: [3, 4], tempo_libero: [1, 3], serata: [3, 4], sport: [1, 1], evento: [4, 5], viaggio: [1, 2],
};

// Cosa cerca ogni umore: stili preferiti, colori vivaci o neutri, fantasie.
// formality sposta l'eleganza dell'occasione; colors dice come premiare l'insieme dei colori:
// calm = tutto neutro e morbido, accent = un solo colore deciso, mix = più colori e fantasie insieme.
const MOOD_PREFS = {
  energico: { styles: ['sporty', 'streetwear', 'casual'], bright: 1, patterns: 0 },
  rilassato: { styles: ['casual', 'minimal'], bright: -0.5, patterns: 0, formality: -0.5, colors: 'calm' },
  elegante: { styles: ['formal', 'classic', 'smart_casual'], bright: -0.5, patterns: -0.5, formality: 1 },
  creativo: { styles: ['edgy', 'boho', 'streetwear', 'romantic'], bright: 1, patterns: 1, colors: 'mix' },
  comodo: { styles: ['casual', 'sporty'], bright: 0, patterns: 0, formality: -1 },
  sicuro: { styles: ['classic', 'smart_casual', 'minimal'], bright: 0, patterns: -0.5, formality: 0.5, colors: 'accent' },
};

// Dress code: eleganza fissa e capi ammessi. "only" = solo questi tipi per categoria, "no" = tipi vietati.
// I capi con un nome libero (non tra i tipi dell'app) passano se la loro formalità è vicina.
export const DRESS_CODES = {
  libero: { label: 'Libero', icon: '✨', text: 'Nessuna regola: decide l\'occasione.' },
  casual: {
    label: 'Casual', icon: '👕', formality: [1, 2], check: 'comodo, senza capi da cerimonia',
    text: 'Jeans, t-shirt, felpa e sneakers. Niente capi da cerimonia.',
    no: ['Camicia elegante', 'Pantaloni eleganti', 'Abito elegante', 'Completo', 'Scarpe eleganti', 'Décolleté', 'Blazer'],
  },
  smart: {
    label: 'Smart casual', icon: '👞', formality: [2, 4], check: 'curato ma non formale',
    text: 'Chino o jeans scuri, camicia o polo, mocassini o sneakers pulite. Niente felpe, tute o abbigliamento sportivo.',
    no: ['Felpa', 'Maglia sportiva', 'Pantaloni sportivi', 'Leggings', 'Bermuda', 'Cargo', 'Scarpe da corsa', 'Tuta', 'Completo', 'Abito elegante', 'Sandali'],
  },
  business: {
    label: 'Business', icon: '👔', formality: [4, 5], jacket: true, check: 'giacca presente, niente jeans né sneakers',
    text: 'Giacca e camicia, pantalone elegante, scarpe in pelle. Niente jeans, felpe o sneakers.',
    only: {
      top: ['Camicia', 'Camicia elegante', 'Camicetta', 'Maglione', 'Cardigan'],
      bottom: ['Pantaloni eleganti', 'Chino', 'Gonna'],
      dress: ['Completo', 'Abito elegante', 'Vestito'],
      outerwear: ['Blazer', 'Cappotto', 'Trench'],
      shoes: ['Scarpe eleganti', 'Mocassini', 'Décolleté', 'Stivaletti'],
    },
  },
  elegante: {
    label: 'Elegante', icon: '🎩', formality: [4, 5], jacket: true, check: 'abito e scarpe eleganti',
    text: 'Abito o completo, camicia elegante e scarpe eleganti. Per cerimonie, matrimoni e serate importanti.',
    only: {
      top: ['Camicia elegante', 'Camicetta'],
      bottom: ['Pantaloni eleganti', 'Gonna'],
      dress: ['Completo', 'Abito elegante'],
      outerwear: ['Blazer', 'Cappotto'],
      shoes: ['Scarpe eleganti', 'Décolleté'],
    },
  },
  sportivo: {
    label: 'Sportivo', icon: '🏃', formality: [1, 2], check: 'tutto comodo e tecnico',
    text: 'Abbigliamento tecnico e scarpe da corsa: per palestra, corsa o partita.',
    only: {
      top: ['Maglia sportiva', 'T-shirt', 'Felpa'],
      bottom: ['Pantaloni sportivi', 'Leggings', 'Bermuda'],
      dress: ['Tuta'],
      outerwear: ['Piumino', 'Impermeabile', 'Giubbotto'],
      shoes: ['Scarpe da corsa', 'Sneakers'],
    },
  },
};

// Il capo va bene per il dress code?
export function fitsDressCode(it, code) {
  const dc = DRESS_CODES[code];
  if (!dc || !dc.formality) return true;
  const sub = findSubtype(it.category, it.subcategory);
  if (!sub) {
    const f = it.formality || 3;
    return f >= dc.formality[0] - 1 && f <= dc.formality[1] + 1;
  }
  if (dc.only?.[it.category]) return dc.only[it.category].includes(sub.name);
  return !(dc.no || []).includes(sub.name);
}

// Legge un invito o un messaggio e indovina il dress code (e l'occasione). Tutto sul telefono.
const INVITE_RULES = [
  [/black tie|white tie|cravatta nera|smoking|frac|gala|abito lungo|cerimoni|matrimoni|nozze|sposi|battesim|comunion|cresim|laurea/, 'elegante', 'evento'],
  [/cocktail|formale|formal\b|elegant/, 'elegante', 'serata'],
  [/business casual|smart casual|smart|aperitiv|cena|ristorante|teatro|elegante informale/, 'smart', 'serata'],
  [/business|giacca e cravatta|colloquio|riunione|meeting|conferenza|ufficio|cliente|presentazione|lavoro/, 'business', 'lavoro'],
  [/sport|palestra|gym|corsa|running|calcetto|partita|trekking|escursion|bici/, 'sportivo', 'sport'],
  [/casual|informale|grigliata|barbecue|picnic|spiaggia|mare|festa|compleanno|amici|gita/, 'casual', 'tempo_libero'],
];
export function readInvite(text) {
  const all = String(text || '').toLowerCase();
  // Se l'invito scrive "dress code: …", conta prima quello che segue.
  const dcAt = all.search(/dress ?code|abbigliamento/);
  if (dcAt >= 0) {
    const r = readInviteText(all.slice(dcAt).slice(0, 60));
    if (r) {
      const occ = readInviteText(all.slice(0, dcAt));
      return occ ? { ...r, occasion: occ.occasion } : r;
    }
  }
  return readInviteText(all);
}

function readInviteText(t) {
  for (const [re, code, occasion] of INVITE_RULES) {
    const m = t.match(re);
    if (m) {
      // La parola intera, per dire cosa ho letto ("aperitivo", non "aperitiv").
      let end = m.index + m[0].length;
      while (end < t.length && /\p{L}/u.test(t[end])) end++;
      return { code, occasion, word: t.slice(m.index, end) };
    }
  }
  return null;
}

const SEASON_LABEL = { spring: 'primavera', summer: 'estate', autumn: 'autunno', winter: 'inverno' };

function currentSeason(weather) {
  if (weather) {
    const avg = (weather.min + weather.max) / 2;
    if (avg < 9) return 'winter';
    if (avg > 22) return 'summer';
  }
  const m = new Date().getMonth();
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}

// Capi "idea": quando nell'armadio manca qualcosa, lo stylist propone un capo da aggiungere.
const IDEA_COLORS = {
  top: ['bianco', 'azzurro', 'blu navy', 'grigio chiaro', 'nero', 'verde oliva', 'bordeaux', 'rosa'],
  bottom: ['blu navy', 'beige', 'grigio', 'nero'],
  dress: ['nero', 'blu navy', 'verde oliva', 'bordeaux'],
  outerwear: ['blu navy', 'beige', 'nero', 'grigio'],
  shoes: ['bianco', 'marrone', 'nero'],
};
const IDEA_COLOR_BY_TYPE = {
  Jeans: ['denim', 'nero'], 'Giacca di jeans': ['denim'], Trench: ['beige'], Piumino: ['nero', 'blu navy'],
  'Scarpe da corsa': ['grigio', 'nero'], Sneakers: ['bianco'], Stivaletti: ['marrone', 'nero'], Polacchini: ['marrone', 'beige'],
  Mocassini: ['marrone', 'nero'], 'Scarpe eleganti': ['nero', 'marrone'], Sandali: ['marrone'], Décolleté: ['nero', 'beige'], Leggings: ['nero'], 'Pantaloni sportivi': ['nero', 'grigio'],
  'Maglia sportiva': ['nero', 'blu'], 'Abito elegante': ['nero', 'blu navy'], Completo: ['blu navy', 'grigio'],
};
const WOMEN_ONLY = new Set(['Camicetta', 'Top', 'Gonna', 'Leggings', 'Vestito', 'Abito elegante', 'Décolleté']);

function ideaItems(gender) {
  const out = [];
  for (const cat of Object.keys(IDEA_COLORS)) {
    for (const sub of SUBTYPES[cat]) {
      if (gender !== 'donna' && WOMEN_ONLY.has(sub.name)) continue;
      if (cat === 'dress' && sub.name === 'Tuta') continue;
      for (const c of IDEA_COLOR_BY_TYPE[sub.name] || IDEA_COLORS[cat]) out.push(ideaItem(cat, sub.name, c));
    }
  }
  return out;
}

// Un capo "da prendere" (anche fuori dalla lista delle idee): serve con l'armadio vuoto.
export function ideaItem(category, subcategory, color) {
  const sub = findSubtype(category, subcategory) || {};
  return {
    id: `idea:${category}:${subcategory}:${color}`, idea: true, category, subcategory,
    colors: [color], formality: sub.formality, seasons: sub.seasons, styles: sub.styles, pattern: 'solid',
    timesWorn: 1,
  };
}

// Gli outfit salvati tengono gli id dei capi da prendere: da qui si ricostruisce il capo.
export function ideaFromId(id) {
  const m = /^idea:([^:]+):([^:]+):(.+)$/.exec(String(id || ''));
  return m ? ideaItem(m[1], m[2], m[3]) : null;
}

// Nome dell'idea in italiano corretto: "camicia bianca", "pantaloni neri".
const FEM = new Set(['Camicia', 'Camicia elegante', 'Camicetta', 'Felpa', 'Maglia sportiva', 'Gonna', 'Tuta', 'Giacca di jeans', 'T-shirt', 'Polo']);
const PLURAL_M = new Set(['Jeans', 'Chino', 'Pantaloni eleganti', 'Pantaloni sportivi', 'Bermuda', 'Leggings', 'Mocassini', 'Stivaletti', 'Polacchini', 'Sandali']);
const PLURAL_F = new Set(['Scarpe da corsa', 'Scarpe eleganti', 'Sneakers', 'Décolleté']);
export function ideaName(it) {
  const n = it.subcategory;
  const g = FEM.has(n) ? 'a' : PLURAL_M.has(n) ? 'i' : PLURAL_F.has(n) ? 'e' : 'o';
  const words = (it.colors?.[0] || '').split(' ').map((w, i) => {
    if (i > 0) return w;
    if (w === 'bianco') return { o: 'bianco', a: 'bianca', i: 'bianchi', e: 'bianche' }[g];
    if (w === 'grigio') return { o: 'grigio', a: 'grigia', i: 'grigi', e: 'grigie' }[g];
    if (/^(nero|rosso|giallo|azzurro)$/.test(w)) return w.slice(0, -1) + g;
    if (/^(marrone|verde|arancione)$/.test(w) && (g === 'i' || g === 'e')) return w.slice(0, -1) + 'i';
    return w;
  });
  return `${n.toLowerCase()} ${words.join(' ')}`.trim();
}

const RAIN_COATS = new Set(['Trench', 'Impermeabile', 'Piumino', 'Cappotto']);

const warmthOf = (it) => findSubtype(it.category, it.subcategory)?.warmth ?? 2;
const isNeutral = (c) => NEUTRALS.has(c);
const daysSince = (iso) => (iso ? (Date.now() - Date.parse(iso)) / 86400000 : Infinity);

function scoreItem(it, ctx) {
  let s = 0;
  const [lo, hi] = ctx.formality;
  const f = it.formality || 3;
  if (f < lo) s -= (lo - f) * 2.5;
  if (f > hi) s -= (f - hi) * 2.5;
  if (it.seasons?.length && !it.seasons.includes(ctx.season)) s -= 3;
  // Stili del capo più quelli del suo tipo, così anche i capi già salvati seguono il catalogo.
  const styles = new Set([...(it.styles || []), ...(findSubtype(it.category, it.subcategory)?.styles || [])]);
  for (const st of styles) {
    if (ctx.mood.styles.includes(st)) s += 1;
    if (ctx.profileStyles.includes(st)) s += 0.7;
  }
  for (const c of it.colors || []) {
    if (ctx.avoid.some((a) => c.includes(a))) s -= 3;
    if (ctx.liked.some((a) => c.includes(a))) s += 0.8;
    if (!isNeutral(c)) s += 0.5 * ctx.mood.bright;
  }
  if (it.pattern && it.pattern !== 'solid') s += 0.6 * ctx.mood.patterns;
  // Capi indossati di recente: meglio lasciarli riposare.
  const d = daysSince(it.lastWorn);
  if (d < 2) s -= 3; else if (d < 5) s -= 1.2;
  // Capi mai messi: una piccola spinta per usarli.
  if (!it.timesWorn) s += 0.4;
  // Caldo e freddo.
  const w = warmthOf(it);
  if (ctx.weather) {
    if (ctx.weather.max >= 25 && w === 3) s -= 3;
    if (ctx.weather.max <= 10 && w === 1 && it.category !== 'top') s -= 1.5;
    if (ctx.weather.rain >= 50 && it.category === 'outerwear') s += RAIN_COATS.has(it.subcategory) ? 2 : -1.5;
    if (ctx.weather.rain >= 50 && it.subcategory === 'Sandali') s -= 3;
  }
  return s;
}

// Regole dei colori, da stilista classico: neutri più al massimo un colore protagonista.
// Accenti "classici" (profondi o tenui) stanno bene coi neutri e tra loro solo in coppie collaudate;
// i colori "forti" vanno da soli. Mai tre colori insieme, mai tutto dello stesso colore (tranne il nero).
const LOUD = new Set(['giallo', 'arancione', 'rosso', 'rosa', 'verde', 'viola', 'senape', 'ocra']);
const pairKey = (a, b) => [a, b].sort().join('+');
// Coppie di colori che stanno bene insieme anche fuori dai neutri.
const GOOD_PAIRS = new Set([
  ['azzurro', 'blu'], ['azzurro', 'bordeaux'], ['azzurro', 'rosa'], ['azzurro', 'verde oliva'],
  ['blu', 'bordeaux'], ['bordeaux', 'rosa'], ['verde oliva', 'ocra'], ['verde oliva', 'senape'], ['verde oliva', 'bordeaux'],
].map(([a, b]) => pairKey(a, b)));
// Le sfumature dello stesso colore contano come uno solo.
const FAMILY = { 'grigio chiaro': 'grigio', 'blu navy': 'blu', senape: 'giallo' };
const familyOf = (c) => FAMILY[c] || c;

// Com'è l'insieme dei colori: protagonisti, coppie, monocromia.
export function colorPlan(pieces) {
  const main = pieces.map((p) => p.colors?.[0]).filter(Boolean);
  const bright = [...new Set(main.filter((c) => !isNeutral(c)))];
  const loud = bright.filter((c) => LOUD.has(c));
  const pair = bright.length === 2 ? (GOOD_PAIRS.has(pairKey(...bright)) ? 'good' : loud.length ? 'clash' : 'ok') : null;
  // Monocromia: i vestiti (scarpe escluse) tutti dello stesso colore, o sopra e sotto uguali.
  const clothes = pieces.filter((p) => p.category !== 'shoes' && p.colors?.[0]);
  const fams = new Set(clothes.map((p) => familyOf(p.colors[0])));
  const top = pieces.find((p) => p.category === 'top');
  const bottom = pieces.find((p) => p.category === 'bottom');
  const sameTB = top && bottom && top.colors?.[0] && familyOf(top.colors[0]) === familyOf(bottom.colors?.[0] || '');
  const mono = clothes.length >= 2 && fams.size === 1 ? [...fams][0] : null;
  // Lo stesso colore protagonista su più vestiti (es. maglione e blazer bordeaux): troppo carico.
  const accentPieces = clothes.filter((p) => !isNeutral(p.colors[0])).map((p) => familyOf(p.colors[0]));
  const repeated = accentPieces.length > new Set(accentPieces).size;
  return { bright, loud, pair, mono, repeated, sameTB: sameTB ? familyOf(top.colors[0]) : null };
}

function harmony(pieces, ctx) {
  let s = 0;
  const tone = ctx.mood.colors;
  const { bright, loud, pair, mono, repeated, sameTB } = colorPlan(pieces);
  if (bright.length === 0) s += tone === 'calm' ? 2.5 : tone === 'accent' ? 0 : 1; // tutto neutro: sempre elegante
  else if (bright.length === 1) s += tone === 'accent' ? 3.5 : tone === 'calm' ? (loud.length ? 0 : 1) : 2; // un solo colore protagonista
  else if (bright.length === 2) {
    // Due colori: bene solo le coppie classiche (azzurro e blu, azzurro e bordeaux…); due colori forti stonano.
    if (pair === 'good') s += tone === 'mix' ? 2.5 : 0.5;
    else if (pair === 'clash') s -= tone === 'mix' ? 2 : 5;
    else s += tone === 'mix' ? 1.5 : -2;
  } else s -= tone === 'mix' ? 4 : 7; // tre colori o più: troppo
  if (loud.length > 1) s -= 2;
  // Tutto dello stesso colore (es. tutto grigio): piatto. Il total black invece è un classico.
  if (mono) s -= mono === 'nero' ? 0.5 : mono === 'bianco' ? 2 : 4;
  // Sopra e sotto dello stesso colore (fuori dal completo): meglio staccare.
  else if (sameTB && sameTB !== 'nero') s -= sameTB === 'bianco' ? 1 : 2.5;
  if (repeated && !mono) s -= tone === 'mix' ? 0.5 : 2;
  const patterned = pieces.filter((p) => p.pattern && p.pattern !== 'solid').length;
  if (patterned > 1) s -= tone === 'mix' ? 1 : 2.5;
  // Formalità coerente tra i pezzi.
  const fs = pieces.map((p) => p.formality || 3);
  s -= (Math.max(...fs) - Math.min(...fs) > 2 ? 2 : 0);
  // Ricordi: abbinamenti già votati.
  const ids = new Set(pieces.map((p) => p.id));
  for (const o of ctx.history) {
    if (!o.rating) continue;
    const shared = o.itemIds.filter((id) => ids.has(id)).length;
    if (shared >= 2) s += o.rating === 'up' ? 1.5 : -3;
  }
  return s;
}

function explain(pieces, ctx, extras) {
  const parts = [];
  const occ = { lavoro: 'il lavoro', tempo_libero: 'il tempo libero', serata: 'la serata', sport: 'lo sport', evento: 'un evento', viaggio: 'il viaggio' }[ctx.occasion] || 'oggi';
  if (ctx.code) {
    parts.push(`Adatto al dress code ${DRESS_CODES[ctx.code].label.toLowerCase()} per ${occ}`);
    return explainRest(pieces, ctx, extras, parts);
  }
  const [lo, hi] = ctx.formality;
  const fits = pieces.every((x) => (x.formality || 3) >= lo - 0.5 && (x.formality || 3) <= hi + 0.5);
  const allIdeas = pieces.every((x) => x.idea);
  parts.push(fits || allIdeas ? `Livello di eleganza giusto per ${occ}` : `La scelta più adatta per ${occ} tra i tuoi capi`);
  return explainRest(pieces, ctx, extras, parts);
}

function explainRest(pieces, ctx, extras, parts) {
  const { bright, pair } = colorPlan(pieces);
  if (!bright.length) parts.push('colori neutri che stanno bene insieme');
  else if (bright.length === 1) parts.push(`${/^[aeiou]/.test(bright[0]) ? "l'" : 'il '}${bright[0]} come unico colore protagonista`);
  else if (pair === 'good') parts.push(`una coppia di colori classica (${bright.join(' e ')})`);
  else parts.push(`un abbinamento vivace (${bright.join(' e ')})`);
  if (extras.outer) parts.push(`${extras.outer.subcategory?.toLowerCase() || 'giacca'} perché ${ctx.weather?.rain >= 50 ? 'è prevista pioggia' : 'fa fresco'}`);
  const mood = { energico: 'energico', rilassato: 'rilassato', elegante: 'elegante', creativo: 'creativo', comodo: 'in vena di comodità', sicuro: 'sicuro di te' }[ctx.moodKey] || 'bene';
  return `${parts.join(', ')}. Pensato per quando ti senti ${mood}.`;
}

function titleFor(pieces, ctx) {
  const main = pieces[0];
  const color = main.colors?.[0] || '';
  const names = { lavoro: 'Ufficio', tempo_libero: 'Tempo libero', serata: 'Sera', sport: 'Sport', evento: 'Evento', viaggio: 'Viaggio' };
  return `${names[ctx.occasion] || 'Look'} ${color ? 'in ' + color : ''}`.trim();
}

// fresh: un outfit con UN capo che non hai (tipo e colore nuovi per te), abbinato ai tuoi capi.
// ownOnly: solo capi del tuo armadio (se non bastano per un outfit, si torna alle idee).
export function suggestOutfits(args) {
  if (args.ownOnly) {
    const own = suggestOutfitsCore({ ...args, ownOnly: true });
    const count = args.count || 3;
    if (own.length >= count || !own.length) {
      if (own.length) return own;
    } else {
      // Coi tuoi capi non escono abbastanza outfit diversi: completo con capi da prendere.
      const taken = new Set(own.map((o) => o.item_ids.join('|')));
      const more = suggestOutfitsCore({ ...args, ownOnly: false, count: count * 3 })
        .filter((o) => !taken.has(o.item_ids.join('|')));
      return [...own, ...more].slice(0, count);
    }
  }
  return suggestOutfitsCore({ ...args, ownOnly: false });
}

function suggestOutfitsCore({ items, profile, history, mood, occasion, weather, dressCode = 'libero', count = 3, seed = Math.random(), fresh = false, ownOnly = false, fitOnly = false }) {
  const dc = DRESS_CODES[dressCode]?.formality ? DRESS_CODES[dressCode] : null;
  const ok = (it) => !dc || fitsDressCode(it, dressCode);
  // Ai tuoi capi si aggiungono le idee: se in una categoria hai già qualcosa, l'idea
  // parte svantaggiata e vince solo se i tuoi capi non vanno proprio bene.
  // Con un dress code restano solo i capi ammessi (tuoi e idee).
  const ideas = ownOnly || fresh ? [] : ideaItems(profile?.gender).filter(ok);
  const owned = (cat) => items.filter((i) => i.category === cat && ok(i));
  const by = (cat) => [...owned(cat), ...ideas.filter((i) => i.category === cat)];
  const have = new Set(items.map((i) => `${i.subcategory}|${i.colors?.[0] || ''}`));
  const ideaPenalty = (it) => {
    if (!it.idea || fitOnly) return 0; // fuori armadio: le idee competono alla pari
    return owned(it.category).length ? 6 : 0;
  };
  const moodPrefs = MOOD_PREFS[mood] || MOOD_PREFS.rilassato;
  let formality = [...(OCCASION_FORMALITY[occasion] || [1, 3])];
  if (moodPrefs.formality) formality = formality.map((v) => Math.min(5, Math.max(1, v + moodPrefs.formality)));
  // Il dress code fissa i limiti; dentro quei limiti contano ancora occasione e umore.
  // Es. Business (4–5) per Lavoro (3–4) → 4; Casual (1–2) per una Serata (3–4) → 2.
  if (dc) {
    const [dlo, dhi] = dc.formality;
    const clamp = (v) => Math.min(dhi, Math.max(dlo, v));
    formality = [clamp(formality[0]), clamp(formality[1])];
  }
  const ctx = {
    moodKey: mood, occasion, weather, history, code: dc ? dressCode : null,
    mood: moodPrefs,
    formality,
    season: currentSeason(weather),
    profileStyles: profile?.styles || [],
    liked: (profile?.likedColors || '').toLowerCase().split(/[,;]+/).map((s) => s.trim()).filter(Boolean),
    avoid: (profile?.avoidColors || '').toLowerCase().split(/[,;]+/).map((s) => s.trim()).filter(Boolean),
  };

  // Un pizzico di casualità così "Altre proposte" dà risultati diversi.
  let r = Math.floor(seed * 2 ** 31) || 1;
  const rand = () => { r = (r * 48271) % 2147483647; return r / 2147483647; };
  const ranked = (list) => list.map((it) => ({ it, s: scoreItem(it, ctx) - ideaPenalty(it) + rand() * 1.5 }))
    .sort((a, b) => b.s - a.s)
    // Poche idee per categoria, così restano varie.
    .filter((x, i, arr) => !x.it.idea || arr.slice(0, i).filter((y) => y.it.idea).length < 4)
    .slice(0, 8);

  const tops = ranked(by('top'));
  const bottoms = ranked(by('bottom'));
  const dresses = ranked(by('dress'));
  const shoes = ranked(by('shoes'));
  const outers = ranked(by('outerwear'));
  const coldOrRain = weather ? (weather.max <= 17 || weather.rain >= 50) : ctx.season === 'winter';

  const bases = [];
  for (const t of tops) for (const b of bottoms) bases.push({ pieces: [t.it, b.it], s: t.s + b.s });
  for (const d of dresses) bases.push({ pieces: [d.it], s: d.s * 2 });
  // Anche tutto da comprare va bene, ma il tuo armadio ha la precedenza.
  for (const b of bases) if (b.pieces.every((p) => p.idea) && items.length) b.s -= 4;

  // Per ogni base provo le 2 giacche e le 2 scarpe migliori: così anche con pochi capi
  // ci sono abbastanza outfit diversi tra cui scegliere.
  const candidates = bases.flatMap((base) => {
    const needOuter = coldOrRain || (dc?.jacket && !base.pieces.some((p) => p.category === 'dress'));
    const best = (list, pieces) => list.map((x) => ({ x, v: x.s + harmony([...pieces, x.it], ctx) }))
      .sort((a, b) => b.v - a.v).slice(0, 2);
    // Sopra un completo niente blazer: la giacca c'è già, al massimo un cappotto.
    const suit = base.pieces.some((p) => p.subcategory === 'Completo');
    const outerList = suit ? outers.filter((x) => !['Blazer', 'Giacca di jeans'].includes(x.it.subcategory)) : outers;
    const outerOpts = needOuter && outerList.length && !(suit && !coldOrRain) ? best(outerList, base.pieces) : [null];
    const out = [];
    outerOpts.forEach((o, oi) => {
      const withOuter = o ? [...base.pieces, o.x.it] : [...base.pieces];
      const shoeOpts = shoes.length ? best(shoes, withOuter) : [null];
      shoeOpts.forEach((sh, si) => {
        const pieces = [...withOuter];
        let s = base.s - (oi + si) * 0.5; // le alternative partono un po' indietro
        const extras = {};
        if (o) {
          if (weather?.max <= 10 && warmthOf(o.x.it) < 3) s -= 1;
          s += o.x.s; if (coldOrRain) extras.outer = o.x.it;
        }
        if (sh) { pieces.push(sh.x.it); s += sh.x.s; }
        s += harmony(pieces, ctx) * 1.5;
        out.push({ pieces, s, extras });
      });
    });
    return out;
  }).sort((a, b) => b.s - a.s);

  // Ogni pezzo con l'eleganza giusta per occasione, umore e dress code (mezzo livello di margine).
  const fitsCtx = (x) => (x.formality || 3) >= formality[0] - 0.5 && (x.formality || 3) <= formality[1] + 0.5;
  if (fresh) return freshPick(candidates);
  // fitOnly (proposte fuori armadio): solo outfit tutti in linea, se ce ne sono.
  if (fitOnly) {
    const good = candidates.filter((c) => c.pieces.every(fitsCtx));
    if (good.length) candidates.splice(0, candidates.length, ...good);
  }

  // Scelgo outfit diversi tra loro: niente stessa parte sopra o sotto ripetuta.
  const chosen = [];
  const used = new Set();
  for (const c of candidates) {
    const key = c.pieces.filter((p) => ['top', 'bottom', 'dress'].includes(p.category)).map((p) => p.id);
    const sig = c.pieces.map((p) => p.id).join('|');
    if (chosen.some((x) => x.pieces.map((p) => p.id).join('|') === sig)) continue;
    if (key.some((id) => used.has(id)) && candidates.length > count * 2) continue;
    chosen.push(c);
    key.forEach((id) => used.add(id));
    if (chosen.length === count) break;
  }
  if (chosen.length < count) {
    for (const c of candidates) {
      if (!chosen.includes(c)) chosen.push(c);
      if (chosen.length === count) break;
    }
  }

  return finish(chosen);

  // Capi nuovi: nei migliori outfit fatti coi tuoi capi provo a cambiare un pezzo con un capo
  // che non hai (tipo o colore nuovo), e tengo gli scambi che stanno meglio, uno diverso per proposta.
  function freshPick(list) {
    const pool = ideaItems(profile?.gender).filter(ok).filter((i) => !have.has(`${i.subcategory}|${i.colors[0]}`));
    const swaps = [];
    for (const c of list.slice(0, 12)) {
      c.pieces.forEach((p, k) => {
        for (const i of pool) {
          if (i.category !== p.category) continue;
          const pieces = [...c.pieces];
          pieces[k] = i;
          const novel = !items.some((x) => x.subcategory === i.subcategory);
          // Conta tutto l'outfit (umore, occasione, eleganza di ogni pezzo), non solo il capo nuovo.
          swaps.push({
            pieces, extras: c.extras.outer === p ? { outer: i } : c.extras,
            s: pieces.reduce((t, x) => t + scoreItem(x, ctx), 0) + harmony(pieces, ctx) * 1.5 + (novel ? 1 : 0) + rand() * 3,
          });
        }
      });
    }
    swaps.sort((a, b) => b.s - a.s);
    // Solo outfit in linea con occasione, umore e dress code: ogni pezzo dentro l'eleganza giusta.
    // Se non bastano, l'app completa con outfit misti (tuoi capi e capi da prendere) che seguono le stesse scelte.
    const strict = swaps.filter((c) => c.pieces.every(fitsCtx));
    swaps.splice(0, swaps.length, ...strict);
    const out = [];
    const types = new Set();
    const cats = new Set();
    const bases = new Set();
    for (const c of swaps) {
      const idea = c.pieces.find((p) => p.idea);
      const base = c.pieces.filter((p) => !p.idea).map((p) => p.id).join('|');
      // Capi nuovi di tipo e, se si può, di parte diversa (sopra, sotto, scarpe, giacca).
      if (types.has(idea.subcategory) || bases.has(base) || (cats.has(idea.category) && swaps.some((x) => !cats.has(x.pieces.find((p) => p.idea).category)))) continue;
      types.add(idea.subcategory); cats.add(idea.category); bases.add(base);
      out.push(c);
      if (out.length === count) break;
    }
    return finish(out);
  }

  function finish(list) {
  return list.map((c) => ({
    fresh,
    title: fresh ? `Con ${articleFor(c.pieces.find((p) => p.idea))}` : titleFor(c.pieces, ctx),
    item_ids: c.pieces.map((p) => p.id),
    pieces: c.pieces,
    reason: fresh ? `Un capo che non hai ancora e che sta bene con ${c.pieces.filter((p) => !p.idea).map((p) => p.subcategory?.toLowerCase()).join(', ')} del tuo armadio. ${explain(c.pieces, ctx, c.extras)}` : explain(c.pieces, ctx, c.extras),
    ideas: c.pieces.filter((p) => p.idea),
    dressCode: dc ? { key: dressCode, label: dc.label, icon: dc.icon, check: dc.check } : null,
  }));
  }
}

// "un blazer beige", "una camicia bianca", "dei jeans neri".
function articleFor(it) {
  const n = ideaName(it);
  const sub = it.subcategory;
  if (PLURAL_M.has(sub)) return /^([aeiou]|s[bcdfgklmnpqrstvz]|z|gn|ps|x)/i.test(n) ? `degli ${n}` : `dei ${n}`;
  if (PLURAL_F.has(sub)) return `delle ${n}`;
  if (FEM.has(sub)) return `una ${n}`;
  return /^(s[bcdfgklmnpqrstvz]|z|gn|ps|x)/i.test(n) ? `uno ${n}` : `un ${n}`;
}

export { SEASON_LABEL };
