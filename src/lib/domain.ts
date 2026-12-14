/**
 * Słowniki domenowe: wywiad zdrowotny, preferencje rzęs, rodzaje zabiegów.
 * Jedno źródło prawdy dla formularza publicznego, karty klientki i PDF.
 */

export type HealthAnswer = { answer: boolean | null; details?: string };
export type Health = Record<string, HealthAnswer>;

export type HealthQuestion = {
  key: string;
  label: string;
  /** Podpowiedź do pola „szczegóły” wyświetlana po zaznaczeniu „Tak”. */
  detailsHint?: string;
  /** Odpowiedź „Tak” oznacza przeciwwskazanie lub ryzyko – wyróżniamy ją na czerwono. */
  risk: "high" | "medium";
};

export const HEALTH_QUESTIONS: HealthQuestion[] = [
  { key: "glue_allergy", label: "Czy masz stwierdzoną alergię lub reakcję na klej do rzęs (cyjanoakrylan)?", detailsHint: "Opisz reakcję", risk: "high" },
  { key: "other_allergies", label: "Czy masz inne alergie (np. lateks, kosmetyki, plastry, leki)?", detailsHint: "Na co?", risk: "medium" },
  { key: "previous_reaction", label: "Czy po wcześniejszych zabiegach na rzęsach wystąpiło zaczerwienienie, obrzęk, swędzenie lub pieczenie?", detailsHint: "Kiedy i jak?", risk: "high" },
  { key: "eye_disease", label: "Czy masz choroby oczu lub powiek (zapalenie spojówek, jęczmień, jaskra, zespół suchego oka, zapalenie brzegów powiek)?", detailsHint: "Jaka choroba?", risk: "high" },
  { key: "eye_surgery", label: "Czy w ciągu ostatnich 6 miesięcy przechodziłaś zabieg lub operację oczu/powiek (np. laserowa korekcja wzroku)?", detailsHint: "Jaki zabieg i kiedy?", risk: "high" },
  { key: "sensitive_eyes", label: "Czy masz wrażliwe, łzawiące lub często podrażnione oczy?", detailsHint: "Opisz", risk: "medium" },
  { key: "contact_lenses", label: "Czy nosisz soczewki kontaktowe?", detailsHint: "Jakie?", risk: "medium" },
  { key: "pregnancy", label: "Czy jesteś w ciąży lub karmisz piersią?", risk: "medium" },
  { key: "medications", label: "Czy przyjmujesz na stałe leki (np. hormonalne, przeciwalergiczne, krople do oczu)?", detailsHint: "Jakie?", risk: "medium" },
  { key: "chemotherapy", label: "Czy jesteś w trakcie lub krótko po chemioterapii/radioterapii?", risk: "high" },
  { key: "skin_conditions", label: "Czy masz choroby skóry w okolicy oczu (AZS, łuszczyca, opryszczka) lub skłonność do wypadania rzęs?", detailsHint: "Opisz", risk: "medium" },
  { key: "other", label: "Czy są inne informacje o zdrowiu, które powinnam znać przed zabiegiem (np. klaustrofobia, trudność z leżeniem z zamkniętymi oczami)?", detailsHint: "Opisz", risk: "medium" },
];

/** Zwraca listę odpowiedzi „Tak” – do ostrzeżeń w panelu i opisu wydarzenia w kalendarzu. */
export function healthWarnings(health: Health | null | undefined): { label: string; details?: string; risk: "high" | "medium" }[] {
  if (!health) return [];
  return HEALTH_QUESTIONS.filter((q) => health[q.key]?.answer === true).map((q) => ({
    label: shortLabel(q.key),
    details: health[q.key]?.details?.trim() || undefined,
    risk: q.risk,
  }));
}

const SHORT_LABELS: Record<string, string> = {
  glue_allergy: "Alergia na klej",
  other_allergies: "Inne alergie",
  previous_reaction: "Reakcja po wcześniejszym zabiegu",
  eye_disease: "Choroba oczu/powiek",
  eye_surgery: "Niedawny zabieg oczu",
  sensitive_eyes: "Wrażliwe oczy",
  contact_lenses: "Soczewki kontaktowe",
  pregnancy: "Ciąża / karmienie",
  medications: "Leki",
  chemotherapy: "Chemio-/radioterapia",
  skin_conditions: "Choroby skóry wokół oczu",
  other: "Inne",
};

export function shortLabel(key: string) {
  return SHORT_LABELS[key] ?? key;
}

/** Preferencje rzęs – pola z podpowiedziami (można wpisać własną wartość). */
export type Preferences = {
  method?: string;
  length?: string;
  curl?: string;
  thickness?: string;
  style?: string;
  color?: string;
  notes?: string;
};

export const PREFERENCE_FIELDS: { key: keyof Preferences; label: string; options: string[] }[] = [
  { key: "method", label: "Metoda", options: ["1:1 klasyczna", "Objętość 2–3D", "Objętość 4–6D", "Mega volume", "Wet look", "Lifting i laminacja"] },
  { key: "length", label: "Długość", options: ["6–8 mm", "8–10 mm", "9–11 mm", "10–12 mm", "11–13 mm", "12–14 mm"] },
  { key: "curl", label: "Skręt", options: ["B", "C", "CC", "D", "DD", "L", "M"] },
  { key: "thickness", label: "Grubość", options: ["0,03", "0,05", "0,07", "0,10", "0,12", "0,15"] },
  { key: "style", label: "Styl", options: ["Naturalny", "Kocie oko", "Lisie oko", "Lalkowy (doll eye)", "Wiewiórka (squirrel)", "Kim K / spiky"] },
  { key: "color", label: "Kolor", options: ["Czarny", "Ciemny brąz", "Brązowy", "Kolorowe akcenty"] },
];

export const TREATMENT_TYPES = [
  "Aplikacja 1:1",
  "Aplikacja – objętość 2–3D",
  "Aplikacja – objętość 4–6D",
  "Aplikacja – mega volume",
  "Uzupełnienie (do 2 tyg.)",
  "Uzupełnienie (2–3 tyg.)",
  "Uzupełnienie (3–4 tyg.)",
  "Lifting i laminacja rzęs",
  "Henna rzęs i brwi",
  "Zdjęcie rzęs",
  "Konsultacja / test płatkowy",
];

export const TREATMENT_STATUSES = ["zaplanowana", "wykonana", "odwołana"] as const;
export type TreatmentStatus = (typeof TREATMENT_STATUSES)[number];
