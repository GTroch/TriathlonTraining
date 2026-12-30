/* Triathlon-Team – Übungsbibliothek, Vorlagen, Tests
   sp: s = Schwimmen, r = Radfahren, l = Laufen (Profil "k" = Triathlon zeigt alle)
   def: [Sätze, Wdh./Dauer/Strecke, Pause in s] */
'use strict';

const SPORTS = {
  k: { name: 'Triathlon', icon: '🏅' },
  s: { name: 'Schwimmen', icon: '🏊' },
  r: { name: 'Radfahren', icon: '🚴' },
  l: { name: 'Laufen', icon: '🏃' }
};

const CATS = {
  wasser: { name: 'Schwimmtraining', color: '#2563eb' },
  rad:    { name: 'Radtraining',     color: '#0d9488' },
  lauf:   { name: 'Lauftraining',    color: '#db2777' },
  koppel: { name: 'Koppel & Wechsel', color: '#9333ea' },
  warm:  { name: 'Aufwärmen',      color: '#f59e0b' },
  kraft: { name: 'Kraft',          color: '#dc2626' },
  rumpf: { name: 'Rumpf',          color: '#7c3aed' },
  plyo:  { name: 'Sprung & Wurf',  color: '#ea580c' },
  speed: { name: 'Schnelligkeit',  color: '#0284c7' },
  praev: { name: 'Prävention',     color: '#059669' },
  ausd:  { name: 'Ausdauer allgemein', color: '#0891b2' },
  mob:   { name: 'Beweglichkeit',  color: '#65a30d' }
};

const LEVELS = {
  einsteiger: 'Einsteiger (bis 1 Jahr Training)',
  fortgeschritten: 'Fortgeschritten (1–2 Jahre)',
  leistung: 'Leistung (über 2 Jahre, Wettkampferfahrung)'
};

const EXERCISES = [
  // ---------- Aufwärmen ----------
  { id: 'lauf_abc', n: 'Lauf-ABC', cat: 'warm', eq: 'ohne', sp: 'l', def: [1, '5 min', 0],
    d: 'Fußgelenksarbeit, Skippings, Kniehebelauf, Anfersen, Hopserlauf und Seitgalopp je ca. 15–20 m, locker zurückgehen.',
    c: ['Aufrechter Oberkörper', 'Aktiver Armeinsatz', 'Auf dem Vorfuß arbeiten'] },
  { id: 'hampel', n: 'Hampelmann-Variationen', cat: 'warm', eq: 'ohne', sp: 'srl', def: [1, '45 s', 15],
    d: 'Klassischer Hampelmann, dann Varianten: Arme vor-zurück, Beine im Ausfallschritt wechseln (Ski-Jacks), Crossing Jacks.',
    c: ['Leise landen', 'Rhythmus halten'] },
  { id: 'inchworm', n: 'Inchworm (Raupe)', cat: 'warm', eq: 'ohne', sp: 'srl', def: [1, '6', 0],
    d: 'Aus dem Stand mit gestreckten Beinen die Hände zum Boden, mit den Händen in den Liegestütz laufen, Füße wieder zu den Händen tippeln.',
    c: ['Rumpf im Stütz stabil', 'Knie nur so weit beugen wie nötig'] },
  { id: 'wgs', n: "World's Greatest Stretch", cat: 'warm', eq: 'ohne', sp: 'srl', def: [1, '5 / Seite', 0],
    d: 'Großer Ausfallschritt, gleichseitigen Ellbogen Richtung Fußinnenseite senken, dann Arm zur Decke aufdrehen. Seite wechseln.',
    c: ['Hinteres Knie gestreckt', 'Blick folgt der Hand'] },
  { id: 'arm_mob', n: 'Schulter-Mobilisation (Armkreisen)', cat: 'warm', eq: 'ohne', sp: 's', def: [1, '60 s', 0],
    d: 'Armkreisen vorwärts/rückwärts, gegengleich, Kraularme und Rückenarme im Stand, Schultern heben/senken.',
    c: ['Bewegung groß und kontrolliert', 'Nicht ins Hohlkreuz fallen'] },

  // ---------- Kraft ----------
  { id: 'squat_bw', n: 'Kniebeuge (Körpergewicht)', cat: 'kraft', eq: 'ohne', sp: 'srl', def: [3, '15', 60],
    d: 'Hüftbreiter Stand, Hüfte nach hinten-unten, bis die Oberschenkel mindestens parallel zum Boden sind, kraftvoll aufrichten.',
    c: ['Knie zeigen in Richtung Fußspitzen', 'Fersen bleiben am Boden', 'Rücken neutral'],
    e: 'Auf einen Kasten setzen (Box Squat)', h: 'Goblet Squat mit Kurzhantel' },
  { id: 'goblet', n: 'Goblet Squat', cat: 'kraft', eq: 'Kurzhantel/Kettlebell', sp: 'srl', def: [3, '8–10', 90],
    d: 'Gewicht vor der Brust halten, tief in die Kniebeuge gehen, Ellbogen zwischen die Knie, aufrichten.',
    c: ['Brust bleibt oben', 'Knie nicht nach innen', 'Gleichmäßiges Tempo: 2 s runter, 1 s hoch'],
    e: 'Ohne Gewicht', h: 'Langsamere Absenkphase (3–4 s)' },
  { id: 'split_squat', n: 'Bulgarian Split Squat', cat: 'kraft', eq: 'Bank/Kasten', sp: 'rl', def: [3, '8 / Bein', 90],
    d: 'Hinterer Fußrücken auf einer Bank, vorderes Bein beugen bis das hintere Knie knapp über dem Boden ist.',
    c: ['Vorderes Knie über dem Fuß', 'Oberkörper leicht vorgeneigt', 'Gewicht auf vorderer Ferse'],
    e: 'Ausfallschritt am Boden (Split Squat)', h: 'Mit Kurzhanteln' },
  { id: 'lunge_walk', n: 'Ausfallschritte gehend', cat: 'kraft', eq: 'ohne', sp: 'rl', def: [3, '10 / Bein', 60],
    d: 'Große Schritte nach vorne, hinteres Knie Richtung Boden senken, kraftvoll in den nächsten Schritt.',
    c: ['Knie stabil in der Achse', 'Oberkörper aufrecht'], e: 'Ausfallschritt am Ort', h: 'Mit Kurzhanteln oder Rotation zum vorderen Bein' },
  { id: 'rdl_1', n: 'Einbeiniges Kreuzheben', cat: 'kraft', eq: 'Kurzhantel (optional)', sp: 'rl', def: [3, '8 / Bein', 60],
    d: 'Auf einem Bein stehen, Oberkörper mit geradem Rücken nach vorne neigen, freies Bein nach hinten strecken, zurück in den Stand.',
    c: ['Hüfte bleibt waagerecht', 'Standbein leicht gebeugt', 'Rücken lang'], e: 'Mit Fingerkontakt an der Wand', h: 'Kurzhantel in der Gegenhand' },
  { id: 'glute_bridge', n: 'Glute Bridge / Hip Thrust', cat: 'kraft', eq: 'ohne / Bank', sp: 'srl', def: [3, '12', 60],
    d: 'Rückenlage (oder Schultern auf Bank), Füße aufgestellt, Becken anheben bis Knie-Hüfte-Schulter eine Linie bilden, 1 s halten.',
    c: ['Po aktiv anspannen', 'Kein Hohlkreuz', 'Druck über die Fersen'], e: 'Beidbeinig am Boden', h: 'Einbeinig oder mit Gewicht auf der Hüfte' },
  { id: 'step_up', n: 'Step-up auf Kasten', cat: 'kraft', eq: 'Kasten', sp: 'rl', def: [3, '8 / Bein', 60],
    d: 'Einen Fuß komplett auf den Kasten (Kniehöhe), nur mit diesem Bein hochdrücken, kontrolliert absteigen.',
    c: ['Nicht mit dem unteren Bein abdrücken', 'Knie über dem Fuß'], e: 'Niedrigerer Kasten', h: 'Mit Kurzhanteln / explosiv mit Knieheben' },
  { id: 'calf', n: 'Wadenheben einbeinig', cat: 'kraft', eq: 'Stufe', sp: 'sl', def: [3, '15 / Bein', 45],
    d: 'Auf einer Stufe stehen, Ferse langsam absenken und kraftvoll auf die Zehenspitzen drücken.',
    c: ['Volle Bewegungsamplitude', 'Langsam absenken (3 s)'], e: 'Beidbeinig', h: 'Mit Kurzhantel' },
  { id: 'pushup', n: 'Liegestütz', cat: 'kraft', eq: 'ohne', sp: 'srl', def: [3, '8–12', 60],
    d: 'Hände etwas breiter als schulterbreit, Körper in einer Linie, Brust bis knapp über den Boden senken.',
    c: ['Ellbogen ca. 45° zum Körper', 'Bauch und Po angespannt'], e: 'Hände erhöht (Bank) oder auf Knien', h: 'Füße erhöht oder Klatsch-Liegestütz' },
  { id: 'inv_row', n: 'Rudern am Reck/Tisch (Inverted Row)', cat: 'kraft', eq: 'Reck/Stange', sp: 'sr', def: [3, '8–12', 60],
    d: 'Unter einer hüfthohen Stange hängen, Körper gestreckt, Brust zur Stange ziehen.',
    c: ['Schulterblätter zusammenziehen', 'Körper bleibt gerade'], e: 'Steilere Körperposition', h: 'Füße erhöht' },
  { id: 'row_band', n: 'Rudern mit Theraband', cat: 'kraft', eq: 'Theraband', sp: 's', def: [3, '15', 45],
    d: 'Band auf Brusthöhe fixieren, Griffe zum Körper ziehen, Ellbogen nah am Körper.',
    c: ['Schultern tief', 'Schulterblätter zusammen'], e: 'Leichteres Band', h: 'Einarmig mit Rotation' },
  { id: 'pullup', n: 'Klimmzug (ggf. mit Band)', cat: 'kraft', eq: 'Reck, Band', sp: 's', def: [3, '3–8', 120],
    d: 'Aus dem hängenden Stand das Kinn über die Stange ziehen, kontrolliert absenken.',
    c: ['Schultern zuerst aktiv nach unten', 'Kein Schwung'], e: 'Mit Gummiband-Unterstützung oder nur Absenkphase', h: 'Langsame Absenkphase 4 s' },
  { id: 'kraulzug', n: 'Kraulzug-Imitation mit Band', cat: 'kraft', eq: 'Theraband', sp: 's', def: [3, '15 / Arm', 45],
    d: 'Vorgebeugt stehen, Band vorne fixiert. Zugbewegung wie im Kraul: hoher Ellbogen, Druck bis zur Hüfte.',
    c: ['Hoher Ellbogen in der Zugphase', 'Rumpf stabil'], h: 'Schmetterling beidarmig' },
  { id: 'press_db', n: 'Schulterdrücken halbkniend (einarmig)', cat: 'kraft', eq: 'Kurzhantel', sp: 's', def: [3, '10 / Arm', 60],
    d: 'Im Halbkniestand eine Kurzhantel von Schulterhöhe nach oben drücken.',
    c: ['Rumpf fest, kein Hohlkreuz', 'Arm neben dem Ohr strecken'], e: 'Leichteres Gewicht / Theraband' },
  { id: 'nordic', n: 'Nordic Hamstring Curl', cat: 'praev', eq: 'Partner/Sprossenwand', sp: 'l', def: [3, '4–6', 90],
    d: 'Kniend, Füße werden fixiert. Körper gestreckt so langsam wie möglich nach vorne absenken, mit den Händen abfangen, mit Hilfe der Hände zurück.',
    c: ['Hüfte gestreckt lassen', 'So langsam wie möglich absenken'], e: 'Nur kleiner Bewegungsweg', h: 'Absenken bis zum Boden' },
  { id: 'copenhagen', n: 'Copenhagen-Plank (Adduktoren)', cat: 'praev', eq: 'Bank/Partner', sp: 'l', def: [2, '15–20 s / Seite', 45],
    d: 'Seitstütz, das obere Bein liegt auf einer Bank, unteres Bein frei; Körper in einer Linie halten.',
    c: ['Hüfte hoch', 'Gleichmäßig atmen'], e: 'Knie statt Fuß auf der Bank', h: 'Unteres Bein heben und senken' },

  // ---------- Rumpf ----------
  { id: 'plank', n: 'Unterarmstütz (Plank)', cat: 'rumpf', eq: 'ohne', sp: 'srl', def: [3, '30–45 s', 30],
    d: 'Auf Unterarmen und Fußspitzen stützen, Körper bildet eine gerade Linie.',
    c: ['Bauchnabel einziehen', 'Po leicht anspannen', 'Nicht durchhängen'], e: 'Auf den Knien', h: 'Abwechselnd ein Bein/einen Arm abheben' },
  { id: 'side_plank', n: 'Seitstütz', cat: 'rumpf', eq: 'ohne', sp: 'srl', def: [3, '20–30 s / Seite', 30],
    d: 'Auf einem Unterarm seitlich stützen, Hüfte angehoben, Körper in einer Linie.',
    c: ['Ellbogen unter der Schulter', 'Hüfte nicht absinken lassen'], e: 'Knie am Boden', h: 'Mit Hüftheben oder Beinabspreizen' },
  { id: 'dead_bug', n: 'Dead Bug', cat: 'rumpf', eq: 'ohne', sp: 'srl', def: [3, '8 / Seite', 30],
    d: 'Rückenlage, Arme senkrecht, Beine 90° angewinkelt. Gegengleich Arm und Bein langsam strecken.',
    c: ['Lendenwirbelsäule bleibt am Boden', 'Ausatmen beim Strecken'], e: 'Nur Beine bewegen', h: 'Mit Kurzhantel in den Händen' },
  { id: 'bird_dog', n: 'Bird Dog', cat: 'rumpf', eq: 'ohne', sp: 'srl', def: [2, '8 / Seite', 30],
    d: 'Vierfüßlerstand, gegengleich Arm und Bein waagerecht strecken, 2 s halten.',
    c: ['Becken bleibt waagerecht', 'Blick zum Boden'] },
  { id: 'hollow', n: 'Hollow Hold / Streamline-Halten', cat: 'rumpf', eq: 'ohne', sp: 's', def: [3, '20–30 s', 30],
    d: 'Rückenlage, Arme in Streamline über dem Kopf, Schultern und Beine leicht abheben, Lendenwirbelsäule bleibt am Boden.',
    c: ['Hände übereinander, Oberarme an den Ohren', 'Kein Hohlkreuz'], e: 'Knie angewinkelt', h: 'Leichtes Schaukeln (Hollow Rocks)' },
  { id: 'superman', n: 'Superman / Swimmer', cat: 'rumpf', eq: 'ohne', sp: 'sr', def: [3, '20 s', 30],
    d: 'Bauchlage, Arme und Beine leicht abheben und wechselseitig kleine Kraul-Bewegungen ausführen.',
    c: ['Blick zum Boden', 'Nicht überstrecken'] },
  { id: 'flutter', n: 'Beinschlag-Imitation (Flutter Kicks)', cat: 'rumpf', eq: 'ohne', sp: 's', def: [3, '30 s', 30],
    d: 'Rückenlage, Hände unter dem Becken, gestreckte Beine knapp über dem Boden schnell auf und ab bewegen.',
    c: ['Bewegung aus der Hüfte', 'Lendenwirbelsäule am Boden'] },
  { id: 'pallof', n: 'Pallof Press (Anti-Rotation)', cat: 'rumpf', eq: 'Theraband', sp: 'rl', def: [3, '10 / Seite', 30],
    d: 'Seitlich zum fixierten Band stehen, Griff vor der Brust halten und nach vorne drücken, ohne dass der Rumpf mitdreht.',
    c: ['Hüfte und Schultern frontal', 'Langsam drücken, 2 s halten'], h: 'Im Halbkniestand oder Ausfallschritt' },

  // ---------- Sprung & Wurf ----------
  { id: 'cmj', n: 'Strecksprung (Countermovement Jump)', cat: 'plyo', eq: 'ohne', sp: 'l', def: [3, '5', 90],
    d: 'Schnelle Ausholbewegung in die Viertel-Kniebeuge, maximal nach oben springen, weich landen.',
    c: ['Armeinsatz nutzen', 'Landung hüftbreit, Knie über den Füßen', 'Jeder Sprung maximal'] },
  { id: 'box_jump', n: 'Kastensprung (Box Jump)', cat: 'plyo', eq: 'Kasten/Matte', sp: 'l', def: [3, '5', 90],
    d: 'Aus dem Stand beidbeinig auf einen Kasten springen, stabil landen, heruntersteigen (nicht springen).',
    c: ['Leise und tief landen', 'Absteigen statt abspringen'], e: 'Niedriger Kasten / weicher Mattenberg' },
  { id: 'broad', n: 'Standweitsprung', cat: 'plyo', eq: 'ohne', sp: 'l', def: [3, '5', 90],
    d: 'Beidbeiniger Absprung mit Armschwung nach vorne, Landung 2 s stabil halten.',
    c: ['Landung „einfrieren“', 'Knie nicht nach innen'] },
  { id: 'skater', n: 'Seitliche Sprünge (Skater Jumps)', cat: 'plyo', eq: 'ohne', sp: 'l', def: [3, '6 / Seite', 60],
    d: 'Seitlich von einem Bein auf das andere springen, Landung einbeinig 1 s stabilisieren.',
    c: ['Knie über dem Fuß', 'Hüfte tief'], h: 'Ohne Stabilisierungspause, reaktiv' },
  { id: 'pogo', n: 'Fußgelenksprünge (Pogo Jumps)', cat: 'plyo', eq: 'ohne', sp: 'l', def: [3, '15', 60],
    d: 'Schnelle, flache Sprünge fast nur aus den Fußgelenken, Knie fast gestreckt.',
    c: ['Kurze Bodenkontakte', 'Körperspannung'], h: 'Einbeinig' },
  { id: 'mb_overhead', n: 'Medizinball-Überkopfwurf', cat: 'plyo', eq: 'Medizinball 1–3 kg', sp: 's', def: [3, '8', 60],
    d: 'Ball beidarmig über dem Kopf ausholen und explosiv gegen Wand/Boden oder zum Partner werfen.',
    c: ['Bewegung aus Rumpf und Beinen einleiten', 'Kein Hohlkreuz beim Ausholen'] },
  { id: 'mb_chest', n: 'Medizinball-Brustpass explosiv', cat: 'plyo', eq: 'Medizinball 2–3 kg', sp: 's', def: [3, '8', 60],
    d: 'Ball vor der Brust, explosiv gegen die Wand oder zum Partner stoßen.',
    c: ['Ganzkörperspannung', 'Schnell fangen und wieder stoßen'] },
  { id: 'startsprung', n: 'Startsprung-Imitation', cat: 'plyo', eq: 'Matte', sp: 's', def: [4, '4', 90],
    d: 'Aus der Startposition (Hockstellung, Hände an den Zehen) explosiv nach vorne-oben in Streamline springen, auf Matte landen.',
    c: ['Arme schnell in Streamline', 'Volle Streckung'] },

  // ---------- Schnelligkeit ----------
  { id: 'sprint10', n: 'Antritte 10 m', cat: 'speed', eq: 'Hütchen', sp: 'l', def: [6, '1', 75],
    d: 'Sprints über 10 m aus verschiedenen Startpositionen (Stand, Liegestütz, rückwärts, Sitz).',
    c: ['Erste Schritte kraftvoll und flach', 'Volle Erholung zwischen den Läufen'] },
  { id: 'sprint20', n: 'Sprint 20–30 m', cat: 'speed', eq: 'Hütchen', sp: 'l', def: [4, '1', 120],
    d: 'Maximale Sprints, gerne fliegend (10 m Anlauf), mit voller Pause.',
    c: ['Locker bleiben, Gesicht entspannt', 'Hoher Kniehub, aktiver Armzug'] },
  { id: 'ladder', n: 'Koordinationsleiter', cat: 'speed', eq: 'Koordinationsleiter', sp: 'l', def: [4, '30 s', 45],
    d: 'Verschiedene Schrittfolgen: jedes Feld 1 bzw. 2 Kontakte, seitlich, Ickey Shuffle, In-In-Out-Out.',
    c: ['Schnelle Kontakte auf dem Vorfuß', 'Erst sauber, dann schnell'] },
  { id: 'reaktion', n: 'Reaktionsstarts auf Signal', cat: 'speed', eq: 'Partner', sp: 's', def: [6, '1', 60],
    d: 'Start auf akustisches/optisches Signal (Klatschen, Farbe, Ball fallen lassen) über 5–10 m.',
    c: ['Bereitschaftsstellung', 'Volle Konzentration'] },

  // ---------- Prävention ----------
  { id: 'aussenrot', n: 'Außenrotation mit Theraband', cat: 'praev', eq: 'Theraband', sp: 's', def: [3, '15', 30],
    d: 'Ellbogen 90° gebeugt am Körper (Handtuch unter den Arm), Unterarm gegen das Band nach außen drehen.',
    c: ['Ellbogen bleibt am Körper', 'Langsam zurück (3 s)'], h: 'In 90° Abduktion (Wurfposition)' },
  { id: 'band_pa', n: 'Band Pull-Apart', cat: 'praev', eq: 'Theraband', sp: 's', def: [2, '15', 30],
    d: 'Band schulterbreit vor der Brust greifen, Arme gestreckt auseinanderziehen bis das Band die Brust berührt.',
    c: ['Schultern tief', 'Kein Hohlkreuz'] },
  { id: 'ytw', n: 'Y-T-W in Bauchlage', cat: 'praev', eq: 'ohne', sp: 'sr', def: [2, '8 je Form', 30],
    d: 'Bauchlage, Daumen zeigen nach oben. Arme nacheinander in Y-, T- und W-Position anheben, 2 s halten.',
    c: ['Schulterblätter nach hinten-unten', 'Stirn bleibt nahe am Boden'] },
  { id: 'wall_slide', n: 'Wall Slides', cat: 'praev', eq: 'Wand', sp: 's', def: [2, '10', 30],
    d: 'Rücken und Unterarme an der Wand, Arme langsam nach oben schieben und wieder zurück.',
    c: ['Unterer Rücken an der Wand', 'Schultern nicht hochziehen'] },
  { id: 'balance', n: 'Einbeinstand mit Störung', cat: 'praev', eq: 'Ball, Kissen (optional)', sp: 'rl', def: [3, '30 s / Bein', 15],
    d: 'Einbeinstand (optional auf instabiler Unterlage), dabei Ball zuwerfen lassen oder leichte Partner-Stöße abfangen.',
    c: ['Knie leicht gebeugt, über dem Fuß', 'Hüfte stabil'], e: 'Fester Boden ohne Störung', h: 'Augen schließen oder auf Kissen' },
  { id: 'landung', n: 'Landeschulung', cat: 'praev', eq: 'ohne', sp: 'l', def: [3, '6', 60],
    d: 'Aus kleinen Sprüngen (vor, seitlich, mit Drehung) beid- und einbeinig landen und 2 s stabil halten.',
    c: ['Knie über den Zehen – nicht nach innen!', 'Leise landen, Hüfte beugen'] },

  // ---------- Ausdauer ----------
  { id: 'int_1515', n: 'Intervalllauf 15/15', cat: 'lauf', eq: 'Hütchen', sp: 'l', def: [2, '8 min', 180],
    d: '15 s zügig laufen (ca. 90 % der Maximalgeschwindigkeit), 15 s locker traben/gehen.',
    c: ['Gleichmäßiges Tempo in allen Intervallen'] },
  { id: 'dauerlauf', n: 'Dauerlauf locker (GA1)', cat: 'lauf', eq: 'ohne', sp: 'l', def: [1, '30 min', 0],
    d: 'Ruhiger Dauerlauf, bei dem man sich noch unterhalten kann.',
    c: ['Plaudertempo', 'Aufrechter Laufstil'] },
  { id: 'tabata', n: 'Zirkel 20/10 (Tabata)', cat: 'ausd', eq: 'ohne', sp: 'srl', def: [2, '4 min', 120],
    d: '8 Runden: 20 s Belastung (z. B. Hampelmann, Kniebeuge, Mountain Climber, Burpee), 10 s Pause.',
    c: ['Technik vor Tempo', 'Bei Schmerzen abbrechen'] },
  { id: 'seil', n: 'Seilspringen', cat: 'ausd', eq: 'Springseil', sp: 'l', def: [3, '60 s', 30],
    d: 'Grundsprung, Laufschritt, Seitsprünge, Überkreuzen – Varianten wechseln.',
    c: ['Aus den Fußgelenken springen', 'Ellbogen nah am Körper'] },

  // ---------- Beweglichkeit ----------
  { id: 'hip_flex', n: 'Hüftbeuger-Dehnung im Kniestand', cat: 'mob', eq: 'Matte', sp: 'rl', def: [2, '30 s / Seite', 0],
    d: 'Halbkniestand, Becken aufrichten und nach vorne schieben, gleichseitigen Arm nach oben strecken.',
    c: ['Po anspannen', 'Kein Hohlkreuz'] },
  { id: 'open_book', n: 'Open Book (BWS-Rotation)', cat: 'mob', eq: 'Matte', sp: 'sr', def: [2, '8 / Seite', 0],
    d: 'Seitlage, Knie 90° angewinkelt, oberen Arm wie ein Buch öffnen und auf die andere Seite drehen.',
    c: ['Knie bleiben zusammen am Boden', 'Mit dem Blick der Hand folgen'] },
  { id: 'ankle_mob', n: 'Sprunggelenk-Mobilisation an der Wand', cat: 'mob', eq: 'Wand', sp: 'l', def: [2, '10 / Seite', 0],
    d: 'Fuß ca. eine Handbreit vor der Wand, Knie Richtung Wand schieben, ohne dass die Ferse abhebt.',
    c: ['Ferse bleibt am Boden', 'Knie über dem 2. Zeh'] },
  { id: 'hamstring', n: 'Dehnung Oberschenkelrückseite', cat: 'mob', eq: 'Matte', sp: 'rl', def: [2, '30 s / Seite', 0],
    d: 'Rückenlage, ein Bein gestreckt nach oben, mit Band oder Händen sanft heranziehen.',
    c: ['Ziehen, kein Schmerz', 'Ruhig atmen'] },
  { id: 'lat_stretch', n: 'Lat- & Schulterdehnung an der Bank', cat: 'mob', eq: 'Bank', sp: 's', def: [2, '30 s', 0],
    d: 'Kniend vor einer Bank, Ellbogen auf der Bank, Hände zusammen, Brust Richtung Boden sinken lassen.',
    c: ['Rücken lang', 'Entspannt ausatmen'] },
  { id: 'faszien', n: 'Faszienrolle Beine', cat: 'mob', eq: 'Faszienrolle', sp: 'rl', def: [1, '5 min', 0],
    d: 'Oberschenkel vorne/hinten/außen und Waden langsam ausrollen.',
    c: ['Langsam rollen', 'Nicht über Gelenke oder Knochen rollen'] },

  // ---------- Schwimmtraining ----------
  { id: 'sw_ein', n: 'Einschwimmen', cat: 'wasser', eq: 'Becken', sp: 's', def: [1, '400 m', 0],
    d: 'Locker gemischt einschwimmen: Kraul, Rücken, Brust im Wechsel, ruhige Atmung, lange Züge.',
    c: ['Ruhig beginnen, Tempo langsam steigern', 'Auf lange Gleitphase achten'] },
  { id: 'sw_ga1', n: 'Kraul Grundlage (GA1)', cat: 'wasser', eq: 'Becken', sp: 's', def: [4, '200 m', 20],
    d: 'Gleichmäßige Kraul-Serie im ruhigen Ausdauertempo. Atmung im 3er-Rhythmus (beidseitig).',
    c: ['Gleichmäßige Zeiten über alle Wiederholungen', 'Hoher Ellbogen unter Wasser', 'Beidseitig atmen'],
    e: 'Kürzere Strecken (100 m) oder längere Pausen', h: 'Längere Strecken (300–400 m) oder kürzere Pausen' },
  { id: 'sw_tech', n: 'Kraul-Technikübungen', cat: 'wasser', eq: 'Becken, Flossen (optional)', sp: 's', def: [8, '50 m', 20],
    d: 'Je 25 m Technikübung, 25 m Kraul in Gesamtlage. Übungen: Abschlagschwimmen, Faustschwimmen, Seitlage mit 6 Beinschlägen, Reißverschluss (Daumen an der Körperseite hochziehen), Zugzahl reduzieren.',
    c: ['Qualität vor Tempo', 'Lange Streckung vorne', 'Kopf ruhig, Blick zum Boden'] },
  { id: 'sw_int', n: 'Kraul-Intervalle mit Abgang (GA2)', cat: 'wasser', eq: 'Becken, Uhr', sp: 's', def: [8, '100 m', 15],
    d: 'Zügige Serie auf feste Abgangszeit (z. B. alle 1:50 min). Tempo knapp unter Wettkampftempo, gleichmäßig halten.',
    c: ['Ersten Abschnitt nicht zu schnell', 'Wenden zügig', 'Zeiten notieren'] },
  { id: 'sw_pull', n: 'Zugarm mit Pull-Buoy/Paddles', cat: 'wasser', eq: 'Pull-Buoy, Paddles', sp: 's', def: [4, '100 m', 20],
    d: 'Nur Armzug, Beine liegen auf dem Pull-Buoy. Mit Paddles nur bei sauberer Technik und gesunder Schulter.',
    c: ['Rumpfspannung, Hüfte oben', 'Kein Überkreuzen vor dem Kopf'], e: 'Ohne Paddles' },
  { id: 'sw_beine', n: 'Beinschlag mit Brett', cat: 'wasser', eq: 'Schwimmbrett, Flossen (optional)', sp: 's', def: [4, '50 m', 20],
    d: 'Kraulbeinschlag am Brett oder in Seitlage. Im Triathlon reicht ein ruhiger 2er- oder 4er-Beinschlag, die Beine werden für Rad und Lauf geschont.',
    c: ['Bewegung aus der Hüfte', 'Fußgelenke locker'] },
  { id: 'sw_freiw', n: 'Freiwasser-Technik (Orientierung)', cat: 'wasser', eq: 'Becken oder See, Bojen/Hütchen', sp: 's', def: [6, '50 m', 20],
    d: 'Alle 6–8 Züge kurz nach vorne schauen (Sighting: Augen knapp über Wasser, dann seitlich atmen). Dazu Wasserstart, Bojen umschwimmen, im Pulk schwimmen, Wasserschatten nutzen.',
    c: ['Kopf nur kurz heben', 'Rhythmus beibehalten', 'Im Freiwasser nie allein, Neopren und Boje'] },
  { id: 'sw_aus', n: 'Ausschwimmen', cat: 'wasser', eq: 'Becken', sp: 's', def: [1, '200 m', 0],
    d: 'Locker ausschwimmen, gerne Rücken oder Brust.',
    c: ['Ganz locker', 'Ruhig ausatmen'] },

  // ---------- Radtraining ----------
  { id: 'rad_ein', n: 'Einfahren', cat: 'rad', eq: 'Rad oder Rolle', sp: 'r', def: [1, '15 min', 0],
    d: 'Locker einfahren mit leichtem Gang und lockerer Trittfrequenz (90–100 U/min).',
    c: ['Leichter Gang', 'Runder Tritt'] },
  { id: 'rad_ga1', n: 'Grundlagenfahrt (GA1)', cat: 'rad', eq: 'Rad oder Rolle', sp: 'r', def: [1, '60 min', 0],
    d: 'Ruhige Ausdauerfahrt im Plaudertempo, flaches bis welliges Gelände, Trittfrequenz 85–95 U/min.',
    c: ['Unterhalten muss möglich sein', 'Regelmäßig trinken und etwas essen', 'Helm und Verkehrsregeln'],
    e: '30–45 min', h: '90–120 min' },
  { id: 'rad_ga2', n: 'Tempofahrt (GA2)', cat: 'rad', eq: 'Rad oder Rolle', sp: 'r', def: [3, '8 min', 240],
    d: 'Abschnitte im zügigen, aber kontrollierten Tempo (deutlich angestrengt, kurze Sätze sprechen geht noch). Dazwischen locker rollen.',
    c: ['Gleichmäßig fahren', 'Aerodynamische, ruhige Sitzposition'] },
  { id: 'rad_int', n: 'Rad-Intervalle (EB)', cat: 'rad', eq: 'Rolle oder sichere Strecke', sp: 'r', def: [5, '3 min', 180],
    d: 'Harte Intervalle im Entwicklungsbereich (RPE 8), Pause locker fahren. Am besten auf der Rolle oder einer verkehrsarmen Strecke.',
    c: ['Alle Intervalle gleich stark', 'Nur ausgeruht und gut eingefahren'] },
  { id: 'rad_kadenz', n: 'Kadenztraining (hohe Trittfrequenz)', cat: 'rad', eq: 'Rad oder Rolle', sp: 'r', def: [4, '3 min', 120],
    d: 'Leichter Gang, Trittfrequenz 105–115 U/min, ohne auf dem Sattel zu hüpfen.',
    c: ['Oberkörper ruhig', 'Rund treten, auch ziehen'] },
  { id: 'rad_ka', n: 'Kraftausdauer am Berg (K3)', cat: 'rad', eq: 'Rad, Anstieg oder Rolle', sp: 'r', def: [4, '5 min', 300],
    d: 'Großer Gang, niedrige Trittfrequenz (50–60 U/min) am Anstieg im Sitzen, mittlere Anstrengung. Abfahrt bzw. Pause locker.',
    c: ['Im Sitzen bleiben', 'Oberkörper ruhig, Knie in der Spur', 'Bei Knieschmerzen abbrechen'] },
  { id: 'rad_sprint', n: 'Antritte / Sprints', cat: 'rad', eq: 'Rad, sichere Strecke', sp: 'r', def: [6, '15 s', 165],
    d: 'Aus mittlerem Tempo maximal antreten, im Wiegetritt oder Sitzen. Volle Erholung dazwischen.',
    c: ['Nur auf freier, übersichtlicher Strecke', 'Lenker fest greifen'] },
  { id: 'rad_einbein', n: 'Einbeinig treten (Rolle)', cat: 'rad', eq: 'Rolle', sp: 'r', def: [4, '1 min / Bein', 60],
    d: 'Ein Fuß ausgeklickt auf einem Hocker, mit dem anderen Bein rund treten. Schult den gleichmäßigen Tritt.',
    c: ['Keine toten Punkte', 'Leichter Gang'] },
  { id: 'rad_technik', n: 'Fahrtechnik & Sicherheit', cat: 'rad', eq: 'Rad, Parkplatz/Hütchen', sp: 'r', def: [1, '20 min', 0],
    d: 'Slalom, enge Kurven, Bremsen auf Signal, Trinken während der Fahrt, Schulterblick, einhändig fahren, Auf- und Absteigen mit Schwung.',
    c: ['Helm auf', 'Blick voraus', 'Langsam beginnen'] },
  { id: 'rad_aus', n: 'Ausfahren', cat: 'rad', eq: 'Rad oder Rolle', sp: 'r', def: [1, '10 min', 0],
    d: 'Locker ausfahren, leichter Gang.',
    c: ['Ganz locker'] },

  // ---------- Lauftraining ----------
  { id: 'lauf_ein', n: 'Einlaufen', cat: 'lauf', eq: 'ohne', sp: 'l', def: [1, '10 min', 0],
    d: 'Locker einlaufen, danach gern Lauf-ABC und 2–3 Steigerungen.',
    c: ['Sehr ruhig beginnen'] },
  { id: 'lauf_long', n: 'Langer Lauf (GA1)', cat: 'lauf', eq: 'ohne', sp: 'l', def: [1, '60 min', 0],
    d: 'Längster Lauf der Woche im ruhigen Plaudertempo, gern auf weichem Untergrund.',
    c: ['Lieber zu langsam als zu schnell', 'Gehpausen sind erlaubt'], e: '40 min', h: '75–90 min' },
  { id: 'lauf_tdl', n: 'Tempodauerlauf (GA2)', cat: 'lauf', eq: 'ohne', sp: 'l', def: [1, '15 min', 0],
    d: 'Zügiger, gleichmäßiger Lauf an der Schwelle („angenehm hart“). Vorher einlaufen, danach auslaufen.',
    c: ['Gleichmäßiges Tempo', 'Atmung kontrolliert'] },
  { id: 'lauf_fahrt', n: 'Fahrtspiel', cat: 'lauf', eq: 'ohne', sp: 'l', def: [1, '25 min', 0],
    d: 'Lauf mit spielerischen Tempowechseln nach Gefühl: bis zur nächsten Laterne zügig, dann locker, kurze Hügel hoch, mal 1 min schnell.',
    c: ['Nach Gefühl steuern', 'Locker bleiben'] },
  { id: 'lauf_int', n: 'Lauf-Intervalle (EB)', cat: 'lauf', eq: 'Bahn/Strecke, Uhr', sp: 'l', def: [6, '400 m', 90],
    d: 'Schnelle Abschnitte etwas schneller als 5-km-Tempo, Trabpause dazwischen. Alle Läufe gleich schnell.',
    c: ['Erster Lauf nicht zu schnell', 'Aufrecht, aktiver Armzug'] },
  { id: 'lauf_berg', n: 'Berganläufe', cat: 'lauf', eq: 'Anstieg', sp: 'l', def: [6, '30 s', 90],
    d: 'Kräftige Läufe einen mittelsteilen Hang hinauf, zurück gehen oder traben.',
    c: ['Hohes Knie, kräftiger Abdruck', 'Oberkörper leicht vorgeneigt'] },
  { id: 'lauf_steiger', n: 'Steigerungsläufe', cat: 'lauf', eq: 'ohne', sp: 'l', def: [4, '80 m', 60],
    d: 'Von locker bis ca. 90 % des Höchsttempos steigern, dann austrudeln lassen.',
    c: ['Locker bleiben, Gesicht entspannt', 'Hohe Schrittfrequenz'] },
  { id: 'lauf_aus', n: 'Auslaufen', cat: 'lauf', eq: 'ohne', sp: 'l', def: [1, '10 min', 0],
    d: 'Ganz locker auslaufen.',
    c: ['Sehr ruhig'] },

  // ---------- Koppel & Wechsel ----------
  { id: 'koppel', n: 'Koppellauf nach dem Rad', cat: 'koppel', eq: 'Rad, Laufschuhe', sp: 'rl', def: [1, '15 min', 0],
    d: 'Direkt nach der Radeinheit (Wechsel unter 2 min) loslaufen. Die ersten Minuten fühlen sich schwer an, mit kurzen, schnellen Schritten beginnen.',
    c: ['Kurze Schritte, hohe Frequenz', 'Nicht zu schnell starten'] },
  { id: 'koppel_serie', n: 'Koppelserie Rad + Lauf', cat: 'koppel', eq: 'Rad/Rolle, Laufschuhe', sp: 'rl', def: [3, '15 min', 120],
    d: 'Je Durchgang 15 min: 10 min Rad zügig, sofort 5 min Lauf zügig, kurze Pause, dann wieder aufs Rad.',
    c: ['Wechselplatz vorbereiten', 'Wechsel zügig, aber ohne Hektik'] },
  { id: 'wechsel', n: 'Wechseltraining (T1/T2)', cat: 'koppel', eq: 'Rad, Helm, Wechselplatz', sp: 'srl', def: [4, '1', 90],
    d: 'Wechsel üben: T1 = aus dem Wasser, Neo/Badekappe/Brille ab, Helm schließen, Rad schieben, hinter der Linie aufsteigen. T2 = vor der Linie absteigen, Rad einhängen, Helm ab, Laufschuhe an (Schnellschnürung), Startnummer nach vorne.',
    c: ['Helm erst schließen, dann Rad anfassen', 'Auf- und Absteigen nur an der Linie', 'Ablauf immer gleich'] }
];

/* Planvorlagen. i: [Übung, Sätze, Wdh./Dauer/Strecke, Pause(s), Intensität, Hinweis] */
const TEMPLATES = [
  { tid: 'tri_woche', name: 'Triathlon – Grundlagenwoche', sport: 'k', weeks: 8, dl: 4,
    notes: 'Wochenplan für den Einstieg: 2× Schwimmen, 2× Rad, 2× Laufen, davon einmal als Koppeltraining. Fast alles im ruhigen GA1-Tempo (Plaudertempo). Mindestens 1 Ruhetag pro Woche.',
    days: [
      { n: 'Schwimmen – Technik & Grundlage', i: [
        ['sw_ein', 1, '400 m', 0, 'locker', ''], ['sw_tech', 8, '50 m', 20, '', '25 m Übung / 25 m Gesamtlage'],
        ['sw_ga1', 4, '200 m', 20, 'GA1', 'beidseitig atmen'], ['sw_beine', 4, '50 m', 20, 'locker', ''],
        ['sw_aus', 1, '200 m', 0, 'locker', '']] },
      { n: 'Rad – Grundlagenfahrt', i: [
        ['rad_ein', 1, '15 min', 0, 'locker', ''], ['rad_ga1', 1, '60 min', 0, 'GA1', 'Trittfrequenz 85–95'],
        ['rad_kadenz', 3, '2 min', 120, '105–115 U/min', ''], ['rad_aus', 1, '10 min', 0, 'locker', '']] },
      { n: 'Laufen – Dauerlauf & Lauf-ABC', i: [
        ['lauf_ein', 1, '10 min', 0, 'locker', ''], ['lauf_abc', 1, '5 min', 0, '', ''],
        ['dauerlauf', 1, '25 min', 0, 'GA1', 'Plaudertempo'], ['lauf_steiger', 4, '80 m', 60, '', '']] },
      { n: 'Schwimmen – Ausdauer', i: [
        ['sw_ein', 1, '300 m', 0, 'locker', ''], ['sw_ga1', 3, '300 m', 30, 'GA1', ''],
        ['sw_pull', 4, '100 m', 20, 'GA1', 'mit Pull-Buoy'], ['sw_freiw', 4, '50 m', 20, '', 'Sighting alle 6 Züge'],
        ['sw_aus', 1, '200 m', 0, 'locker', '']] },
      { n: 'Koppeltraining Rad + Lauf', i: [
        ['rad_ein', 1, '15 min', 0, 'locker', ''], ['rad_ga1', 1, '45 min', 0, 'GA1', ''],
        ['wechsel', 1, '1', 0, '', 'Wechsel T2 wie im Wettkampf'], ['koppel', 1, '15 min', 0, 'GA1', 'kurze, schnelle Schritte']] },
      { n: 'Laufen – Langer Lauf', i: [
        ['lauf_long', 1, '45 min', 0, 'GA1', 'ruhig, gern im Gelände'], ['hip_flex', 1, '30 s / Seite', 0, '', 'Cool-down'],
        ['calf', 2, '15 / Bein', 45, '', '']] }
    ] },
  { tid: 'tri_athletik', name: 'Triathlon – Athletik & Stabilisation', sport: 'k', weeks: 8, dl: 4,
    notes: 'Ergänzendes Krafttraining 1–2× pro Woche, nicht direkt vor harten Einheiten. Schwerpunkte: Laufkraft und Fußgelenke, Rumpf für Wasserlage und Aero-Position, Schulterschutz.',
    days: [
      { n: 'Tag A – Beine & Laufkraft', i: [
        ['hampel', 1, '45 s', 15, '', ''], ['wgs', 1, '5 / Seite', 0, '', ''],
        ['goblet', 3, '8–10', 90, 'RPE 7', ''], ['split_squat', 3, '8 / Bein', 90, 'RPE 7', ''],
        ['rdl_1', 3, '8 / Bein', 60, '', ''], ['calf', 3, '15 / Bein', 45, '', 'langsam absenken'],
        ['pogo', 3, '15', 60, '', ''], ['side_plank', 3, '30 s / Seite', 30, '', ''],
        ['ankle_mob', 1, '10 / Seite', 0, '', 'Cool-down']] },
      { n: 'Tag B – Rumpf & Oberkörper', i: [
        ['arm_mob', 1, '60 s', 0, '', ''], ['band_pa', 2, '15', 30, '', ''],
        ['inv_row', 3, '8–12', 60, 'RPE 7', ''], ['kraulzug', 3, '15 / Arm', 45, '', ''],
        ['pushup', 3, '8–12', 60, '', ''], ['dead_bug', 3, '8 / Seite', 30, '', ''],
        ['pallof', 3, '10 / Seite', 30, '', ''], ['superman', 3, '20 s', 30, '', 'gut für die Aero-Position'],
        ['open_book', 1, '8 / Seite', 0, '', 'Cool-down']] }
    ] },
  { tid: 'tri_wechsel', name: 'Triathlon – Koppel & Wechsel', sport: 'k', weeks: 0, dl: 0,
    notes: 'Einzeleinheit zur Wettkampfvorbereitung. Wechselplatz wie im Wettkampf aufbauen: Rad am Ständer, Helm offen auf dem Lenker, Schuhe bereit.',
    days: [{ n: 'Koppel & Wechsel', i: [
      ['rad_ein', 1, '15 min', 0, 'locker', ''], ['rad_technik', 1, '10 min', 0, '', 'Auf- und Absteigen mit Schwung'],
      ['wechsel', 4, '1', 90, 'zügig', '2× T1, 2× T2, Zeit stoppen'], ['koppel_serie', 3, '15 min', 120, 'GA2', '10 min Rad + 5 min Lauf'],
      ['lauf_aus', 1, '10 min', 0, 'locker', '']] }] },

  { tid: 's_land', name: 'Schwimmen – Landtraining Athletik', sport: 's', weeks: 8, dl: 4,
    notes: 'Landtraining ergänzend zum Wassertraining, 2× pro Woche. Schwerpunkte: Rumpfspannung (Wasserlage), Zugkraft, Schulterschutz.',
    days: [
      { n: 'Tag A – Zug & Rumpf', i: [
        ['arm_mob', 1, '60 s', 0, '', ''], ['band_pa', 2, '15', 30, '', ''],
        ['inv_row', 3, '8–12', 60, 'RPE 7', ''], ['kraulzug', 3, '15 / Arm', 45, '', ''],
        ['pushup', 3, '8–12', 60, '', ''], ['hollow', 3, '20–30 s', 30, '', 'Streamline-Position!'],
        ['superman', 3, '20 s', 30, '', ''], ['flutter', 3, '30 s', 30, '', ''],
        ['lat_stretch', 2, '30 s', 0, '', 'Cool-down']] },
      { n: 'Tag B – Abstoß & Schulterschutz', i: [
        ['hampel', 1, '45 s', 15, '', ''], ['wgs', 1, '5 / Seite', 0, '', ''],
        ['startsprung', 4, '4', 90, 'maximal', ''], ['goblet', 3, '8–10', 90, 'RPE 7', ''],
        ['step_up', 3, '8 / Bein', 60, '', ''], ['calf', 2, '15 / Bein', 45, '', ''],
        ['aussenrot', 3, '15', 30, 'leicht', ''], ['ytw', 2, '8 je Form', 30, '', ''],
        ['side_plank', 3, '20–30 s / Seite', 30, '', ''], ['open_book', 2, '8 / Seite', 0, '', 'Cool-down']] }
    ] },
  { tid: 's_schulter', name: 'Schwimmen – Schulter-Prehab (Kurzprogramm)', sport: 's', weeks: 0, dl: 0,
    notes: 'Ca. 12 Minuten vor jedem Wassertraining. Leichtes Theraband, saubere Ausführung, keine Schmerzen.',
    days: [{ n: 'Vor dem Wasser', i: [
      ['arm_mob', 1, '60 s', 0, '', ''], ['band_pa', 2, '15', 20, 'leicht', ''],
      ['aussenrot', 2, '15', 20, 'leicht', ''], ['wall_slide', 2, '10', 20, '', ''],
      ['ytw', 1, '8 je Form', 20, '', ''], ['open_book', 1, '8 / Seite', 0, '', '']] }] },
  { tid: 's_kraul', name: 'Schwimmen – Kraul für Triathleten', sport: 's', weeks: 6, dl: 3,
    notes: 'Zwei Wassereinheiten pro Woche mit Schwerpunkt Technik, Ausdauer und Freiwasser. Die Meter pro Einheit stehen über jeder Einheit.',
    days: [
      { n: 'Einheit A – Technik', i: [
        ['sw_ein', 1, '300 m', 0, 'locker', ''], ['sw_tech', 8, '50 m', 20, '', 'Abschlag, Faust, Seitlage, Reißverschluss'],
        ['sw_ga1', 6, '100 m', 20, 'GA1', 'Zugzahl pro Bahn zählen'], ['sw_beine', 4, '50 m', 20, '', ''], ['sw_aus', 1, '200 m', 0, 'locker', '']] },
      { n: 'Einheit B – Ausdauer & Freiwasser', i: [
        ['sw_ein', 1, '400 m', 0, 'locker', ''], ['sw_int', 8, '100 m', 15, 'GA2', 'auf Abgangszeit'],
        ['sw_pull', 3, '200 m', 30, 'GA1', ''], ['sw_freiw', 6, '50 m', 20, '', 'Sighting + Bojenwende'], ['sw_aus', 1, '200 m', 0, 'locker', '']] }
    ] },

  { tid: 'r_grund', name: 'Radfahren – Grundlagen & Kadenz', sport: 'r', weeks: 6, dl: 3,
    notes: '2–3 Radeinheiten pro Woche. Helm immer, Verkehrsregeln beachten, Intervalle lieber auf der Rolle. Viel trinken.',
    days: [
      { n: 'Grundlagenfahrt', i: [
        ['rad_ein', 1, '15 min', 0, 'locker', ''], ['rad_ga1', 1, '60 min', 0, 'GA1', 'flach bis wellig'], ['rad_aus', 1, '10 min', 0, 'locker', '']] },
      { n: 'Kadenz & Technik', i: [
        ['rad_ein', 1, '15 min', 0, 'locker', ''], ['rad_kadenz', 4, '3 min', 120, '105–115 U/min', ''],
        ['rad_einbein', 3, '1 min / Bein', 60, 'leicht', 'auf der Rolle'], ['rad_technik', 1, '20 min', 0, '', ''], ['rad_aus', 1, '10 min', 0, 'locker', '']] },
      { n: 'Kraftausdauer', i: [
        ['rad_ein', 1, '20 min', 0, 'locker', ''], ['rad_ka', 4, '5 min', 300, 'K3, 50–60 U/min', 'im Sitzen'],
        ['rad_ga1', 1, '20 min', 0, 'GA1', ''], ['rad_aus', 1, '10 min', 0, 'locker', '']] }
    ] },

  { tid: 'l_5k', name: 'Laufen – 5-km-Aufbau', sport: 'l', weeks: 8, dl: 4,
    notes: '3 Läufe pro Woche. Den Umfang pro Woche höchstens um etwa 10 % steigern. Bei Schmerzen an Schienbein, Achillessehne oder Knie pausieren.',
    days: [
      { n: 'Dauerlauf & Lauf-ABC', i: [
        ['lauf_ein', 1, '10 min', 0, 'locker', ''], ['lauf_abc', 1, '5 min', 0, '', ''],
        ['dauerlauf', 1, '25 min', 0, 'GA1', ''], ['lauf_steiger', 4, '80 m', 60, '', '']] },
      { n: 'Intervalle', i: [
        ['lauf_ein', 1, '15 min', 0, 'locker', ''], ['lauf_abc', 1, '5 min', 0, '', ''],
        ['lauf_int', 6, '400 m', 90, 'EB, etwas schneller als 5-km-Tempo', 'Trabpause'], ['lauf_aus', 1, '10 min', 0, 'locker', '']] },
      { n: 'Langer Lauf', i: [
        ['lauf_long', 1, '45 min', 0, 'GA1', 'Plaudertempo'], ['hamstring', 1, '30 s / Seite', 0, '', 'Cool-down'], ['hip_flex', 1, '30 s / Seite', 0, '', '']] }
    ] },
  { tid: 'l_praev', name: 'Laufen – Läufer-Prävention (Kurzprogramm)', sport: 'l', weeks: 0, dl: 0,
    notes: 'Ca. 15 Minuten, 2–3× pro Woche nach dem Lauf. Kräftigt Füße, Waden und Hüfte gegen typische Überlastungen.',
    days: [{ n: 'Prävention', i: [
      ['calf', 3, '15 / Bein', 30, '', 'langsam absenken'], ['ankle_mob', 1, '10 / Seite', 0, '', ''],
      ['balance', 2, '30 s / Bein', 15, '', ''], ['glute_bridge', 2, '12', 30, '', 'einbeinig'],
      ['side_plank', 2, '30 s / Seite', 30, '', ''], ['landung', 2, '6', 30, '', ''],
      ['faszien', 1, '5 min', 0, '', '']] }] },

  { tid: 'basis', name: 'Basis-Athletik (Körpergewicht)', sport: '', weeks: 6, dl: 4,
    notes: 'Für alle Disziplinen als Einstieg. 2× pro Woche, mind. 1 Tag Pause dazwischen. Technik vor Tempo!',
    days: [
      { n: 'Einheit A – Ganzkörper', i: [
        ['hampel', 1, '45 s', 15, '', ''], ['inchworm', 1, '6', 0, '', ''],
        ['squat_bw', 3, '15', 60, 'RPE 6–7', ''], ['pushup', 3, '8–12', 60, 'RPE 7', ''],
        ['glute_bridge', 3, '12', 60, '', ''], ['inv_row', 3, '8–12', 60, '', ''],
        ['plank', 3, '30 s', 30, '', ''], ['side_plank', 2, '20 s / Seite', 30, '', ''],
        ['hamstring', 1, '30 s / Seite', 0, '', 'Cool-down']] },
      { n: 'Einheit B – Sprung & Stabilität', i: [
        ['lauf_abc', 1, '5 min', 0, '', ''], ['wgs', 1, '5 / Seite', 0, '', ''],
        ['landung', 3, '6', 60, '', 'Qualität vor Höhe'], ['broad', 3, '4', 90, 'maximal', ''],
        ['lunge_walk', 3, '10 / Bein', 60, '', ''], ['balance', 3, '30 s / Bein', 15, '', ''],
        ['dead_bug', 3, '8 / Seite', 30, '', ''], ['bird_dog', 2, '8 / Seite', 30, '', ''],
        ['hip_flex', 1, '30 s / Seite', 0, '', 'Cool-down']] }
    ] }
];

/* Leistungs-Check. better: 'hi' = höher ist besser, 'lo' = niedriger ist besser; time: Eingabe als Min:Sek (gespeichert in Sekunden) */
const TESTS = [
  { id: 'swim400', n: '400 m Kraul', u: 'min', time: true, better: 'lo', step: 1,
    p: 'Nach dem Einschwimmen 400 m Kraul so schnell wie möglich, Startsprung oder Abstoß vom Rand. Zeit als Min:Sek eintragen (z. B. 7:45).' },
  { id: 'swim100', n: '100 m Kraul', u: 'min', time: true, better: 'lo', step: 1,
    p: 'Mit Abstoß vom Rand, maximal. Zeit als Min:Sek (z. B. 1:32).' },
  { id: 'rad10', n: '10 km Rad (Zeitfahren)', u: 'min', time: true, better: 'lo', step: 1,
    p: 'Flache, verkehrsarme Strecke oder Rolle. Immer dieselbe Strecke und ähnliche Bedingungen (Wind!). Zeit als Min:Sek.' },
  { id: 'rad20w', n: 'Rad 20-min-Test (Ø Watt)', u: 'W', better: 'hi', step: 1,
    p: 'Nur mit Wattmessung (Rolle oder Powermeter): gut einfahren, dann 20 min so gleichmäßig hart wie möglich. Durchschnittsleistung eintragen.' },
  { id: 'run3k', n: '3000 m Lauf', u: 'min', time: true, better: 'lo', step: 1,
    p: '7,5 Runden auf der 400-m-Bahn, gleichmäßig einteilen. Zeit als Min:Sek (z. B. 12:30).' },
  { id: 'cooper', n: 'Cooper-Test (12 min)', u: 'm', better: 'hi', step: 10,
    p: '12 Minuten so weit wie möglich laufen, Strecke in Metern.' },
  { id: 'ruhepuls', n: 'Ruhepuls (morgens)', u: 'S/min', better: 'lo', step: 1,
    p: 'Direkt nach dem Aufwachen im Liegen 60 s messen. Ein deutlich erhöhter Wert kann auf Müdigkeit oder Infekt hindeuten.' },
  { id: 'weit', n: 'Standweitsprung', u: 'cm', better: 'hi', step: 1,
    p: 'Beidbeiniger Absprung hinter der Linie, Messung bis zur hintersten Landestelle. 3 Versuche.' },
  { id: 'push', n: 'Liegestütz in 40 s', u: 'Wdh.', better: 'hi', step: 1,
    p: 'Nur saubere Wiederholungen zählen (Brust bis Faustbreite über Boden, Körper gerade).' },
  { id: 'plank', n: 'Unterarmstütz', u: 's', better: 'hi', step: 1,
    p: 'Halten in sauberer Position bis zum Technikverlust (max. 3 min).' },
  { id: 'sitreach', n: 'Sit-and-Reach', u: 'cm', better: 'hi', step: 0.5,
    p: 'Langsitz, Beine gestreckt; Weite über die Fußsohlen hinaus = positive Werte.' },
  { id: 'groesse', n: 'Körpergröße', u: 'cm', better: 'none', step: 0.5,
    p: 'Optional – hilft, Wachstumsphasen zu erkennen (bei schnellem Wachstum Belastung anpassen).' }
];

const RPE_LABELS = ['', 'sehr, sehr leicht', 'sehr leicht', 'leicht', 'mittel', 'etwas schwer', 'schwer', 'schwer+', 'sehr schwer', 'extrem schwer', 'maximal'];

const SAFETY_TIPS = [
  'Der Großteil des Ausdauertrainings ist ruhig (GA1): Plaudertempo macht dich auf Dauer schneller.',
  'Radfahren nur mit Helm. Intervalle und Sprints auf der Rolle oder auf verkehrsarmen Strecken.',
  'Freiwasser nie allein: immer mit Begleitung, Boje und – bei kaltem Wasser – Neoprenanzug.',
  'Laufumfang pro Woche höchstens um etwa 10 % steigern. Schienbein- oder Achillesschmerzen ernst nehmen.',
  'Schmerz ist ein Stoppsignal – Training abbrechen und deinem Trainer Bescheid geben.',
  'Jede Einheit zählt: Trage auch Vereins- und Schulsport im Tagebuch ein, damit die Gesamtbelastung stimmt.',
  'Schlaf ist Training: 8–10 Stunden helfen dir, dich zu erholen.',
  'Bei langen Einheiten trinken und essen – auf dem Rad alle 15–20 min ein paar Schlucke.',
  'Nach 3 Wochen Steigerung kommt eine leichtere Woche (Deload) – so wirst du stärker.',
  'Koppeltraining übt das Laufen mit „schweren Beinen“ nach dem Rad: kurze, schnelle Schritte.'
];

