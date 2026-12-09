/* FlyAu — EPGD Operational & 5S Lean Data (including Kiss & Fly 5S Lean Audit & Dynamic Templates) */

(function () {
  const FIVE_S_PILLARS = [
    {
      code: 'S1 — Seiri',
      short: 'S1',
      title: 'Seiri — Sort (Selekcja)',
      subtitle: 'Usuń to, co zbędne ze strefy'
    },
    {
      code: 'S2 — Seiton',
      short: 'S2',
      title: 'Seiton — Set in Order (Systematyka)',
      subtitle: 'Uporządkuj wszystko dla logicznego i szybkiego użycia'
    },
    {
      code: 'S3 — Seiso',
      short: 'S3',
      title: 'Seiso — Shine (Sprzątanie i Inspekcja)',
      subtitle: 'Utrzymuj czystość i wykrywaj usterki u źródła'
    },
    {
      code: 'S4 — Seiketsu',
      short: 'S4',
      title: 'Seiketsu — Standardize (Standaryzacja)',
      subtitle: 'Twórz spójne, powtarzalne procedury i oznaczenia'
    },
    {
      code: 'S5 — Shitsuke',
      short: 'S5',
      title: 'Shitsuke — Sustain (Samodyscyplina)',
      subtitle: 'Buduj kulturę regularnych audytów i ciągłego doskonalenia'
    }
  ];

  const DEFAULT_ICON = `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>`;

  function getDefaultZones() {
    return [
      {
        id: 'kissfly',
        name: 'Strefa Kiss & Fly',
        subtitle: '5S Lean • Terminal Forecourt',
        shortName: 'Kiss & Fly (5S)',
        code: 'KISS-FLY',
        onTimeRate: 95,
        defaultManager: 'Ł. Kamiński — Kierownik Strefy Forecourt & Parkingów',
        description: 'Podjazd pasażerski Kiss & Fly przed Terminalem T2 Portu Lotniczego Gdańsk: pasy drop-off, oznakowanie limitów czasu, zatoki wózków bagażowych i płynność ruchu.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>`
      },
      {
        id: 'gates',
        name: "Gate'y i Terminal",
        subtitle: 'Boarding & AVSEC',
        shortName: 'Gate & Terminal',
        code: 'TERM-T2',
        onTimeRate: 96,
        defaultManager: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        description: 'Strefa pirsów pasażerskich Non-Schengen / Schengen, bramki boardingowe 1–28 oraz punkty kontroli AVSEC w Terminalu T2 EPGD.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`
      },
      {
        id: 'cabin',
        name: 'Kabina Samolotu',
        subtitle: 'Cabin Turnaround',
        shortName: 'Kabina Samolotu',
        code: 'CAB-OPS',
        onTimeRate: 94,
        defaultManager: 'J. Mazur — Kierownik Sekcji Cabin Service',
        description: 'Przygotowanie kabiny pasażerskiej podczas rotacji (Turnaround 25/35 min), kontrola wyposażenia awaryjnego, czystości i Security Search.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>`
      },
      {
        id: 'ramp',
        name: 'Płyta i Sprzęt GSE',
        subtitle: 'Ramp & FOD',
        shortName: 'Płyta & GSE',
        code: 'APRON-1',
        onTimeRate: 91,
        defaultManager: 'R. Dąbrowski — Kierownik Obsługi Płyty (Ramp Manager)',
        description: 'Stanowiska postojowe PPS 1–34, kontrola FOD przed i po podstawieniu statku powietrznego, strefa ERA oraz sprawność sprzętu GSE.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>`
      },
      {
        id: 'hangar',
        name: 'Hangar MRO i Narzędzia',
        subtitle: '5S Lean & Tool Control',
        shortName: 'Hangar MRO',
        code: 'MRO-EPGD',
        onTimeRate: 98,
        defaultManager: 'inż. D. Wójcik — Kierownik Obsługi Technicznej MRO',
        description: 'Obsługa liniowa i bazowa Part-145, tablice cieni (Shadow Boards), kalibracja kluczy dynamometrycznych, standard 5S Lean i gospodarka chemią.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`
      },
      {
        id: 'cargo',
        name: 'Cargo i Logistyka',
        subtitle: 'ULD & DGR Handling',
        shortName: 'Cargo & Logistyka',
        code: 'CARGO-E',
        onTimeRate: 93,
        defaultManager: 'P. Kaczmarek — Kierownik Terminalu Cargo EPGD',
        description: 'Terminal Cargo EPGD, kontrola jednostek ładunkowych ULD, separacja materiałów niebezpiecznych IATA DGR oraz doki załadunkowe.',
        icon: `<svg class="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>`
      }
    ];
  }

  function getDefaultTemplates() {
    return [
      {
        id: 'tpl-5s-lean-kissfly',
        zoneId: 'kissfly',
        quickCard: true,
        is5S: true,
        code: '5S-LEAN-KF',
        name: 'Audyt 5S LEAN — Strefa Kiss & Fly',
        shortDesc: 'Pełny audyt Lean Management 5S (Seiri, Seiton, Seiso, Seiketsu, Shitsuke — 25 pytań po 5 na filar).',
        durationMin: 20,
        defaultLocation: 'Kiss & Fly Zone — Terminal Forecourt EPGD',
        items: [
          // S1 — Seiri (Sort / Selekcja)
          { id: 'kf-s1-1', category: 'S1 — Seiri', text: 'Czy brak jest bezpośrednich zagrożeń bezpieczeństwa (np. wycieki paliwa/oleju, rozbite szkło, ostre krawędzie)?' },
          { id: 'kf-s1-2', category: 'S1 — Seiri', text: 'Czy wszystkie znaki są aktualne i zgodne z obowiązującą organizacją ruchu (brak nieaktualnych lub sprzecznych tablic)?' },
          { id: 'kf-s1-3', category: 'S1 — Seiri', text: 'Czy brak jest zbędnych barierek, pachołków lub sprzętu blokującego przepływ, niewymaganego w codziennej operacji?' },
          { id: 'kf-s1-4', category: 'S1 — Seiri', text: 'Czy brak jest „martwych”, zatartych lub mylących linii poziomych wymagających usunięcia bądź odmalowania?' },
          { id: 'kf-s1-5', category: 'S1 — Seiri', text: 'Czy strefa jest wolna od śmieci, porzuconego bagażu lub części wyposażenia nienależących do standardu obszaru?' },

          // S2 — Seiton (Set in Order / Systematyka)
          { id: 'kf-s2-1', category: 'S2 — Seiton', text: 'Czy oznakowanie jest zwięzłe i minimalistyczne, zapobiegając przeciążeniu poznawczemu kierowców (cognitive overload)?' },
          { id: 'kf-s2-2', category: 'S2 — Seiton', text: 'Czy hierarchia informacji (limit czasu postoju 10 min, opłata za przekroczenie) jest widoczna i zrozumiała w < 2 sekundy?' },
          { id: 'kf-s2-3', category: 'S2 — Seiton', text: 'Czy strumienie ruchu dla taksówek oraz pojazdów prywatnych są fizycznie i czytelnie odseparowane?' },
          { id: 'kf-s2-4', category: 'S2 — Seiton', text: 'Czy wózki bagażowe są odkładane do wyznaczonych i widocznych punktów zwrotu (Cart Return Hubs), gdy nie są używane?' },
          { id: 'kf-s2-5', category: 'S2 — Seiton', text: 'Czy oznakowanie poziome jednoznacznie wskazuje logiczny, jednokierunkowy przepływ ruchu zapobiegający kolizjom?' },

          // S3 — Seiso (Shine / Sprzątanie i Inspekcja)
          { id: 'kf-s3-1', category: 'S3 — Seiso', text: 'Czy wszystkie nawierzchnie (chodniki, krawężniki, krawędzie załadunku) są czyste, suche i wolne od plam oraz rozlewisk?' },
          { id: 'kf-s3-2', category: 'S3 — Seiso', text: 'Czy oznakowanie poziome (farba na jezdni i przejściach) jest czyste i w pełni czytelne?' },
          { id: 'kf-s3-3', category: 'S3 — Seiso', text: 'Czy znaki pionowe, słupki, terminale wjazdowe i oprawy są czyste, wolne od kurzu oraz uszkodzeń?' },
          { id: 'kf-s3-4', category: 'S3 — Seiso', text: 'Czy kosze na odpady są regularnie opróżniane i zabezpieczone przed przepełnieniem?' },
          { id: 'kf-s3-5', category: 'S3 — Seiso', text: 'Czy oświetlenie strefy jest w 100% sprawne (bez migotania) i wystarczająco jasne dla bezpiecznego wysadzania pasażerów?' },

          // S4 — Seiketsu (Standardize / Standaryzacja)
          { id: 'kf-s4-1', category: 'S4 — Seiketsu', text: 'Czy zasady ruchu oraz limity czasu postoju są wyeksponowane w sposób ustandaryzowany i zrozumiały dla wszystkich użytkowników?' },
          { id: 'kf-s4-2', category: 'S4 — Seiketsu', text: 'Czy system identyfikacji wizualnej (kolorystyka, piktogramy, typografia) jest spójny w całej strefie Kiss & Fly?' },
          { id: 'kf-s4-3', category: 'S4 — Seiketsu', text: 'Czy stosowane są listy kontrolne (checklists) oraz regularne obchody patrolowe utrzymania standardu?' },
          { id: 'kf-s4-4', category: 'S4 — Seiketsu', text: 'Czy członkowie personelu (obsługa wózków, patrole SOL) mają jasne zrozumienie swoich ról i odpowiedzialności?' },
          { id: 'kf-s4-5', category: 'S4 — Seiketsu', text: 'Czy oznaczenia i pomoce wizualne (Visual Controls) skutecznie zapobiegają nieuprawnionym odchyleniom?' },

          // S5 — Shitsuke (Sustain / Samodyscyplina)
          { id: 'kf-s5-1', category: 'S5 — Shitsuke', text: 'Czy regularne audyty 5S strefy są przeprowadzane terminowo wg cyfrowego harmonogramu?' },
          { id: 'kf-s5-2', category: 'S5 — Shitsuke', text: 'Czy personel odpowiedzialny za obszar zachowuje proaktywną dyscyplinę w bieżącym utrzymaniu porządku?' },
          { id: 'kf-s5-3', category: 'S5 — Shitsuke', text: 'Czy pracownicy aktywnie uczestniczą w identyfikowaniu problemów i zgłaszaniu usprawnień (np. portal Kaizen / kody QR)?' },
          { id: 'kf-s5-4', category: 'S5 — Shitsuke', text: 'Czy strefa jest monitorowana w sposób ciągły (sieć CCTV oraz dynamiczne patrole Airport Security)?' },
          { id: 'kf-s5-5', category: 'S5 — Shitsuke', text: 'Czy brak jest zalegających, przeterminowanych problemów bezpieczeństwa lub operacyjnych z poprzednich przeglądów?' }
        ]
      },
      {
        id: 'tpl-gate-boarding',
        zoneId: 'gates',
        quickCard: true,
        is5S: false,
        code: 'CHK-TERM-01',
        name: "Audyt Gate'u przed Boardingiem",
        shortDesc: 'Gotowość bramki, FIDS, słupki kolejkowe, kontrola dostępu AVSEC.',
        durationMin: 10,
        defaultLocation: 'Gate 14 (Schengen)',
        items: [
          { id: 'g1', category: 'OPS', text: 'Poprawność danych rejsu i kierunku na monitorach FIDS nad bramką' },
          { id: 'g2', category: 'AVSEC', text: 'Drzwi prowadzące na płytę / rękaw PBB zabezpieczone i pod nadzorem karty KD' },
          { id: 'g3', category: 'S2 — Seiton', text: 'Wyznaczone strefy Priority / General Boarding za pomocą sprawnych słupków taśmowych' },
          { id: 'g4', category: 'OPS', text: 'Sprawność skanerów kart pokładowych (BGR), drukarek bagażowych oraz łączności TETRA' },
          { id: 'g5', category: 'BHP', text: 'Droga ewakuacyjna oraz przejście do rękawa wolne od przeszkód i wózków bagażowych' },
          { id: 'g6', category: 'S3 — Seiso', text: 'Stan miarki bagażu podręcznego (Sizer) i czystość lady gate-owej (brak dokumentów z poprzedniego rejsu)' },
          { id: 'g7', category: 'AVSEC', text: 'Weryfikacja identyfikatorów lotniskowych personelu obsługi naziemnej w strefie gate' }
        ]
      },
      {
        id: 'tpl-ramp-fod',
        zoneId: 'ramp',
        quickCard: true,
        is5S: false,
        code: 'CHK-RAMP-03',
        name: 'Inspekcja FOD Stanowiska',
        shortDesc: 'Czystość strefy ERA, podstawki pod koła, pachołki, sprzęt GSE.',
        durationMin: 15,
        defaultLocation: 'Stand 22 (PPS-1)',
        items: [
          { id: 'r1', category: 'FOD', text: 'Przejście FOD Walk po całej strefie ERA (Equipment Restraint Area) przed kołowaniem samolotu' },
          { id: 'r2', category: 'FOD', text: 'Pojemniki FOD Bin na stanowisku opróżnione, zamknięte i zabezpieczone przed wywianiem przez podmuch silnika' },
          { id: 'r3', category: 'BHP', text: 'Sprzęt GSE zaparkowany wyłącznie poza czerwoną linią ERA z zaciągniętym hamulcem postojowym' },
          { id: 'r4', category: 'S2 — Seiton', text: 'Komplet sprawnych podstawek pod koła (Chocks) oraz pachołków ostrzegawczych (min. 6 szt.) gotowy w uchwytach' },
          { id: 'r5', category: 'BHP', text: 'Brak plam paliwa JET A-1, płynu hydraulicznego lub glikolu na nawierzchni betonu stanowiska' },
          { id: 'r6', category: 'BHP', text: 'Personel handlingowy wyposażony w kamizelki Hi-Vis EN ISO 20471 oraz ochronniki słuchu' },
          { id: 'r7', category: 'OPS', text: 'Sprawność przycisku Emergency Fuel Shut-Off oraz dostępność gaśnicy przewoźnej 50 kg na stanowisku' },
          { id: 'r8', category: 'FOD', text: 'Brak luźnych folii stretch, opasek bagażowych i elementów mocowań w promieniu 30 m od osi stanowiska' }
        ]
      },
      {
        id: 'tpl-hangar-5s',
        zoneId: 'hangar',
        quickCard: true,
        is5S: true,
        code: '5S-LEAN-MRO',
        name: 'Audyt 5S LEAN — Hangar MRO',
        shortDesc: 'Metodyka 5S Lean w obsłudze Part-145: Seiri, Seiton (Shadow Boards), Seiso, Seiketsu, Shitsuke.',
        durationMin: 18,
        defaultLocation: 'Hangar MRO — Zatoka B',
        items: [
          { id: 'h1', category: 'S1 — Seiri', text: 'Czy ze strefy obsługowej statku powietrznego usunięto zbędne narzędzia, opakowania i części z poprzednich zleceń?' },
          { id: 'h2', category: 'S1 — Seiri', text: 'Czy części niezdatne (Unserviceable — czerwone zawieszki) są natychmiast odseparowane od części zdatnych (EASA Form 1)?' },
          { id: 'h3', category: 'S2 — Seiton', text: 'Czy tablice cieni (Shadow Boards) wykazują 100% kompletności narzędzi lub czytelne żetony pobrania mechanika?' },
          { id: 'h4', category: 'S2 — Seiton', text: 'Czy podesty obsługowe, kable GPU oraz przewody pneumatyczne są ułożone w wyznaczonych korytarzach i osłonach?' },
          { id: 'h5', category: 'S3 — Seiso', text: 'Czy posadzka pod kadłubem i wokół podnośników jest czysta, wolna od wycieków hydraulicznych, nitów i drutu Lockwire?' },
          { id: 'h6', category: 'S3 — Seiso', text: 'Czy sprzęt pomiarowy i oświetlenie inspekcyjne są czyste oraz pozbawione uszkodzeń mechanicznych?' },
          { id: 'h7', category: 'S4 — Seiketsu', text: 'Czy wszystkie klucze dynamometryczne posiadają ważne, czytelne naklejki kalibracyjne zgodne z rejestrem?' },
          { id: 'h8', category: 'S4 — Seiketsu', text: 'Czy chemia lotnicza przechowywana jest wyłącznie w szafach ognioodpornych z aktualnymi kartami SDS w języku polskim?' },
          { id: 'h9', category: 'S5 — Shitsuke', text: 'Czy po zakończeniu zmiany realizowany jest udokumentowany Tool Control Check i obchód FOD?' },
          { id: 'h10', category: 'S5 — Shitsuke', text: 'Czy personel MRO aktywnie zgłasza odchylenia i utrzymuje dyscyplinę oznakowania Remove Before Flight?' }
        ]
      },
      {
        id: 'tpl-cabin-turnaround',
        zoneId: 'cabin',
        quickCard: false,
        is5S: false,
        code: 'CHK-CAB-02',
        name: 'Odbiór Kabiny B737/A320',
        shortDesc: 'Czystość kabiny, kamizelki ratunkowe, Cabin Security Search, Galley.',
        durationMin: 12,
        defaultLocation: 'Stand 18',
        items: [
          { id: 'c1', category: 'AVSEC', text: 'Przeprowadzono kontrolę bezpieczeństwa schowków nad głowami (Overhead Bins) i kieszeni foteli' },
          { id: 'c2', category: 'BHP', text: 'Obecność i plombowanie kamizelek ratunkowych pod fotelami pasażerskimi (wyrywkowa próba 10 rzędów)' },
          { id: 'c3', category: 'S2 — Seiton', text: 'Karty bezpieczeństwa (Safety Cards) zgodne z typem statku powietrznego i kompletne w kieszeniach' },
          { id: 'c4', category: 'S3 — Seiso', text: 'Czystość stref Galley (przód/tył), zablokowane zamki wózków cateringowych (Trolley Latches Engaged)' },
          { id: 'c5', category: 'BHP', text: 'Toalety (Lavatories): sprawność spłukiwania, uzupełnione środki higieniczne, czysty kosz z klapą przeciwpożarową' },
          { id: 'c6', category: 'FOD', text: 'Podłoga w przejściu głównym i przy progach drzwi L1/L2 wolna od drobnych elementów FOD i płynów' },
          { id: 'c7', category: 'BHP', text: 'Pasy bezpieczeństwa ułożone krzyżowo na fotelach, brak uszkodzeń klamer i tapicerki' }
        ]
      },
      {
        id: 'tpl-cargo-uld',
        zoneId: 'cargo',
        quickCard: false,
        is5S: false,
        code: 'CHK-CRG-05',
        name: 'Kontrola ULD i Magazynu DGR',
        shortDesc: 'Zdatność kontenerów i palet ULD, separacja materiałów niebezpiecznych IATA DGR.',
        durationMin: 18,
        defaultLocation: 'Terminal Cargo — Sektor DGR',
        items: [
          { id: 'cg1', category: 'OPS', text: 'Kontenery i palety ULD (AKE/PMC) wolne od pęknięć płyty bazowej, sprawność zamków i siatek zabezpieczających' },
          { id: 'cg2', category: 'BHP', text: 'Przesyłki Dangerous Goods (IATA DGR) oznakowane właściwymi etykietami klas zagrożenia i odseparowane zgodnie z tabelą 9.3.A' },
          { id: 'cg3', category: 'FOD', text: 'Strefa doków rozładunkowych i rolek transportowych Ball Mat wolna od odłamków drewna z palet i taśm spinających' },
          { id: 'cg4', category: 'AVSEC', text: 'Plomby bezpieczeństwa i status SPX/SCO zweryfikowane w dokumentacji e-AWB przed wydaniem na płytę' },
          { id: 'cg5', category: 'BHP', text: 'Dostępność zestawu awaryjnego DGR Spill Kit oraz drożność prysznica bezpieczeństwa' },
          { id: 'cg6', category: 'S2 — Seiton', text: 'Wózki Dolly zaparkowane w wyznaczonych polach odkładczych z zablokowanymi obrotnicami' }
        ]
      }
    ];
  }

  function createSimulatedEvidencePhoto(title, locationText, category) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');

      const bg = ctx.createLinearGradient(0, 0, 0, 400);
      bg.addColorStop(0, '#0F172A');
      bg.addColorStop(0.38, '#1E293B');
      bg.addColorStop(0.39, '#64748B');
      bg.addColorStop(1, '#475569');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 640, 400);

      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      for (let x = 40; x < 640; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 155);
        ctx.lineTo(x - 60, 400);
        ctx.stroke();
      }

      // LED Sky / Yellow Kiss & Fly lane marking
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, 292);
      ctx.lineTo(640, 268);
      ctx.stroke();

      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(240, 155, 145, 102);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(240, 155, 145, 26);
      ctx.fillStyle = '#7AE0FF';
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText(category || '5S LEAN', 252, 172);

      ctx.fillStyle = '#DC2626';
      ctx.fillRect(254, 192, 118, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('REVIEW / DO POPRAWY', 260, 207);

      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(312, 205, 82, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(0, 0, 640, 44);
      ctx.fillStyle = '#7AE0FF';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
      ctx.fillText(`EPGD FLYAU 5S CAM • ${locationText || 'FORECOURT'}`, 16, 27);
      ctx.fillStyle = '#E2E8F0';
      ctx.textAlign = 'right';
      ctx.fillText(nowStr, 624, 27);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(0, 344, 640, 56);
      ctx.fillStyle = '#7AE0FF';
      ctx.font = 'bold 11px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText('DOWÓD WIZUALNY 5S LEAN / WSKAZANIE AUDYTORA:', 16, 365);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '12px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(String(title || 'Obserwacja terenowa').slice(0, 74), 16, 385);

      return canvas.toDataURL('image/jpeg', 0.86);
    } catch (e) {
      return '';
    }
  }

  function createDemoSignature(nameText, variant) {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 110;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      if (variant === 1) {
        ctx.moveTo(35, 75);
        ctx.bezierCurveTo(55, 22, 78, 25, 86, 68);
        ctx.bezierCurveTo(95, 42, 118, 38, 128, 66);
        ctx.bezierCurveTo(148, 45, 195, 50, 265, 58);
        ctx.moveTo(52, 82);
        ctx.quadraticCurveTo(155, 70, 290, 74);
      } else {
        ctx.moveTo(42, 68);
        ctx.bezierCurveTo(60, 18, 102, 28, 94, 72);
        ctx.bezierCurveTo(115, 46, 145, 48, 168, 65);
        ctx.quadraticCurveTo(215, 52, 280, 62);
        ctx.moveTo(70, 80);
        ctx.lineTo(255, 76);
      }
      ctx.stroke();

      ctx.font = 'italic 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#64748B';
      ctx.fillText(nameText, 44, 98);
      return canvas.toDataURL('image/png');
    } catch (e) {
      return '';
    }
  }

  function shiftDateISO(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function shiftDateTimeISO(daysOffset, hours, minutes) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(hours, minutes, 0, 0);
    return d.toISOString();
  }

  function buildSeedData() {
    const zones = getDefaultZones();
    const templates = getDefaultTemplates();

    const sigNowak = createDemoSignature('A. Nowak — Lean Auditor', 2);
    const sigWisniewski = createDemoSignature('K. Wiśniewski', 1);
    const sigZielinska = createDemoSignature('P. Zielińska', 2);
    const sigManagerKF = createDemoSignature('Ł. Kamiński — Forecourt Mgr', 1);
    const sigManagerRamp = createDemoSignature('R. Dąbrowski — Ramp Mgr', 2);
    const sigManagerTerm = createDemoSignature('M. Szymańska — Term Mgr', 2);

    const photoKFSignage = createSimulatedEvidencePhoto('Zbyt gęsty tekst regulaminu — brak szybkiej czytelności MAX 10 MIN | 500 PLN', 'KISS & FLY • T2', 'S2 — Seiton');
    const photoKFCarts = createSimulatedEvidencePhoto('Porzucone wózki bagażowe poza jedynym punktem zwrotu Cart Return', 'KISS & FLY • FORECOURT', 'S2 — Seiton');
    const photoFodBin = createSimulatedEvidencePhoto('Przepełniony pojemnik FOD Bin P-22 — otwarta klapa przy linii ERA', 'STAND 22 • PPS-1', 'FOD');

    // Build the 25-item Kiss & Fly 5S Lean seed audit matching the Gamma 21/25 report!
    const kfTemplate = templates[0];
    const kfAuditItems = kfTemplate.items.map((it) => {
      if (it.id === 'kf-s2-2') {
        return {
          ...it,
          status: 'fail',
          priority: 'high',
          note: 'Krytyczna informacja o limicie 10 minut i opłacie 500 PLN jest umieszczona drobnym drukiem na gęstej tablicy regulaminowej. Kierowcy zwalniają i zatrzymują się, aby przeczytać zasady, tworząc zatory.',
          remediation: '1) Wdrożyć uproszczone tablice High-Impact na wysokości wzroku: „MAX 10 MIN | OPŁATA ZA PRZEKROCZENIE 500 PLN” (odczyt < 2 sek.). 2) Zastosować kodowanie kolorystyczne (zielone tło darmowego czasu, czerwone dla kary) i przenieść drobny regulamin na wyjazd.',
          photos: [photoKFSignage]
        };
      }
      if (it.id === 'kf-s2-4') {
        return {
          ...it,
          status: 'fail',
          priority: 'high',
          note: 'Tylko jeden wyznaczony punkt zwrotu wózków na całą strefę Kiss & Fly — pasażerowie pozostawiają wózki losowo na chodnikach i pasach ruchu.',
          remediation: '1) Dodać dodatkowe zatoki zwrotu wózków (Cart Return Hubs) wzdłuż strefy. 2) Namalować kontrastowe obramowania na nawierzchni („Nudge Markings”), dodać piktogramy ponad poziomem tłumu oraz słupki kierujące naturalny ruch przez zatokę wózków.',
          photos: [photoKFCarts]
        };
      }
      if (it.id === 'kf-s5-1') {
        return {
          ...it,
          status: 'fail',
          priority: 'normal',
          note: 'Brak ustandaryzowanego, cyfrowego harmonogramu cyklicznych inspekcji terenowych strefy Kiss & Fly.',
          remediation: 'Uruchomić w aplikacji FlyAu cotygodniowy audyt cykliczny 5S Lean dla strefy Kiss & Fly z mobilną dokumentacją zdjęciową i automatycznym śledzeniem KPI na dashboardzie.',
          photos: []
        };
      }
      if (it.id === 'kf-s5-3') {
        return {
          ...it,
          status: 'fail',
          priority: 'normal',
          note: 'Brak formalnego kanału pozwalającego pracownikom obsługi strefy szybko zgłaszać problemy i pomysły usprawnień (Kaizen).',
          remediation: 'Wdrożyć cyfrowy „Portal Pomysłów Pracowniczych” dostępny przez kody QR w pomieszczeniach socjalnych i strefach operacyjnych (możliwość zgłoszeń anonimowych lub imiennych z systemem premiowania wdrożonych usprawnień).',
          photos: []
        };
      }
      return {
        ...it,
        status: 'ok',
        priority: 'normal',
        note: 'Standard 5S w pełni zachowany — brak odchyleń podczas obchodu w godzinach szczytu i poza szczytem.',
        remediation: '',
        photos: []
      };
    });

    const audits = [
      {
        id: 'FAU-EPGD-2026-0915',
        templateId: 'tpl-5s-lean-kissfly',
        templateName: 'Audyt 5S LEAN — Strefa Kiss & Fly',
        is5S: true,
        zoneId: 'kissfly',
        location: 'Kiss & Fly Zone — Terminal Forecourt',
        flightReg: 'LANDSIDE • T2 FORECOURT',
        auditor: 'A. Nowak (Lean & Safety Manager)',
        receiver: 'Ł. Kamiński — Kierownik Strefy Forecourt & Parkingów',
        executiveNote: 'Wynik 5S Lean: 21/25 (84%). Filary S1 (Seiri), S3 (Seiso) i S4 (Seiketsu) na poziomie 5/5. Cztery punkty w S2 i S5 wymagają wdrożenia uproszczonego oznakowania limitu 10 min / 500 PLN, dodatkowych zatok wózków oraz portalu QR Kaizen.',
        completedAt: shiftDateTimeISO(0, 11, 15),
        score: 84,
        counts: { ok: 21, fail: 4, na: 0 },
        items: kfAuditItems,
        auditorSignature: sigNowak,
        receiverSignature: sigManagerKF
      },
      {
        id: 'FAU-EPGD-2026-0914',
        templateId: 'tpl-ramp-fod',
        templateName: 'Inspekcja FOD Stanowiska',
        is5S: false,
        zoneId: 'ramp',
        location: 'Stand 22 (PPS-1)',
        flightReg: 'FR4102 / SP-RSM',
        auditor: 'K. Wiśniewski (Ramp Safety Inspector)',
        receiver: 'R. Dąbrowski — Kierownik Obsługi Płyty (Ramp Manager)',
        executiveNote: 'Stanowisko dopuszczone warunkowo po doraźnym opróżnieniu pojemnika FOD P-22. Zlecono wymianę sprężyny samozamykacza pokrywy.',
        completedAt: shiftDateTimeISO(-1, 9, 20),
        score: 88,
        counts: { ok: 7, fail: 1, na: 0 },
        items: [
          { id: 'r1', category: 'FOD', text: 'Przejście FOD Walk po całej strefie ERA przed kołowaniem samolotu', status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] },
          {
            id: 'r2',
            category: 'FOD',
            text: 'Pojemniki FOD Bin na stanowisku opróżnione, zamknięte i zabezpieczone przed wywianiem',
            status: 'fail',
            note: 'Pojemnik FOD przy słupie oświetleniowym P-22 przepełniony, pęknięta sprężyna pokrywy — ryzyko wywiania folii przez Jet Blast.',
            remediation: '1) Natychmiast opróżnić pojemnik FOD P-22 przez dyżurną brygadę płyty. 2) Zlecić warsztatowi utrzymania wymianę sprężyny dociskowej pokrywy i montaż zatrzasku wiatrowego.',
            priority: 'critical',
            photos: [photoFodBin]
          },
          { id: 'r3', category: 'BHP', text: 'Sprzęt GSE zaparkowany wyłącznie poza czerwoną linią ERA', status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] },
          { id: 'r4', category: 'S2 — Seiton', text: 'Komplet sprawnych podstawek pod koła (Chocks) oraz pachołków ostrzegawczych', status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] },
          { id: 'r5', category: 'BHP', text: 'Brak plam paliwa JET A-1, płynu hydraulicznego lub glikolu na nawierzchni', status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] },
          { id: 'r6', category: 'BHP', text: 'Personel handlingowy wyposażony w kamizelki Hi-Vis i ochronniki słuchu', status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] },
          { id: 'r7', category: 'OPS', text: 'Sprawność przycisku Emergency Fuel Shut-Off oraz gaśnicy 50 kg', status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] },
          { id: 'r8', category: 'FOD', text: 'Brak luźnych folii stretch i opasek bagażowych w promieniu 30 m', status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] }
        ],
        auditorSignature: sigWisniewski,
        receiverSignature: sigManagerRamp
      },
      {
        id: 'FAU-EPGD-2026-0913',
        templateId: 'tpl-gate-boarding',
        templateName: "Audyt Gate'u przed Boardingiem",
        is5S: false,
        zoneId: 'gates',
        location: 'Gate 14 (T2 Schengen)',
        flightReg: 'LO3835 / SP-LVG',
        auditor: 'P. Zielińska (AVSEC Quality Lead)',
        receiver: 'M. Szymańska — Kierownik Obsługi Pasażerskiej T2',
        executiveNote: 'Pełna zgodność operacyjna i AVSEC. Proces boardingu rejsu LO3835 przeprowadzony wzorowo.',
        completedAt: shiftDateTimeISO(-2, 14, 45),
        score: 100,
        counts: { ok: 7, fail: 0, na: 0 },
        items: templates[1].items.map((it) => ({ ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] })),
        auditorSignature: sigZielinska,
        receiverSignature: sigManagerTerm
      },
      {
        id: 'FAU-EPGD-2026-0910',
        templateId: 'tpl-hangar-5s',
        templateName: 'Audyt 5S LEAN — Hangar MRO',
        is5S: true,
        zoneId: 'hangar',
        location: 'Hangar MRO — Zatoka A',
        flightReg: 'OBSŁUGA BAZOWA / SP-LWA',
        auditor: 'A. Nowak (Lean & Safety Manager)',
        receiver: 'inż. D. Wójcik — Kierownik Obsługi Technicznej MRO',
        executiveNote: 'Wzorcowe utrzymanie reżimu 5S Lean oraz tablic cieni Shadow Board w obsłudze Part-145.',
        completedAt: shiftDateTimeISO(-4, 16, 0),
        score: 100,
        counts: { ok: 10, fail: 0, na: 0 },
        items: templates[3].items.map((it) => ({ ...it, status: 'ok', note: '', remediation: '', priority: 'normal', photos: [] })),
        auditorSignature: sigNowak,
        receiverSignature: sigManagerRamp
      }
    ];

    const scheduled = [
      {
        id: 'SCH-100',
        zoneId: 'kissfly',
        templateId: 'tpl-5s-lean-kissfly',
        templateName: 'Audyt 5S LEAN — Strefa Kiss & Fly',
        date: shiftDateISO(0),
        time: '19:00',
        location: 'Kiss & Fly — Terminal Forecourt',
        auditor: 'A. Nowak (Lean & Safety Manager)',
        recurrence: 'weekly',
        seriesId: 'SER-KF-5S',
        status: 'planned'
      },
      {
        id: 'SCH-101',
        zoneId: 'gates',
        templateId: 'tpl-gate-boarding',
        templateName: "Audyt Gate'u przed Boardingiem",
        date: shiftDateISO(1),
        time: '08:15',
        location: 'Gate 16 (Schengen)',
        auditor: 'P. Zielińska (AVSEC Quality Lead)',
        recurrence: 'daily',
        seriesId: 'SER-GATE-DAILY',
        status: 'planned'
      },
      {
        id: 'SCH-102',
        zoneId: 'ramp',
        templateId: 'tpl-ramp-fod',
        templateName: 'Inspekcja FOD Stanowiska',
        date: shiftDateISO(2),
        time: '06:30',
        location: 'Stand 19 (PPS-1)',
        auditor: 'K. Wiśniewski (Ramp Safety Inspector)',
        recurrence: 'daily',
        seriesId: 'SER-RAMP-DAILY',
        status: 'planned'
      },
      {
        id: 'SCH-104',
        zoneId: 'hangar',
        templateId: 'tpl-hangar-5s',
        templateName: 'Audyt 5S LEAN — Hangar MRO',
        date: shiftDateISO(3),
        time: '09:00',
        location: 'Hangar MRO — Zatoka B',
        auditor: 'T. Lewandowski (5S & MRO Quality)',
        recurrence: 'weekly',
        seriesId: 'SER-MRO-WK',
        status: 'planned'
      }
    ];

    const capa = [
      {
        id: 'CAPA-EPGD-044',
        zoneId: 'kissfly',
        category: 'S2 — Seiton',
        priority: 'high',
        title: 'Wymiana tablic w strefie Kiss & Fly na format High-Impact: „MAX 10 MIN | OPŁATA 500 PLN” (odczyt < 2 sek.)',
        remediation: 'Zastąpić gęsty tekst regulaminu kontrastowymi tablicami kolorystycznymi (zielony limit / czerwona kara) na poziomie wzroku kierowcy.',
        owner: 'Ł. Kamiński — Kierownik Strefy Forecourt',
        dueDate: shiftDateISO(5),
        auditRef: 'FAU-EPGD-2026-0915',
        status: 'open'
      },
      {
        id: 'CAPA-EPGD-043',
        zoneId: 'kissfly',
        category: 'S2 — Seiton',
        priority: 'high',
        title: 'Wyznaczenie dodatkowych zatok zwrotu wózków bagażowych (Cart Return Hubs) z obramowaniem Nudge Markings',
        remediation: 'Namalować kontrastowe obrysy zatok, zainstalować wysokie piktogramy ponad tłumem oraz barierki kierujące.',
        owner: 'Ł. Kamiński — Kierownik Strefy Forecourt',
        dueDate: shiftDateISO(7),
        auditRef: 'FAU-EPGD-2026-0915',
        status: 'open'
      },
      {
        id: 'CAPA-EPGD-042',
        zoneId: 'kissfly',
        category: 'S5 — Shitsuke',
        priority: 'normal',
        title: 'Wdrożenie cyfrowego Portalu Pomysłów Pracowniczych (kody QR Kaizen w pomieszczeniach socjalnych)',
        remediation: 'Rozmieścić kody QR do formularza zgłaszania problemów i usprawnień z systemem premiowania.',
        owner: 'Ł. Kamiński — Kierownik Strefy Forecourt',
        dueDate: shiftDateISO(10),
        auditRef: 'FAU-EPGD-2026-0915',
        status: 'open'
      },
      {
        id: 'CAPA-EPGD-041',
        zoneId: 'ramp',
        category: 'FOD',
        priority: 'critical',
        title: 'Wymiana sprężyny pokrywy pojemnika FOD Bin P-22 oraz montaż zatrzasku wiatrowego (Stand 22)',
        remediation: 'Opróżnić doraźnie pojemnik i wymienić sprężynę dociskową pokrywy przez dział utrzymania.',
        owner: 'R. Dąbrowski — Kierownik Obsługi Płyty',
        dueDate: shiftDateISO(1),
        auditRef: 'FAU-EPGD-2026-0914',
        status: 'open'
      }
    ];

    return { zones, templates, audits, scheduled, capa };
  }

  window.FlyAuData = {
    FIVE_S_PILLARS,
    DEFAULT_ICON,
    getDefaultZones,
    getDefaultTemplates,
    buildSeedData,
    createSimulatedEvidencePhoto
  };
})();
