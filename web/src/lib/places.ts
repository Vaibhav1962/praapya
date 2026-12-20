// Place names in the language being read. The airport list (data/iata.json) already carries a Devanagari name for most
// Indian airports; the ones it lacks are named here, so the Hindi counter card never mixes "Delhi से Mumbai".

import { airportForCode, codeForCity } from "./iata";
import type { Lang } from "./format";

const HI: Record<string, string> = {
  GOI: "गोवा", GOX: "गोवा", AMS: "एम्स्टर्डम", MAD: "मैड्रिड", BCN: "बार्सिलोना", FCO: "रोम", MXP: "मिलान", ZRH: "ज्यूरिख", VIE: "वियना",
  MUC: "म्यूनिख", CPH: "कोपेनहेगन", ARN: "स्टॉकहोम", OSL: "ओस्लो", HEL: "हेलसिंकी", DUB: "डबलिन", LIS: "लिस्बन", ATH: "एथेंस", BRU: "ब्रसेल्स",
  WAW: "वारसॉ", PRG: "प्राग", BUD: "बुडापेस्ट", MAN: "मैनचेस्टर", BHX: "बर्मिंघम", EDI: "एडिनबरा", IST: "इस्तांबुल", HKG: "हांगकांग",
  NRT: "टोक्यो", ICN: "सियोल", PEK: "बीजिंग", PVG: "शंघाई", CGK: "जकार्ता", MNL: "मनीला", SYD: "सिडनी", MEL: "मेलबर्न", YYZ: "टोरंटो",
  YVR: "वैंकूवर", LAX: "लॉस एंजिल्स", SFO: "सैन फ्रांसिस्को", ORD: "शिकागो", EWR: "नेवार्क", DAC: "ढाका", MCT: "मस्कट", JED: "जेद्दा",
  RUH: "रियाद", KWI: "कुवैत", BAH: "बहरीन", SHJ: "शारजाह",
  // The names a passenger uses, where the list's first Devanagari alias is a longer form.
  DEL: "दिल्ली", BOM: "मुंबई", BLR: "बेंगलुरु", MAA: "चेन्नई", CCU: "कोलकाता", HYD: "हैदराबाद", JAI: "जयपुर",
};

const DEVANAGARI = /[\u0900-\u097F]/;

/** The place a code or a city name stands for, written in `lang`. Unknown text is returned unchanged. */
export function cityName(place: string, lang: Lang): string {
  const text = place.trim();
  if (!text) return "";
  const code = codeForCity(text);
  const airport = airportForCode(code);
  if (!airport) return text;
  if (lang === "en") return airport.city;
  return HI[code] ?? airport.aliases?.find((a) => DEVANAGARI.test(a)) ?? airport.city;
}
