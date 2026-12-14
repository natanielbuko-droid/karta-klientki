/**
 * Szablony zaleceń pozabiegowych (przedłużanie i stylizacja rzęs).
 * Treść można dowolnie edytować przed wysłaniem klientce.
 * Zalecenia mają charakter pielęgnacyjny, nie są poradą medyczną.
 */

export type RecommendationTemplate = {
  key: string;
  title: string;
  content: string;
};

const WARNING =
  "Jeśli pojawi się silne zaczerwienienie, obrzęk, ból lub swędzenie utrzymujące się dłużej niż 24 godziny – skontaktuj się ze mną i z lekarzem. Nie próbuj samodzielnie zdejmować rzęs.";

export const RECOMMENDATION_TEMPLATES: RecommendationTemplate[] = [
  {
    key: "przedluzanie",
    title: "Zalecenia po przedłużaniu rzęs",
    content: `Dziękuję za wizytę! Aby rzęsy wyglądały pięknie jak najdłużej:

Pierwsze 24–48 godzin
• Nie mocz rzęs – unikaj płaczu, pary, sauny, basenu i intensywnego treningu.
• Nie używaj tuszu do rzęs ani kosmetyków tłustych w okolicy oczu.

Codzienna pielęgnacja
• Myj rzęsy raz dziennie pianką do rzęs i miękkim pędzelkiem, a następnie delikatnie osusz (zimnym nawiewem suszarki lub bibułką).
• Czesz rzęsy rano i wieczorem suchą szczoteczką (spiralką) od połowy długości w stronę końcówek.
• Do demakijażu używaj płynów bezolejowych (micelarnych bez olejów). Oleje rozpuszczają klej.
• Nie pocieraj oczu i nie używaj zalotki.
• Śpij na plecach lub na boku – unikaj spania twarzą w poduszce.
• Nie wyrywaj ani nie obcinaj rzęs – to uszkadza rzęsy naturalne.

Uzupełnienie
• Zalecane co 2–3 tygodnie. Przyjdź z czystymi rzęsami, bez makijażu oczu.

${WARNING}`,
  },
  {
    key: "uzupelnienie",
    title: "Zalecenia po uzupełnieniu rzęs",
    content: `Dziękuję za wizytę! Krótkie przypomnienie pielęgnacji:

• Przez 24 godziny nie mocz rzęs i unikaj sauny oraz basenu.
• Codziennie myj rzęsy pianką i czesz je suchą spiralką.
• Używaj wyłącznie bezolejowych kosmetyków do demakijażu.
• Nie pocieraj oczu, nie używaj zalotki ani tuszu.
• Kolejne uzupełnienie zaplanuj za 2–3 tygodnie.

${WARNING}`,
  },
  {
    key: "lifting",
    title: "Zalecenia po liftingu i laminacji rzęs",
    content: `Dziękuję za wizytę! Aby efekt liftingu utrzymał się 6–8 tygodni:

• Przez 24 godziny nie mocz rzęs, nie maluj ich tuszem i unikaj pary oraz sauny.
• Przez 48 godzin nie śpij twarzą w poduszce i nie pocieraj oczu.
• Po 24 godzinach możesz używać tuszu – zmywaj go delikatnie płynem micelarnym.
• Codziennie czesz rzęsy spiralką, możesz stosować odżywkę lub serum do rzęs.
• Nie używaj zalotki.
• Kolejny zabieg zalecany najwcześniej po 6–8 tygodniach.

${WARNING}`,
  },
  {
    key: "zdjecie",
    title: "Zalecenia po zdjęciu rzęs",
    content: `Rzęsy przedłużane zostały bezpiecznie usunięte. Co dalej:

• Przez 24 godziny nie stosuj tuszu ani kosmetyków drażniących.
• Stosuj odżywkę lub serum regenerujące do rzęs raz dziennie przez 4–6 tygodni.
• Jeśli planujesz ponowną aplikację – daj rzęsom naturalnym kilka dni odpoczynku.

${WARNING}`,
  },
];

export function getRecommendationTemplate(key: string) {
  return RECOMMENDATION_TEMPLATES.find((t) => t.key === key);
}
