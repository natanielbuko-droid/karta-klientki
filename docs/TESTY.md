# Plan testów przed przekazaniem aplikacji klientce

Testuj na danych fikcyjnych (np. „Anna Testowa”). Przed startem produkcyjnym usuń testowe klientki
(Karta → „Usuń klientkę i wszystkie dane”) i uzupełnij prawdziwe dane salonu (`BUSINESS_*` w Vercel → Redeploy).

## 1. Logowanie i PWA
- [ ] Logowanie poprawnym hasłem działa, błędnym – komunikat „Nieprawidłowy e-mail lub hasło”.
- [ ] Wejście na `/klientki` bez logowania przekierowuje na `/login`.
- [ ] iPad: Safari → Udostępnij → „Do ekranu początkowego”; aplikacja otwiera się na pełnym ekranie.
- [ ] Android: Chrome → ⋮ → „Zainstaluj aplikację”.
- [ ] Bez internetu pojawia się ekran „Brak internetu”.

## 2. Klientki
- [ ] Szybkie dodanie (imię + nazwisko) otwiera nową kartę.
- [ ] Wyszukiwarka znajduje po imieniu, nazwisku, telefonie i e-mailu.
- [ ] Edycja danych, preferencji rzęs i wywiadu zapisuje się po odświeżeniu strony.
- [ ] Odpowiedź „Tak” na alergię na klej pokazuje czerwone ostrzeżenie w karcie i na liście.

## 3. Formularz publiczny (na telefonie innej osoby)
- [ ] „Wyślij formularz klientce” → link → otwarcie na telefonie bez logowania.
- [ ] Nie da się przejść dalej bez wymaganych pól, odpowiedzi Tak/Nie i zgód.
- [ ] Podpis palcem rysuje się płynnie; „Wyczyść podpis” działa.
- [ ] Po wysłaniu w panelu pojawia się nowa klientka (etykieta „formularz”) z wywiadem.
- [ ] Ten sam link otwarty drugi raz pokazuje „Link jest nieaktywny”.
- [ ] Link dla istniejącej klientki (z jej karty) aktualizuje tę kartę zamiast tworzyć nową.

## 4. Zgody i PDF
- [ ] Zakładka Zgody → „Otwórz PDF”: polskie znaki, dane salonu, odpowiedzi z wywiadu, zaznaczone zgody, podpis, data.
- [ ] „Podpis w salonie” na tablecie zapisuje drugi PDF.

## 5. Wizyty i zdjęcia
- [ ] Dodanie wizyty planowanej i wykonanego zabiegu (materiały, notatki, cena).
- [ ] „Oznacz jako wykonaną” / „Odwołaj” / „Usuń” działają.
- [ ] Zdjęcie z aparatu tabletu „przed” i „po” – wyświetla się w galerii; suwak porównania działa palcem.
- [ ] Usunięcie zdjęcia wymaga potwierdzenia.

## 6. Zalecenia i notatki
- [ ] Wybór szablonu, edycja treści, „Otwórz w poczcie” otwiera e-mail z treścią (bez Resend).
- [ ] Zapis w karcie pojawia się w historii.
- [ ] Notatki prywatne: dodanie i usunięcie.

## 7. Google Calendar (po konfiguracji OAuth)
- [ ] Ustawienia → „Połącz z Google Calendar” → powrót z komunikatem „połączony”.
- [ ] Nowa wizyta planowana pojawia się w kalendarzu: „Imię Nazwisko – Przedłużanie rzęs”, telefon i alergie w opisie.
- [ ] Pulpit pokazuje wydarzenia z kalendarza na 14 dni.
- [ ] Odwołanie wizyty usuwa wydarzenie z kalendarza.

## 8. RODO
- [ ] „Eksportuj dane (JSON)” pobiera plik z danymi i linkami do zdjęć/PDF.
- [ ] „Usuń klientkę” (wpisanie USUŃ) usuwa kartę, pliki i przyszłe wydarzenia w kalendarzu.
- [ ] Szablony zgód zweryfikowane przez prawnika.
