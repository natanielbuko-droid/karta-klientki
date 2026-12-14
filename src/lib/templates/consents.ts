/**
 * Szablony zgód – przedłużanie i stylizacja rzęs.
 *
 * UWAGA: to wzory przygotowane do typowej jednoosobowej działalności.
 * Nie stanowią porady prawnej. Przed użyciem zweryfikuj je z prawnikiem
 * lub inspektorem ochrony danych i uzupełnij dane salonu w zmiennych
 * środowiskowych BUSINESS_*.
 *
 * Każda zmiana treści = podbij CONSENT_TEMPLATE_VERSION. Wersja i pełna
 * treść zapisują się w tabeli consents (snapshot), więc zawsze wiadomo,
 * co dokładnie klientka podpisała.
 */

export const CONSENT_TEMPLATE_VERSION = "2026-12-v1";

export type BusinessInfo = {
  name: string;
  owner: string;
  address: string;
  nip: string;
  email: string;
  phone: string;
};

export type ConsentSection = {
  key: "rodo_info" | "health_data" | "treatment" | "photos";
  title: string;
  paragraphs: string[];
  /** Tekst przy checkboxie. */
  checkbox?: string;
  required: boolean;
};

function admin(b: BusinessInfo) {
  const parts = [b.owner && `${b.owner}`, b.name, b.address, b.nip && `NIP ${b.nip}`].filter(Boolean);
  return parts.join(", ");
}

export function consentSections(b: BusinessInfo): ConsentSection[] {
  const contact = [b.email && `e-mail: ${b.email}`, b.phone && `tel.: ${b.phone}`].filter(Boolean).join(", ");

  return [
    {
      key: "rodo_info",
      title: "Informacja o przetwarzaniu danych osobowych (RODO)",
      required: true,
      checkbox: "Zapoznałam/em się z informacją o przetwarzaniu danych osobowych.",
      paragraphs: [
        `1. Administratorem Twoich danych osobowych jest ${admin(b)}${contact ? ` (${contact})` : ""}.`,
        "2. Dane przetwarzamy w celu: umówienia i wykonania zabiegu, prowadzenia karty klientki i historii zabiegów (art. 6 ust. 1 lit. b RODO), kontaktu w sprawie wizyt (art. 6 ust. 1 lit. f RODO), wypełnienia obowiązków podatkowych i księgowych (art. 6 ust. 1 lit. c RODO) oraz ewentualnej obrony przed roszczeniami (art. 6 ust. 1 lit. f RODO).",
        "3. Dane o stanie zdrowia (wywiad przed zabiegiem) przetwarzamy wyłącznie na podstawie Twojej wyraźnej zgody (art. 9 ust. 2 lit. a RODO), aby bezpiecznie wykonać zabieg.",
        "4. Odbiorcami danych mogą być wyłącznie podmioty wspierające nas technicznie (dostawca hostingu i bazy danych w Unii Europejskiej, dostawca kalendarza i poczty e-mail) na podstawie umów powierzenia, a także biuro rachunkowe i organy uprawnione na mocy przepisów.",
        "5. Dane przechowujemy przez okres korzystania z usług, a następnie do upływu terminu przedawnienia roszczeń (co do zasady 3 lata od ostatniej wizyty, a w zakresie dokumentów księgowych – 5 lat od końca roku podatkowego). Dane zdrowotne usuwamy wcześniej, jeśli wycofasz zgodę.",
        "6. Masz prawo dostępu do danych, ich sprostowania, usunięcia, ograniczenia przetwarzania, przenoszenia danych, wniesienia sprzeciwu oraz cofnięcia zgody w dowolnym momencie – bez wpływu na zgodność z prawem przetwarzania przed jej cofnięciem.",
        "7. Masz prawo wnieść skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa).",
        "8. Podanie danych jest dobrowolne, ale niezbędne do wykonania zabiegu. Nie podejmujemy wobec Ciebie zautomatyzowanych decyzji ani nie profilujemy Twoich danych.",
      ],
    },
    {
      key: "health_data",
      title: "Zgoda na przetwarzanie danych o zdrowiu i dokumentację zabiegu",
      required: true,
      checkbox:
        "Wyrażam zgodę na przetwarzanie moich danych o stanie zdrowia podanych w wywiadzie oraz na wykonywanie zdjęć oczu przed i po zabiegu wyłącznie w celu dokumentacji w mojej karcie klientki.",
      paragraphs: [
        "Dane z wywiadu zdrowotnego oraz zdjęcia przed/po zabiegu są przechowywane w zabezpieczonej karcie klientki, dostępnej wyłącznie dla stylistki. Zdjęcia dokumentacyjne nie są publikowane.",
      ],
    },
    {
      key: "treatment",
      title: "Świadoma zgoda na zabieg stylizacji rzęs",
      required: true,
      checkbox: "Wyrażam świadomą zgodę na wykonanie zabiegu i potwierdzam prawdziwość informacji w wywiadzie.",
      paragraphs: [
        "1. Oświadczam, że informacje podane w wywiadzie są zgodne z prawdą i kompletne. Zobowiązuję się poinformować stylistkę o każdej zmianie stanu zdrowia przed kolejną wizytą.",
        "2. Zostałam/em poinformowana/y o przebiegu zabiegu: rzęsy syntetyczne są przyklejane do rzęs naturalnych klejem na bazie cyjanoakrylanu; zabieg trwa zwykle od 1,5 do 3 godzin i wymaga leżenia z zamkniętymi oczami.",
        "3. Zostałam/em poinformowana/y o możliwych skutkach ubocznych, m.in.: zaczerwienieniu, łzawieniu, pieczeniu lub obrzęku powiek, reakcji alergicznej lub podrażnieniu na składniki kleju (także po kilku wcześniejszych zabiegach bez reakcji), osłabieniu rzęs naturalnych przy niewłaściwej pielęgnacji.",
        "4. Zostałam/em poinformowana/y o przeciwwskazaniach do zabiegu, m.in.: alergia na cyjanoakrylan, stany zapalne i infekcje oczu lub powiek, niedawne zabiegi okulistyczne, chemioterapia, nadwrażliwość oczu. W razie ich wystąpienia stylistka może odmówić wykonania zabiegu.",
        "5. Zobowiązuję się przestrzegać otrzymanych zaleceń pozabiegowych. W razie wystąpienia niepokojących objawów (silny obrzęk, ból, utrzymujące się zaczerwienienie) niezwłocznie skontaktuję się ze stylistką i lekarzem.",
        "6. Rozumiem, że efekt zabiegu i jego trwałość zależą od indywidualnych cech rzęs naturalnych, cyklu ich wzrostu oraz pielęgnacji.",
      ],
    },
    {
      key: "photos",
      title: "Zgoda na publikację wizerunku (opcjonalna)",
      required: false,
      checkbox:
        "Wyrażam zgodę na publikację zdjęć moich rzęs/oczu (bez podawania imienia i nazwiska) w portfolio, na stronie internetowej i w mediach społecznościowych salonu.",
      paragraphs: [
        "Zgoda jest dobrowolna i nie ma wpływu na wykonanie zabiegu. Możesz ją cofnąć w każdej chwili – zdjęcia zostaną usunięte z kanałów kontrolowanych przez salon.",
      ],
    },
  ];
}
