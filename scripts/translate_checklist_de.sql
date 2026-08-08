-- Translate checklist categories + items to German (idempotent by id)

begin;

update public.checklist_categories as c set
  name = v.name,
  description = v.description,
  updated_at = now()
from (values
  ('7625c39c-2b20-4431-831e-cd6e9e5c2a32'::uuid, 'Grundlagen & Entscheidungen', 'Datum, Budget, Stil, Gästezahl, zweisprachiger Plan'),
  ('d2e05a7f-78a6-4e52-b73e-56b3512d8bee'::uuid, 'Rechtliches & Dokumente', 'Standesamt/Kirche, Visa, Versicherungen'),
  ('0c7a69cb-02ba-42e7-b0c4-0b792124a330'::uuid, 'Location, Trauung & Unterkunft', 'Locations, Hotels, Transport, Regenplan'),
  ('d21a2472-06a8-47a0-a61c-15141d327089'::uuid, 'Gäste, Einladungen & Website', 'Gästeliste, RSVP, Sitzplan, Website'),
  ('981fb8b0-6d31-45a7-b943-c708390880eb'::uuid, 'Kleidung, Beauty & Stil', 'Outfits, Anproben, Haar & Makeup'),
  ('f8f0ca91-4978-47c8-bd52-322e4f9e4e14'::uuid, 'Blumen, Deko & Stationery', 'Floristik, Dekoration, Beschilderung, Programme'),
  ('e22f3701-b808-4f3f-acb0-8fd8c4e03ff9'::uuid, 'Essen, Getränke & Torte', 'Catering, Bar, Torte, Ernährungswünsche'),
  ('7dfe48dd-2c09-414f-9d6d-459d04edcf5d'::uuid, 'Dienstleister & Entertainment', 'Foto, Video, DJ, Moderation, Verträge'),
  ('d3a22173-0963-47c0-86af-f3c40df6f168'::uuid, 'Trauungsablauf', 'Lesungen, Rituale, Rollen, Probe'),
  ('7a06ed63-68e3-4676-9ce2-695145927a1d'::uuid, 'Reise, Gäste & Gastfreundschaft', 'Flüge, Transfers, Gästeservice'),
  ('2d88a547-fb98-4d42-9bda-0476f21a602c'::uuid, 'Hochzeitstag', 'Zeitplan, Notfallkit, Fotogruppen'),
  ('3aae61da-6729-4787-87dd-05185bc71cf9'::uuid, 'Nach der Hochzeit', 'Zahlungen, Danksagungen, Flitterwochen')
) as v(id, name, description)
where c.id = v.id;

update public.checklist_items as i set
  name = v.name,
  description = v.description,
  updated_at = now()
from (values
  -- foundation
  ('0025b77a-d076-4b51-85ce-09e88ea1e7db'::uuid, 'Hochzeitsdatum(e) und Ersatzdatum festlegen', ''),
  ('059f9c39-afc2-4626-9f64-27d24c33c86a'::uuid, 'Ziel-Gästezahl festlegen (A-Liste / B-Liste)', ''),
  ('8cc53a07-6a1b-4262-97ad-2cb3e12e09c0'::uuid, 'Kulturelle Traditionen festlegen (Arras, Lazo, Polterabend usw.)', ''),
  ('d1aee9db-adfc-46b4-8ec2-683988125b3b'::uuid, 'Gemeinsamen Planungsordner + Entscheidungslog anlegen', 'Ein gemeinsamer Ort (Drive/Notion o. Ä.) für Verträge, Angebote und eine kurze Liste der getroffenen Entscheidungen.'),
  ('eda894bc-e9b1-439a-b2d7-26cf56ddf661'::uuid, 'Hochzeitplaner / Day-of-Coordinator entscheiden (ja/nein)', 'Direkte Familie von Mafe: Mutter, Vater, Schwester'),

  -- legal
  ('1efecc31-e41b-4176-ac6b-3613bdd16f24'::uuid, 'Standesamtliche Anforderungen klären (Deutschland und/oder Kolumbien)', 'TODO: Nochmal prüfen, welche Dokumente wir für die Kirche brauchen!'),
  ('8d74e5f5-047e-4a2e-a04a-c3438430520f'::uuid, 'Pässe gültig für Reise- und Hochzeitszeitraum', ''),
  ('f4c24f42-014a-4d40-8b78-b4a643e865f6'::uuid, 'Geburtsurkunden / Apostillen / Übersetzungen falls nötig', ''),
  ('693b9beb-84aa-4be4-b0fa-156c4cb53179'::uuid, 'Standesamt-Termin buchen (Deutschland und/oder Kolumbien)', ''),
  ('04bcf663-84ae-45ae-ae0a-a597484dba24'::uuid, 'Kirchenpapiere: Taufe, Firmung, Ehevorbereitungskurs falls katholisch', 'Prüfen, ob das gebraucht wird!?'),
  ('ceb59a2b-2bd0-4155-bc15-87c2dacb202c'::uuid, 'Namensänderung nach der Hochzeit entscheiden (optional)', 'Erst zur Hochzeit in Deutschland!'),
  ('9dbca027-ca2d-494e-92ba-e006f130ecb7'::uuid, 'Visa- / Einreisebestimmungen für internationale Gäste prüfen', ''),
  ('00870c74-faad-445d-9973-178c9c9b767b'::uuid, 'Reiseversicherung + Hochzeitsausfallversicherung', ''),

  -- venue
  ('5d581746-ee15-4444-876e-9670751b0013'::uuid, 'Kirche + Pastor: Termin für die Trauung festmachen', ''),
  ('23636f68-2712-4719-a871-9c578a60d050'::uuid, 'Party-Location buchen', 'Location gebucht / Anzahlung getätigt. Rest muss noch gezahlt werden.'),
  ('627cde0a-7e6c-4372-876a-82e4be98cf5b'::uuid, 'Regenplan / Indoor-Alternative bestätigen', ''),
  ('806272a9-aeab-417d-8764-64ad28f477bb'::uuid, 'Ortstermin: Strom, Sound, Toiletten, Küche, Parken, Barrierefreiheit', 'TODO: Prüfen, ob wir das brauchen??'),
  ('d0124ddf-2ed3-4906-b799-4d7142288fe8'::uuid, 'Vertrag: Anzahlung, Storno, Überstunden, Korkgeld, Lärmschluss', ''),
  ('b672603c-a534-47a5-8f39-383c0154d5ff'::uuid, 'Hotels / Zimmerkontingente für Gäste + Brautpaar organisieren', ''),
  ('85ef7b87-89f2-4baa-b1e3-aa95ade1d74b'::uuid, 'Shuttle / Transport zwischen Trauung, Feier und Hotels', ''),
  ('24b5875a-70ad-4a2c-bec0-c20ea430cebf'::uuid, 'Welcome Dinner / Probeessen-Location (optional)', ''),
  ('b1def72d-6eac-4082-823c-493756a3f49d'::uuid, 'Afterparty oder Brunch am nächsten Tag (optional)', ''),

  -- guests
  ('7764a086-0fe9-4d2e-b3e5-f22e0b74eba3'::uuid, 'Gästeliste mit Adressen, E-Mails, Sprachen, Ernährungswünschen', ''),
  ('b30ae660-b42b-43cf-add6-dad7792d147d'::uuid, 'Save-the-Dates verschicken (bes. internationale Gäste)', ''),
  ('6b8309a4-978a-4b56-8b95-bc0b734916ad'::uuid, 'Einladungen gestalten & verschicken (digital und/oder gedruckt)', ''),
  ('c2d3bf03-5c2e-4f88-9b70-89fd535cbc19'::uuid, 'RSVP-Frist + Nachfass-Plan festlegen', ''),
  ('c5e27a05-2f97-43e8-928b-336430a375d0'::uuid, 'Hochzeitswebsite: Ablauf, Location, Hotels, FAQ, Geschenke, RSVP', ''),
  ('15c9f13e-50ea-4b1c-9114-7dbef8e25139'::uuid, 'Songwünsche / Gästebuch / Foto-Upload auf der Website (optional)', ''),
  ('1d54247e-71aa-483b-98da-3ed21ec80aa8'::uuid, 'Plus-one-Regel + Kinderregel festlegen', ''),
  ('a1f95af9-3244-47d1-b11f-6bed98f13e11'::uuid, 'Sitzplan / Tischordnung', ''),
  ('f97e7a67-314a-40d8-9679-6f4433810148'::uuid, 'Namenskarten / Escort Cards / Welcome Bags für Anreisende', ''),
  ('4fb6e9d8-1e54-4720-90f3-1d891e43c9b1'::uuid, 'Anreiseinfos + Google Maps / Waze Pins für Gäste', ''),
  ('d3f3afae-4957-4679-9b8d-af5e492f4ab6'::uuid, 'Geschenktüten für Gäste — Tüten bestellen', ''),
  ('e54ea67c-0ace-4c54-be84-c1ae9717728d'::uuid, 'Geschenktüten für Gäste — Inhalte festlegen', ''),

  -- look
  ('b6be0b93-dc7f-4fc6-933d-29ce670d52d8'::uuid, 'Brautkleid kaufen', ''),
  ('da2fee30-34d4-45df-86d2-04eb539cf097'::uuid, 'Anzug kaufen', ''),
  ('e62300fc-bafd-4aca-bf21-a3deaa5ac383'::uuid, 'Schuhe, Unterwäsche, Accessoires, Schmuck, Schleier/Haarschmuck', ''),
  ('2428f3bd-011c-4950-9054-cce0f7de7fff'::uuid, 'Backup-Outfit / Wetterschicht (Hitze, Regen, Klimaanlage)', ''),
  ('202a477d-3f25-427a-abb9-9121a7474c56'::uuid, 'Haar- & Makeup-Probe + Termine am Hochzeitstag', ''),
  ('9f669119-a045-45b7-a999-17c212ce8532'::uuid, 'Maniküre / Grooming-Termine', ''),
  ('8fd37274-7ed5-42d3-a09d-d68ece1f61cc'::uuid, 'Dresscode für Gäste festlegen (und kommunizieren)', ''),
  ('1587f55a-945c-4109-bcc1-06fb962e76ee'::uuid, 'Outfits für Eltern / Trauzeugen / Pajecitos / Padrinos', ''),
  ('290fe365-f995-47db-947c-2b8c3744b660'::uuid, 'Something old/new/borrowed/blue oder kulturelle Entsprechungen (optional)', ''),

  -- decor
  ('03f20c5c-c5c0-472c-8174-8a45cbd57a71'::uuid, 'Moodboard / Farbpalette / Thema', ''),
  ('bb050440-d2c2-4c13-9a79-baf1aef8593d'::uuid, 'Blumen & Dekoration für Trauung + Feier', ''),
  ('0da4878d-ca4b-456a-a836-8183216c376b'::uuid, 'Brautstrauß, Anstecker, Corsagen, Blütenkörbchen', ''),
  ('df7a27f1-46d3-4f59-bdb5-a86a63a4f5e4'::uuid, 'Altar / Gang / Eingang / Foto-Backdrop', ''),
  ('949eb644-2fac-46b2-913e-863557558333'::uuid, 'Tische: Gestecke, Tischwäsche, Kerzen, Unterteller, Servietten', ''),
  ('8517c59c-e390-471b-9bed-d034f8198daf'::uuid, 'Beschilderung: Willkommen, Sitzplan, Bars, Toiletten, Hashtag', ''),
  ('bf743c97-a25f-4e1e-98d7-b0a3cf365b2b'::uuid, 'Programmheft / Trauungsheft (zweisprachig falls nötig)', ''),
  ('d3aa95b1-934f-4fad-bdf9-c616768af4f9'::uuid, 'Gästebuch / Polaroid / Memory-Station', ''),
  ('a004232d-afba-4361-bb69-a2aefa3e53f0'::uuid, 'Lichtkonzept (Lichterketten, Uplights, Regeln für Wunderkerzen)', ''),
  ('e9ece73e-66b6-453e-80f4-48ce39d0c96c'::uuid, 'Auf- und Abbau-Team sowie Zeitplan mit der Location', ''),

  -- food
  ('29a933d4-7f57-4b47-b327-45f52e5c2d93'::uuid, 'Essen- & Getränkepaket bei der Location (oder externer Caterer)', ''),
  ('aa7ec468-d4b7-4abc-8539-7f0ee7c35dbe'::uuid, 'Menüverkostung + Gänge / Stationen finalisieren', ''),
  ('8d451455-2857-4166-861b-037463d2ea32'::uuid, 'Barkonzept: Open Bar / Tickets / Signature Cocktail / alkoholfrei', ''),
  ('54409cca-f4d7-4c07-8904-d45199d1ad1b'::uuid, 'Ernährung: vegetarisch, vegan, glutenfrei, Allergien, Kinder', ''),
  ('b6b3fb74-14ce-46c2-9f6d-5ad4ec045aa4'::uuid, 'Hochzeitstorte + Anschneide-Moment + Dessert-Alternativen', ''),
  ('80ec1841-796e-4bd0-8067-7dc6e8edb522'::uuid, 'Welcome Drinks / Snacks zur Cocktailstunde', ''),
  ('9a9076d2-6934-4daf-8d20-c1544da3e450'::uuid, 'Mitternachtssnack oder Afterparty-Essen', ''),
  ('7c982602-2da3-4f16-9437-785b5669fbce'::uuid, 'Torte / Resttorte für den nächsten Tag planen', ''),
  ('6cd9658d-7163-4d85-9de6-913d0d5c5b6c'::uuid, 'Mahlzeiten für Personal + Dienstleister', ''),
  ('ec5a62e3-087d-4594-950d-d2204721f036'::uuid, 'Service-Zeitplan mit Caterer/Location bestätigen', ''),

  -- vendors
  ('f8580273-b10f-4099-8477-02a5cf1e7fe5'::uuid, 'Fotograf + Shotlist (Getting Ready, Trauung, Familie, Party)', ''),
  ('6e251785-0e62-42bc-a502-dca5c4000003'::uuid, 'Videograf (optional) + Briefing für Highlight-Film', ''),
  ('434223ae-d3db-404e-b4ba-def7b5bf6e13'::uuid, 'Musik zur Trauung (Organist / Playlist / Live-Musiker)', ''),
  ('a6d36e14-791a-4fab-8c19-087f333a9bbb'::uuid, 'DJ / Band zur Feier + Do-not-play / Must-play Listen', ''),
  ('7c7864c3-b7ce-4844-84f9-f00f56a00315'::uuid, 'Moderator / Host für zweisprachige Ansagen', ''),
  ('6da3218a-5267-40d7-8e20-f996dc02ef80'::uuid, 'Sound / Mikrofone / Beamer falls nötig', ''),
  ('5f90a99a-6783-4e27-a5c8-35242bbd7a50'::uuid, 'Hora loca / Entertainment / Fotobox (optional)', ''),
  ('98adf15f-0a78-471c-a732-7e71a53bbdf9'::uuid, 'Trauungsredner / Pastor + Ablauf der Zeremonie', ''),
  ('6f3e0f5c-aa6f-411d-b29f-f56e4d8a61a6'::uuid, 'Verträge, Anzahlungen, Zahlungsplan für alle Dienstleister', ''),
  ('8ff0dc2d-b7a0-45dd-bde2-3b33de8f1c2b'::uuid, 'Essenszeiten der Dienstleister + Kontaktliste für den Tag', ''),

  -- ceremony
  ('ff64bdd6-c085-4361-9f72-22825b1ef992'::uuid, 'Kirchen- / Trauungsdetails mit Pastor/Officiant klären', ''),
  ('349fe123-bab2-42d0-8977-14b27ef8fcc2'::uuid, 'Lesungen, Musik-Cues, Eheversprechen wählen', ''),
  ('19d70ed7-7fb6-44a3-89d6-8beeb2b33002'::uuid, 'Ringe gekauft / Größe geprüft / sicher verwahrt', ''),
  ('bf62fcf3-b770-41c7-9bd1-2000f0e87a30'::uuid, 'Arras / Lazo / Kerzen / weitere Ritualgegenstände falls genutzt', ''),
  ('510953e2-3cdb-4023-a3dd-d2052816d875'::uuid, 'Padrinos / Trauzeugen / Pajecitos / Rollen vergeben', ''),
  ('936c6266-8fdb-4c80-a9b0-128d35e8f4ba'::uuid, 'Einzugs- / Auszugsreihenfolge', ''),
  ('a51bc1cf-8fce-40ce-af99-2265b7a88fd4'::uuid, 'Probetermin + wer teilnehmen muss', ''),
  ('7e95b0ef-7704-41c1-8d69-017be199457b'::uuid, 'Heiratsunterlagen zur Trauung mitbringen', ''),

  -- travel
  ('50fec859-b751-418e-9fe5-9c82de673304'::uuid, 'Flüge für Brautpaar + enge Familie', ''),
  ('263f61c9-5f32-48ef-b6d9-3a4d510c791d'::uuid, 'Flughafentransfers / Willkommens-Empfang', ''),
  ('5aec2e10-e045-43f3-81fd-610804d25251'::uuid, 'Reiseleitfaden auf der Website (Flughafen, Taxi, Sicherheit, Wetter)', ''),
  ('289fbffb-98c2-4656-b39a-01b1265bed76'::uuid, 'Gruppenaktivitäten für frühe Anreisen (Stadttour, Strandtag)', ''),
  ('4e0632f7-d493-49e7-a68c-22ccdb90583d'::uuid, 'Kinderbetreuung / Kindertisch / Kinderprogramm falls nötig', ''),
  ('108c7171-8397-4a8f-8e5d-d278456377bf'::uuid, 'Geschenkpolitik kommunizieren (Registry / Flitterwochen-Fonds / keine Geschenke)', ''),
  ('7239c065-8ca9-40ca-8d29-86453e0422d4'::uuid, 'Dankesgeschenke für Eltern / Trauzeugen / Helfer', ''),
  ('398fa2ce-e1cd-4352-8696-5c3214e866c3'::uuid, 'Währung / Trinkgeld / Bargeldreserve für Dienstleister', ''),

  -- dayof
  ('5c003557-b922-445f-acb4-c8c2fbd43c83'::uuid, 'Minuten-Zeitplan für Brautpaar, Familie, Dienstleister', ''),
  ('66a2b6b9-76d1-4cf8-82ae-3bf6e8d8143d'::uuid, 'Notfallkit (Nähen, Flecken, Medikamente, Ladekabel, Snacks)', ''),
  ('47022a5d-1e63-4a65-b5c9-160273101567'::uuid, 'Wer hält Ringe, Dokumente, Gelübde, Vendor-Zahlungen', ''),
  ('fa827cc5-ba94-4114-a2aa-9baf43a7cbe3'::uuid, 'Getting-Ready-Orte + Call Times für Haar/Makeup', ''),
  ('58ac2e50-7991-4116-8697-2408efa508eb'::uuid, 'Familienfoto-Liste (genaue Gruppierungen)', ''),
  ('4773af9a-4eb8-4158-8899-8841153135fe'::uuid, 'Reden / Toasts vergeben + Zeitlimits', ''),
  ('2d20ab03-430f-40ab-984c-8085e174bc47'::uuid, 'Eröffnungstanz / Elterntänze / Open Dance Plan', ''),
  ('aa0bcd6f-a852-4b33-87f5-0c1bcd90b903'::uuid, 'Torte anschneiden / Brautstrauß werfen / weitere Momente (ja/nein)', ''),
  ('31401a4e-6ace-47ec-8661-4cfaa3c9834a'::uuid, 'Wettercheck + Kommunikation zum Notfallplan', ''),
  ('ac51f71c-a949-4ade-8ac6-21828e8fdda9'::uuid, 'Ansprechperson für Gästefragen (nicht das Brautpaar)', ''),

  -- after
  ('fa6fba33-6862-4532-9ce9-075d927e4d60'::uuid, 'Abschlusszahlungen + Trinkgeld-Umschläge vorbereiten', ''),
  ('d9c710c8-6610-4802-a6d2-623611b6cd37'::uuid, 'Jemand gibt Mietartikel zurück / sammelt Restdeko ein', ''),
  ('c625f809-373c-463c-880b-9f505bc15e25'::uuid, 'Strauß konservieren / Kleid reinigen lassen', ''),
  ('337201e2-0386-4a7c-aa92-106feef334f4'::uuid, 'Danksagungen / Nachrichten planen', ''),
  ('cd681a8b-5a50-4f4f-9aef-8e4ee208ea7c'::uuid, 'Foto-/Video-Lieferzeitplan + Teilen mit Gästen', ''),
  ('299a529b-31c8-4372-a7d2-1f778443fc1c'::uuid, 'Rechtliches Follow-up: Urkunden, Namensänderung, Botschaft falls nötig', ''),
  ('190b6aa6-d346-4efb-b1cf-3ada089bfe4f'::uuid, 'Flitterwochen buchen + Urlaub von der Arbeit', '')
) as v(id, name, description)
where i.id = v.id;

commit;

select
  (select count(*) from public.checklist_categories where name ~ '[A-Za-z]{4,}' and name !~ '[äöüÄÖÜß]') as categories_possibly_english,
  (select count(*) from public.checklist_items where name ~ '(Buy |Book |Decide |Set |Create |Confirm |Organize )') as items_still_englishish;
