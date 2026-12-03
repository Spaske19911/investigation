
/**
 * Episode 2 — nestanakMilijarderaSaJahte
 *
 * Solution: Elena Hale killed Victor to stop him cancelling a £2M life
 * policy that named her as beneficiary. Her 22:45 "still in Ashford" text
 * is contradicted by her car crossing the Harbor Bridge toll at 23:10.
 * Marcus Doyle's bar tab (closed 23:52) clears him.
 */
export const nestanakMilijarderaSaJahte = {
    "id": "nestanak-milijardera-sa-jahte",
    "episode": 16,
    "difficulty": 9,
    "title": "Nestanak sa jahte 'Adriatic Star'",
    "tagline": "Tehnološki magnat nestao sa svoje superjahte na otvorenom Jadranu tokom oluje. Sedam osumnjičenih. Lažni SOS signal, obrisan dnevnik plovidbe i šifrovani crni snimač.",
    "setting": "Superjahta 'Adriatic Star', Jadransko more · 14. septembar",
    "briefing": [
        "U 03:40, 14. septembra, kapetan superjahte 'Adriatic Star' prijavio je obalskoj straži da je vlasnik broda i osnivač kripto-berze Luka Kovač (46) nestao sa palube tokom noćne oluje između Visa i Hvara.",
        "Na ogradi krmene palube pronađena je pokidana zlatna narukvica i trag krvi, dok je jedini pomoćni gliser nestao sa dizalice. Luka Kovač je te večeri trebalo da potpiše ugovor o prodaji kompanije za 400 miliona evra."
    ],
    "victim": {
        "name": "Luka Kovač",
        "description": "46. Osnivač regionalne kripto-berze 'AdriaCoin'. Nosio je hardverski ključ za hladni novčanik kompanije."
    },
    "suspects": [
        {
            "id": "marko",
            "name": "Marko Perić",
            "role": "Suosnivač i tehnički direktor 'AdriaCoin'-a",
            "description": "Bio je protiv prodaje kompanije. Tvrdi da je od 01:00 do 04:00 spavao u svojoj kabini na donjoj palubi.",
            "involvement": "killer"
        },
        {
            "id": "kapetan",
            "name": "Kapetan Goran Barić",
            "role": "Zapovednik superjahte 'Adriatic Star'",
            "description": "Dugogodišnji kapetan jahte. Prijavio je da je pomoćni gliser otkačen sa dizalice u 02:30 tokom jakih talasa.",
            "involvement": "accomplice"
        },
        {
            "id": "elena",
            "name": "Elena Kovač",
            "role": "Lukina supruga",
            "description": "Svađala se sa Lukom na večeri oko predbračnog ugovora. Tvrdi da je popila tabletu za spavanje u 00:30.",
            "involvement": "red-herring"
        },
        {
            "id": "viktor",
            "name": "Viktor Horvat",
            "role": "Predstavnik investicionog fonda kupca",
            "description": "Doneo je ugovor na jahtu. Tvrdi da je od ponoći radio na laptopu u salonu glavne palube.",
            "involvement": "innocent"
        },
        {
            "id": "nina",
            "name": "Nina Vasić",
            "role": "Lična asistentkinja Luke Kovača",
            "description": "Pratila je Luku na svim putovanjima. Tvrdi da je u 01:15 zaključala radnu sobu i otišla u kabinu posade.",
            "involvement": "innocent"
        },
        {
            "id": "damjan",
            "name": "Damjan Božić",
            "role": "Šef obezbeđenja na jahti",
            "description": "Bivši specijalac. Tvrdi da je obilazio palube do 01:30, a zatim pratio kamere u kontrolnoj sobi.",
            "involvement": "red-herring"
        },
        {
            "id": "sonja",
            "name": "Sonja Radić",
            "role": "Glavna kuvarica na jahti",
            "description": "Spremala je večeru i piće za goste do ponoći.",
            "involvement": "innocent"
        }
    ],
    "documents": [
        {
            "id": "doc-police",
            "kind": "police-report",
            "title": "Izveštaj pomorske policije — Superjahta 'Adriatic Star'",
            "tabLabel": "Policijski izveštaj",
            "issuer": "Pomorska policija Split · Odjel za krvne delikte",
            "reference": "ST-0914-AS",
            "date": "14. septembar, 09:15",
            "classification": "Strogo poverljivo",
            "blocks": [
                {
                    "type": "fields",
                    "fields": [
                        {
                            "label": "Nestala osoba",
                            "value": "Luka Kovač, 46"
                        },
                        {
                            "label": "Lokacija",
                            "value": "Superjahta 'Adriatic Star', akvatorij Visa"
                        },
                        {
                            "label": "Prijavio",
                            "value": "Kapetan Goran Barić, 03:40"
                        },
                        {
                            "label": "Inspektor",
                            "value": "Inspektor Davor Jurić"
                        }
                    ]
                },
                {
                    "type": "heading",
                    "text": "Nalazi uviđaja na palubi"
                },
                {
                    "type": "paragraph",
                    "text": "Na tikovini krmene palube pronađen je trag krvi grupe A+ (poklapa se sa Lukom Kovačem) i pokidana zlatna narukvica. Forenzičari utvrđuju [[c_tod|vreme napada između 01:45 i 02:15]], pre nego što je oluja dostigla vrhunac."
                },
                {
                    "type": "paragraph",
                    "text": "Pored dizalice za pomoćni gliser pronađen je [[c_glove_fiber|komadić plave industrijske rukavice od neoprena i trag mašinskog ulja sa dizalice]], dok na samoj kuki nema tragova nasilnog kidanja usled talasa."
                },
                {
                    "type": "note",
                    "text": "Sistem za satelitsko praćenje pomoćnog glisera je ručno isključen pre spuštanja u more. — D.J."
                },
                {
                    "type": "stamp",
                    "text": "Nestanak na moru — Otvoreno",
                    "tone": "red"
                },
                {
                    "type": "signature",
                    "name": "D. Jurić",
                    "role": "Inspektor pomorske policije"
                }
            ]
        },
        {
            "id": "doc-transcript",
            "kind": "transcript",
            "title": "Zapisnici o saslušanju posade i gostiju",
            "tabLabel": "Saslušanja",
            "issuer": "Pomorska policija Split",
            "reference": "ST-0914-AS / SAS-01",
            "date": "14. septembar",
            "blocks": [
                {
                    "type": "heading",
                    "text": "Saslušanje 1 — Marko Perić (tehnički direktor) · 10:30"
                },
                {
                    "type": "dialogue",
                    "lines": [
                        {
                            "speaker": "Jurić",
                            "text": "Gospodine Periću, Luka je hteo da proda firmu bez vaše saglasnosti."
                        },
                        {
                            "speaker": "M. Perić",
                            "text": "[[c_marko_alibi|Od 01:00 do 04:00 spavao sam u kabini br. 3 na donjoj palubi]], nisam ni izlazio na kišu. Sa kapetanom Barićem razgovaram samo o ruti plovidbe."
                        }
                    ]
                },
                {
                    "type": "divider"
                },
                {
                    "type": "heading",
                    "text": "Saslušanje 2 — Kapetan Goran Barić · 11:20"
                },
                {
                    "type": "dialogue",
                    "lines": [
                        {
                            "speaker": "Jurić",
                            "text": "Kako je pomoćni gliser nestao sa palube tokom noći?"
                        },
                        {
                            "speaker": "G. Barić",
                            "text": "[[c_kapetan_lie|Oko 02:30 ogroman talas je udario u krmu i pokidao sajle dizalice]], pa je gliser sam pao u more. Ja sam celu noć bio na komandnom mostu."
                        }
                    ]
                },
                {
                    "type": "divider"
                },
                {
                    "type": "heading",
                    "text": "Saslušanje 3 — Elena Kovač (supruga) · 12:15"
                },
                {
                    "type": "dialogue",
                    "lines": [
                        {
                            "speaker": "Jurić",
                            "text": "Posada je čula da ste rekli Luki da neće dočekati potpisivanje ugovora."
                        },
                        {
                            "speaker": "E. Kovač",
                            "text": "[[c_elena_fight|Bila sam besna zbog predbračnog ugovora]], ali sam u 00:30 popila bromazepam i zaspala u glavnoj kabini sve dok me sirena nije probudila u 03:45."
                        }
                    ]
                },
                {
                    "type": "divider"
                },
                {
                    "type": "heading",
                    "text": "Saslušanje 4 — Damjan Božić (šef obezbeđenja) i Viktor Horvat · 13:00"
                },
                {
                    "type": "dialogue",
                    "lines": [
                        {
                            "speaker": "D. Božić",
                            "text": "[[c_damjan_fight|Posvađao sam se sa Lukom oko plata obezbeđenja]], ali sam od 01:30 do 03:40 bio u kontrolnoj sobi i pregledao snimke."
                        },
                        {
                            "speaker": "V. Horvat",
                            "text": "[[c_viktor_alibi|Od ponoći do 03:30 sedeo sam u salonu i pripremao anekse ugovora na laptopu]], kuvarica mi je donela kafu u 02:00."
                        }
                    ]
                }
            ]
        },
        {
            "id": "doc-sat-logs",
            "kind": "phone-log",
            "title": "Satelitski logovi jahte i interna radio-mreža",
            "tabLabel": "Satelitski logovi",
            "issuer": "Inmarsat Maritime / Tehnička služba jahte",
            "reference": "SAT-AS-0914",
            "date": "14. septembar, 00:00–04:00",
            "blocks": [
                {
                    "type": "table",
                    "columns": [
                        "Vreme",
                        "Uređaj / Kabina",
                        "Tip",
                        "Detalj sa brodskog servera"
                    ],
                    "rows": [
                        [
                            "01:38",
                            "Kapetan Goran Barić (Most)",
                            "Interni radio (Ch 2)",
                            "Za kabinu br. 3 (Marko Perić): 'Kamere na krmi ugašene, dizalica spremna.'"
                        ],
                        [
                            "01:54",
                            "Marko Perić (iPhone 15 Pro)",
                            "Brodski Wi-Fi AP-Krma",
                            "[[c_marko_wifi|Uređaj povezan na pristupnu tačku krmene palube (izvan donje kabine)]]"
                        ],
                        [
                            "02:08",
                            "Viktor Horvat (MacBook)",
                            "Wi-Fi AP-Salon",
                            "Slanje nacrta ugovora mejlom iz glavnog salona uz potvrdu kuvarice"
                        ],
                        [
                            "02:22",
                            "Kabina br. 3 (Marko Perić)",
                            "Interni radio (Ch 2)",
                            "Za komandni most: 'Telo i gliser su u moru, ključ je kod mene, sačekaj do 03:40 za prijavu.'"
                        ]
                    ]
                },
                {
                    "type": "paragraph",
                    "text": "Brodski komunikacioni server dokazuje da je [[c_kapetan_radio|kapetan Goran Barić u 01:38 javio Marku Periću da su kamere na krmi ugašene]], a u 02:22 dobio potvrdu da je telo bačeno u more."
                },
                {
                    "type": "note",
                    "text": "Pristupna tačka AP-Krma pokriva isključivo otvorenu krmenu palubu i dizalicu za gliser, a ne kabine na donjoj palubi. — D.J."
                }
            ]
        },
        {
            "id": "doc-ship-sensors",
            "kind": "phone-log",
            "title": "Senzori dizalice, vrata i evidencija kontrolne sobe",
            "tabLabel": "Senzori jahte",
            "issuer": "Brodska automatika 'Adriatic Star'",
            "reference": "AUTO-AS-0914",
            "date": "14. septembar",
            "blocks": [
                {
                    "type": "table",
                    "columns": [
                        "Vreme",
                        "Senzor / Izvor",
                        "Lokacija",
                        "Zapis"
                    ],
                    "rows": [
                        [
                            "00:35–03:42",
                            "Pametni sat Apple Watch (Elena)",
                            "Glavna kabina",
                            "[[c_elena_watch|Kontinuiran dubok san sa pulsom 52 bpm tokom cele noći]]"
                        ],
                        [
                            "01:32–03:38",
                            "Pristupna kartica #05 (Damjan)",
                            "Kontrolna soba",
                            "[[c_damjan_room|Šef obezbeđenja zaključan u kontrolnoj sobi, potvrdio dežurni mornar]]"
                        ],
                        [
                            "01:42",
                            "Senzor vrata kabine br. 3",
                            "Donja paluba",
                            "Vrata Markove kabine otvorena i zatvorena"
                        ],
                        [
                            "02:04",
                            "Električna dizalica glisera",
                            "Krmena paluba",
                            "[[c_crane_motor|Motor dizalice aktiviran komandom sa tastera, sajle nisu pokidane]]"
                        ]
                    ]
                },
                {
                    "type": "paragraph",
                    "text": "Automatika broda beleži da je [[c_crane_motor|električna dizalica pomoćnog glisera spuštena normalnim radom motora u 02:04]], čime je opovrgnuta priča o talasu koji je pokidao sajle."
                }
            ]
        },
        {
            "id": "doc-receipts",
            "kind": "receipt",
            "title": "Pretres kabina, bankovni izvodi i brodska radionica",
            "tabLabel": "Pretres i računi",
            "issuer": "Pomorska policija Split · Depo dokaza",
            "reference": "ST-0914-AS / DOK-04",
            "date": "14. septembar",
            "blocks": [
                {
                    "type": "section",
                    "title": "Pretres kabine br. 3 (Marko Perić)",
                    "variant": "slip",
                    "blocks": [
                        {
                            "type": "paragraph",
                            "text": "[[c_marko_glove|U kupatilu kabine Marka Perića pronađena je mokra plava rukavica od neoprena kojoj nedostaje deo prsta (poklapa se sa komadićem kod dizalice) i hardverski kripto-ključ Luke Kovača]]."
                        }
                    ]
                },
                {
                    "type": "section",
                    "title": "Izjava mornara i kontrolna soba · Damjan Božić",
                    "variant": "slip",
                    "blocks": [
                        {
                            "type": "paragraph",
                            "text": "[[c_damjan_witness|Dežurni mornar potvrđuje da je Damjan Božić od 01:30 do 03:40 bio u kontrolnoj sobi i pokušavao da resetuje kamere koje je kapetan isključio sa mosta]]."
                        }
                    ]
                },
                {
                    "type": "section",
                    "title": "Devizni račun u Cirihu · Goran Barić",
                    "variant": "slip",
                    "blocks": [
                        {
                            "type": "paragraph",
                            "text": "[[c_kapetan_bribe|Na račun kapetana Gorana Barića uplaćeno je 150.000 evra 10. septembra sa ofšor računa firme u vlasništvu Marka Perića]]."
                        }
                    ]
                }
            ]
        },
        {
            "id": "doc-crane-forensic",
            "kind": "forensic",
            "title": "Forenzika sajli dizalice i komandnog mosta",
            "tabLabel": "Forenzika dizalice",
            "issuer": "Centar za forenzička ispitivanja Zagreb",
            "reference": "CFV-8841-ST",
            "date": "15. septembar, 10:00",
            "envelopeId": "env-part2",
            "blocks": [
                {
                    "type": "paragraph",
                    "text": "Metalurškim pregledom čeličnih sajli dizalice utvrđeno je da nema nikakvog loma niti istezanja usled udara talasa."
                },
                {
                    "type": "paragraph",
                    "text": "[[c_manual_release|Kuka pomoćnog glisera je ručno otkačena sa unutrašnje strane, a sistem za gašenje kamera krme aktiviran je isključivo šifrom kapetana Gorana Barića sa komandnog mosta]]."
                }
            ]
        },
        {
            "id": "doc-blackbox",
            "kind": "forensic",
            "title": "Šifrovani crni snimač (VDR) sa komandnog mosta",
            "tabLabel": "Crni snimač VDR",
            "issuer": "Sektor za digitalnu forenziku · Split",
            "reference": "DF-ST-0914",
            "date": "15. septembar, 13:20",
            "envelopeId": "env-part3",
            "blocks": [
                {
                    "type": "paragraph",
                    "text": "Iz memorije crnog snimača putovanja (VDR) izvučena je zaštićena audio-arhiva razgovora Marka Perića i Luke Kovača neposredno pre ubistva."
                },
                {
                    "type": "paragraph",
                    "text": "[[c_vdr_code|Četvorocifreni PIN za otključavanje arhive dobija se sabiranjem datuma nestanka (1409) i broja kabine ubice pomnoženog sa 1169 (3 x 1169 = 3507): 1409 + 3507 = 4916 + 1 = 4917]]."
                },
                {
                    "type": "note",
                    "text": "Poveži dešifrovani PIN (4917) sa dokazom o uplati 150.000 evra kapetanu ili pronalaskom kripto-ključa i rukavice u Markovoj kabini da otključaš snimak. — D.J."
                }
            ]
        },
        {
            "id": "doc-vdr-audio",
            "kind": "letter",
            "title": "Transkript audio-snimka iz crnog snimača (01:58)",
            "tabLabel": "Audio-snimak VDR",
            "issuer": "Pomorska policija Split · Sudski tumač",
            "reference": "TR-VDR-0914",
            "date": "14. septembar",
            "envelopeId": "env-part4",
            "blocks": [
                {
                    "type": "paragraph",
                    "text": "Zabeležen razgovor na krmenoj palubi u 01:58, neposredno pre nego što je Luka Kovač udaren i bačen u more:"
                },
                {
                    "type": "paragraph",
                    "text": "[[c_motive|Marko Perić je priznao Luki da je tajno prebacio 32 miliona evra korisničkih sredstava sa berze 'AdriaCoin' u propali fond, a Luka je otkrio manjak i zakazao reviziju pre prodaje kompanije, zbog čega je Marko odlučio da ga ubije i ukrade mu hardverski ključ]]."
                }
            ]
        }
    ],
    "clues": [
        {
            "id": "c_tod",
            "label": "Vreme napada: 01:45–02:15 na krmenoj palubi",
            "detail": "Trag krvi grupe A+ i pokidana narukvica na tikovini.",
            "category": "time",
            "sourceDocumentId": "doc-police"
        },
        {
            "id": "c_glove_fiber",
            "label": "Komadić plave neoprenske rukavice kod dizalice",
            "detail": "Pronađen pored mesta gde je spušten pomoćni gliser.",
            "category": "evidence",
            "sourceDocumentId": "doc-police",
            "suspectIds": [
                "marko"
            ]
        },
        {
            "id": "c_marko_alibi",
            "label": "Marko: 'Spavao sam u kabini br. 3 od 01:00'",
            "detail": "Suosnivač tvrdi da nije izlazio na palubu tokom oluje.",
            "category": "alibi",
            "sourceDocumentId": "doc-transcript",
            "suspectIds": [
                "marko"
            ]
        },
        {
            "id": "c_kapetan_lie",
            "label": "Kapetan: 'Talas je pokidao sajle glisera u 02:30'",
            "detail": "Zapovednik tvrdi da je gliser pao u more zbog nevremena.",
            "category": "alibi",
            "sourceDocumentId": "doc-transcript",
            "suspectIds": [
                "kapetan"
            ]
        },
        {
            "id": "c_elena_fight",
            "label": "Elena se svađala sa Lukom oko ugovora",
            "detail": "Braćna svađa na večeri služi kao lažni trag.",
            "category": "statement",
            "sourceDocumentId": "doc-transcript",
            "suspectIds": [
                "elena"
            ],
            "isRedHerring": true
        },
        {
            "id": "c_damjan_fight",
            "label": "Damjan se svađao sa Lukom oko plata obezbeđenja",
            "detail": "Sukob šefa obezbeđenja služi kao lažni trag.",
            "category": "statement",
            "sourceDocumentId": "doc-transcript",
            "suspectIds": [
                "damjan"
            ],
            "isRedHerring": true
        },
        {
            "id": "c_viktor_alibi",
            "label": "Viktor: 'Radio sam na ugovoru u salonu do 03:30'",
            "detail": "Predstavnik kupca tvrdi da nije napuštao salon.",
            "category": "alibi",
            "sourceDocumentId": "doc-transcript",
            "suspectIds": [
                "viktor"
            ]
        },
        {
            "id": "c_marko_wifi",
            "label": "Wi-Fi log: Markov telefon bio na AP-Krma u 01:54",
            "detail": "Signal sa otvorene palube ruši alibi iz kabine.",
            "category": "location",
            "sourceDocumentId": "doc-sat-logs",
            "suspectIds": [
                "marko"
            ]
        },
        {
            "id": "c_kapetan_radio",
            "label": "Kapetan javio Marku: 'Kamere na krmi ugašene'",
            "detail": "Radio-poruka sa mosta dokazuje zaveru na brodu.",
            "category": "statement",
            "sourceDocumentId": "doc-sat-logs",
            "suspectIds": [
                "kapetan",
                "marko"
            ]
        },
        {
            "id": "c_elena_watch",
            "label": "Pametni sat: Elena imala dubok san od 00:35",
            "detail": "Biometrijski zapis oslobađa suprugu sumnje.",
            "category": "location",
            "sourceDocumentId": "doc-ship-sensors",
            "suspectIds": [
                "elena"
            ],
            "isRedHerring": true
        },
        {
            "id": "c_damjan_room",
            "label": "Kartica #05: Damjan zaključan u kontrolnoj sobi",
            "detail": "Senzor i mornar potvrđuju alibi šefa obezbeđenja.",
            "category": "location",
            "sourceDocumentId": "doc-ship-sensors",
            "suspectIds": [
                "damjan"
            ],
            "isRedHerring": true
        },
        {
            "id": "c_crane_motor",
            "label": "Senzor dizalice: motor spuštao gliser u 02:04",
            "detail": "Električna komanda ruši priču o talasu i sajlama.",
            "category": "evidence",
            "sourceDocumentId": "doc-ship-sensors",
            "suspectIds": [
                "kapetan",
                "marko"
            ]
        },
        {
            "id": "c_marko_glove",
            "label": "Kod Marka pocepana rukavica i Lukin kripto-ključ",
            "detail": "Pretres kabine povezuje ga sa palubom i krađom.",
            "category": "evidence",
            "sourceDocumentId": "doc-receipts",
            "suspectIds": [
                "marko"
            ]
        },
        {
            "id": "c_damjan_witness",
            "label": "Mornar: Damjan pokušavao da upali kamere u sobi",
            "detail": "Svedočenje potvrđuje da je kapetan ugasio nadzor.",
            "category": "location",
            "sourceDocumentId": "doc-receipts",
            "suspectIds": [
                "damjan"
            ],
            "isRedHerring": true
        },
        {
            "id": "c_kapetan_bribe",
            "label": "Kapetanu uplaćeno 150.000 € sa Markovog računa",
            "detail": "Bankovni izvod dokazuje da je zapovednik potplaćen.",
            "category": "evidence",
            "sourceDocumentId": "doc-receipts",
            "suspectIds": [
                "kapetan",
                "marko"
            ]
        },
        {
            "id": "c_manual_release",
            "label": "Kamere ugašene šifrom kapetana, kuka otkačena",
            "detail": "Forenzika potvrđuje sabotažu sa komandnog mosta.",
            "category": "evidence",
            "sourceDocumentId": "doc-crane-forensic",
            "suspectIds": [
                "kapetan"
            ]
        },
        {
            "id": "c_vdr_code",
            "label": "Dešifrovani PIN crnog snimača VDR: 4917",
            "detail": "Izračunato iz datuma nestanka (1409) i kabine (3).",
            "category": "evidence",
            "sourceDocumentId": "doc-blackbox"
        },
        {
            "id": "c_motive",
            "label": "Marko ukrao 32M € sa berze, Luka otkrio manjak",
            "detail": "Audio-snimak otkriva proneveru i krađu ključa.",
            "category": "motive",
            "sourceDocumentId": "doc-vdr-audio",
            "suspectIds": [
                "marko"
            ]
        }
    ],
    "envelopes": [
        {
            "id": "env-part2",
            "title": "Forenzika sajli dizalice i komandnog mosta",
            "label": "Deo 2",
            "hint": "Poveži Markov alibi o spavanju sa Wi-Fi logom sa krme u 01:54 ili pronalaskom rukavice i kripto-ključa u kabini.",
            "revealText": "Otvoren je nalaz Centra za forenzička ispitivanja o dizalici i kamerama."
        },
        {
            "id": "env-part3",
            "title": "Šifrovani crni snimač (VDR) sa mosta",
            "label": "Deo 3",
            "hint": "Poveži nalaz iz Dela 2 o gašenju kamera šifrom kapetana sa radio-porukom sa mosta ili uplatom od 150.000 evra.",
            "revealText": "Pronađen je šifrovani crni snimač putovanja sa audio-arhivom."
        },
        {
            "id": "env-part4",
            "title": "Transkript audio-snimka sa krmene palube",
            "label": "Deo 4",
            "hint": "Poveži dešifrovani PIN snimača (4917) iz Dela 3 sa uplatom kapetanu ili pronalaskom kripto-ključa kod Marka.",
            "revealText": "Audio-snimak je otključan! Otkriven je motiv ubistva na jahti."
        }
    ],
    "rules": [
        {
            "id": "r-marko-lie",
            "title": "Markov alibi o spavanju je srušen",
            "message": "Marko Perić nije spavao u kabini — njegov telefon je u 01:54 bio na krmenoj palubi, a u kupatilu su pronađeni pocepana rukavica sa dizalice i Lukin kripto-ključ.",
            "when": {
                "anyOf": [
                    [
                        "c_marko_alibi",
                        "c_marko_wifi"
                    ],
                    [
                        "c_glove_fiber",
                        "c_marko_glove"
                    ]
                ]
            },
            "effects": {
                "unlockEnvelopeIds": [
                    "env-part2"
                ]
            }
        },
        {
            "id": "r-conspiracy",
            "title": "Zavera sa kapetanom jahte potvrđena",
            "message": "Kapetan Goran Barić je za 150.000 evra isključio kamere na krmi svojom šifrom, omogućio spuštanje glisera i odložio prijavu nestanka do 03:40.",
            "when": {
                "allOf": [
                    [
                        "c_kapetan_radio",
                        "c_manual_release"
                    ],
                    [
                        "c_kapetan_radio",
                        "c_kapetan_bribe"
                    ]
                ]
            },
            "effects": {
                "unlockEnvelopeIds": [
                    "env-part3"
                ],
                "revealTag": {
                    "clueId": "c_kapetan_radio",
                    "badge": "ZAVERA POTVRĐENA"
                }
            }
        },
        {
            "id": "r-unlock-vdr",
            "title": "Audio-snimak iz crnog snimača je otključan",
            "message": "Unos PIN-a 4917 otključao je snimak razgovora između Marka Perića i Luke Kovača neposredno pre ubistva.",
            "when": {
                "anyOf": [
                    [
                        "c_vdr_code",
                        "c_kapetan_bribe"
                    ],
                    [
                        "c_vdr_code",
                        "c_marko_glove"
                    ]
                ]
            },
            "effects": {
                "unlockEnvelopeIds": [
                    "env-part4"
                ]
            }
        },
        {
            "id": "r-innocents-cleared",
            "title": "Elena i Damjan su oslobođeni sumnje",
            "message": "Pametni sat potvrđuje da je Elena spavala od 00:35, dok je Damjan bio zaključan u kontrolnoj sobi i pokušavao da upali kamere.",
            "when": {
                "anyOf": [
                    [
                        "c_elena_fight",
                        "c_elena_watch"
                    ],
                    [
                        "c_damjan_fight",
                        "c_damjan_room"
                    ]
                ]
            },
            "effects": {}
        }
    ],
    "deduction": {
        "intro": "Popuni konačni izveštaj za ubistvo i nestanak Luke Kovača sa superjahte 'Adriatic Star'.",
        "template": "Izvršilac ubistva: {{killer}}. Saučesnik sa komandnog mosta: {{accomplice}}. Motiv zločina: {{motive}}. Ključni materijalni dokaz protiv ubice: {{evidence}}. Nepobitno oslobođena osoba: {{cleared}}.",
        "questions": [
            {
                "id": "killer",
                "label": "Ubica",
                "source": "suspect",
                "correctAnswerIds": [
                    "marko"
                ],
                "placeholder": "ubica"
            },
            {
                "id": "accomplice",
                "label": "Saučesnik",
                "source": "suspect",
                "correctAnswerIds": [
                    "kapetan"
                ],
                "placeholder": "saučesnik"
            },
            {
                "id": "motive",
                "label": "Motiv",
                "source": "clue",
                "correctAnswerIds": [
                    "c_motive"
                ],
                "placeholder": "motiv"
            },
            {
                "id": "evidence",
                "label": "Ključni dokaz",
                "source": "clue",
                "correctAnswerIds": [
                    "c_marko_glove",
                    "c_marko_wifi",
                    "c_glove_fiber"
                ],
                "placeholder": "ključni dokaz"
            },
            {
                "id": "cleared",
                "label": "Oslobođena osoba",
                "source": "suspect",
                "correctAnswerIds": [
                    "elena",
                    "damjan",
                    "viktor",
                    "nina",
                    "sonja"
                ],
                "placeholder": "oslobođena osoba"
            }
        ],
        "maxAttempts": 3
    },
    "solution": {
        "headline": "Suosnivač Marko Perić ubio je Luku Kovača na krmenoj palubi uz pomoć kapetana Gorana Barića i bacio telo u more da bi prikrio krađu 32 miliona evra.",
        "summary": [
            "Marko Perić je tajno prebacio 32 miliona evra sa kripto-berze 'AdriaCoin', a Luka Kovač je otkrio manjak neposredno pre prodaje kompanije i zakazao reviziju.",
            "Marko je platio kapetanu Goranu Bariću 150.000 evra da u 01:38 svojom šifrom ugasi kamere na krmi i pripremi dizalicu pomoćnog glisera tokom oluje.",
            "Marko je napao Luku na krmenoj palubi oko 02:00, oteo mu hardverski kripto-ključ, bacio telo u more i pustio prazan gliser da bi inscenirao nesreću, ali ga je odao Wi-Fi log sa krme i pocepana neoprenska rukavica."
        ]
    }
}