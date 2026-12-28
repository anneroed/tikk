# Tikk – plan

Status: fase 1–5 er ferdige. Spillversjonen (dueller, triks, spillhall) er bygget etter tilbakemelding fra brukeren.

En PWA som lærer klokka, fra urskiven til regning med tid. Mørk, moderne smartklokke-stil.
All data ligger i `localStorage` på enheten.

## Skjermstruktur

| Skjerm | Adresse | Innhold |
| --- | --- | --- |
| Hjem | `#/` | Hennes klokke viser tiden nå (trykk: «Hva er klokka?»), læringsløypa med 8 nivåer, snarveier til verksted og samling, lydknapp |
| Nivå – forklaring | `#/niva/2` | Kort, interaktiv forklaring i 2–3 kort, med klokke hun kan dra i. Siste kort: «Start oppgaver» |
| Oppgaverunde | `#/niva/2/oppgaver` | 5 spørsmål, fremdriftsprikker, tilbakemelding etter hvert svar, oppsummering til slutt |
| Pakke | inne i oppgaverunden | Etter runden: en pakke som åpnes og avslører en ny klokkedel |
| Samling | `#/samling` | Alle deler i rutenett, med tomme, låste plasser for det som mangler |
| Klokkeverksted | `#/verksted` | Sett sammen egen klokke av opplåste deler, med forhåndsvisning |
| Øvingsrom | `#/ovingsrom`, `#/ov/2-4-5` | Blandede runder på 10 oppgaver fra fullførte nivåer, vektet mot det hun bommer på |
| Innstillinger | `#/innstillinger` | Lyd av/på, foreldremodus (lås opp nivåer), nullstill |
| Installer | `#/installer` | Veiledning for «Legg til på Hjem-skjerm» |

Alle skjermer unntatt Hjem har tilbakeknapp. Midt i en runde spør appen før den avslutter.

## Faser

1. **Klokka og nivå 1–2** (nå)
   PWA-skall, ruter, lagring, lyd. SVG-klokke der viserne kan dras, timeviseren følger minuttviseren,
   tikkelyd per minutt. Nivå 1 (urskiven) og 2 (hele timer) med forklaring og oppgaver av typene
   *les klokka*, *still klokka* og *trykk på urskiven*. Feil svar viser riktig svar med animasjon.
2. **Nivå 3–5: minutter, halv/kvart, over/på**
   Norsk tidsspråk («fem på halv tre»), oppgavetypene *koble analog og digital* og *hvilken er feil?*.
3. **Belønninger og klokkeverksted**
   Klokkedeler (urskiver, visere, tall, farger), pakkeåpning med unlock-lyd, samling med tomme plasser,
   sjeldne deler for innsats (rekker, flere dager), verksted. Valgt klokke brukes overalt.
4. **Nivå 6–8: sekundviser, digital og 24 timer, tid i hverdagen**
   Hverdagsoppgaver med regning mellom to klokkeslett.

   *24-timersklokka:* en analog klokke viser bare 12 timer, så frem til nivå 7 skrives tider som 1–12
   («2:30»). I nivå 7 får klokka et lite dag/natt-merke (sol, ettermiddag, måne) og en situasjon
   («Du spiser middag»), og svaret skrives digitalt med 24 timer: halv tre om ettermiddagen = 14:30.
   Regelen læres som «legg til 12 etter klokka tolv på dagen».
5. **Finpuss og publisering**
   Repetisjon av fullførte nivåer, ikoner, publisering (GitHub Pages som de andre appene).

## Spillversjonen

Bakgrunn: appen ble opplevd som litt kjedelig. Hun ville ha mer spill, triks underveis, og flere oppgaver
med å stille klokka og digital tid. Analog klokke skal fortsatt læres først.

- **Dueller:** hvert nivå har en tidstyv med 8 energi. Riktig svar er et treff, og fra tredje på rad dobbelt.
  Feilfritt tar det 5 oppgaver, ellers opptil 10. Seier fullfører nivået og gir 1–3 stjerner. Ingenting går tapt ved tap.
- **Triks:** 12 fremgangsmåter som læres nivå for nivå. De er gratis, og de skal aldri røpe svaret (testes).
- **Tast tiden:** ny oppgavetype i nivå 3, 4, 5, 7 og 8. «Still klokka» og «Tast tiden» kommer alltid blant de fem første.
- **Spillhall:** Tidsjag (fra nivå 2), Hvelvet og Klokkepar (fra nivå 3). Digital tid dukker først opp etter nivå 3,
  og 24 timer etter nivå 7.
- **Poeng, rang og nye klokkedeler** for stjerner og rekorder.
