/* =========================================================
   CRNE RUPE — sadržaj (hrvatski)
   Udaljenosti: d = svjetlosne godine od Zemlje (let kroz galaksiju)
                r = udaljenost od Strijelca A* u Schwarzschildovim polumjerima (pad)
   ========================================================= */
(function () {
  'use strict';

  const C = {
    c: 299792458,
    G: 6.674e-11,
    MSUN: 1.989e30,
    LY: 9.4607e15,
    AU: 1.495978707e11,
    M_SGR: 4.3e6,          // Sunčevih masa (GRAVITY 2021–2023)
    D_GC: 27000            // sg do središta galaksije (8,28 kpc)
  };
  C.RS = 2 * C.G * C.M_SGR * C.MSUN / (C.c * C.c);   // ≈ 1,27·10¹⁰ m
  C.R_EARTH = C.D_GC * C.LY / C.RS;                  // ≈ 2·10¹⁰ Rs

  /* ---------- poglavlja (lijeva staza) ---------- */
  const CHAPTERS = [
    { id: 'zemlja', name: 'Polazak', icon: '●' },
    { id: 'sto', name: 'Što je crna rupa', icon: '◐' },
    { id: 'nastanak', name: 'Nastanak', icon: '✷' },
    { id: 'vidjeti', name: 'Kako ih vidimo', icon: '◎' },
    { id: 'velicine', name: 'Veličine', icon: '⬤' },
    { id: 'valovi', name: 'Gravitacijski valovi', icon: '≋' },
    { id: 'hawking', name: 'Hawkingovo zračenje', icon: '⁘' },
    { id: 'srediste', name: 'Središte galaksije', icon: '✺' },
    { id: 'pad', name: 'Pad', icon: '↓' },
    { id: 'horizont', name: 'Horizont', icon: '○' },
    { id: 'singularnost', name: 'Singularnost', icon: '·' }
  ];

  /* ---------- katalog crnih rupa ---------- */
  // view: parametri za 3D prikaz na kartici (nije u mjerilu: pratilice su približene)
  const CATALOG = [
    {
      id: 'gaia-bh1', name: 'Gaia BH1', type: 'zvjezdana', mass: 9.6, massTxt: '9,6 Sunaca',
      dist: '1.560 sg', where: 'Zmijonosac', found: '2022. · satelit Gaia',
      lead: 'Najbliža poznata crna rupa.',
      text: 'Gaia BH1 je mirna: ne guta plin pa ne sja ni u jednom dijelu spektra. Otkrivena je samo zato što oko nje kruži zvijezda slična Suncu — jedan krug traje 185 dana. Satelit Gaia izmjerio je kako se ta zvijezda njiše, a iz njihanja astronomi su izračunali masu nevidljivog partnera.',
      fact: 'Svjetlost s nje do nas putuje 1.560 godina — kad je krenula, Zapadno Rimsko Carstvo upravo se raspadalo.',
      view: { disk: 0, comp: [17, 2, 9, 2.6], compT: 5800, el: 14 }
    },
    {
      id: 'gaia-bh3', name: 'Gaia BH3', type: 'zvjezdana', mass: 33, massTxt: '33 Sunca',
      dist: '1.926 sg', where: 'Orao', found: '2024. · satelit Gaia',
      lead: 'Najteža poznata crna rupa zvjezdanog podrijetla u našoj galaksiji.',
      text: 'Nađena je slučajno, dok su znanstvenici provjeravali podatke Gaie prije službene objave. Oko nje kruži stara zvijezda siromašna metalima — jedan krug traje 11,6 godina. Takve zvijezde nastale su rano u povijesti svemira, pa i sama Gaia BH3 vjerojatno potječe od vrlo stare, masivne zvijezde.',
      fact: 'Ima masu kakvu LIGO često „čuje” pri sudarima crnih rupa — oko 30 Sunaca.',
      view: { disk: 0, comp: [-18, 3, 12, 2.2], compT: 5200, el: 10 }
    },
    {
      id: 'a0620', name: 'A0620-00', type: 'zvjezdana', mass: 6.6, massTxt: '6,6 Sunaca',
      dist: 'oko 3.300 sg', where: 'Jednorog', found: '1975. · rendgenski bljesak',
      lead: 'Jedna od najbližih i najlakših poznatih crnih rupa.',
      text: 'U kolovozu 1975. na nebu je zasjao novi rendgenski izvor — nekoliko tjedana bio je najsjajniji na cijelom nebu. Bio je to plin koji crna rupa krade od svoje narančaste zvijezde pratilice; kad ga se nakupi previše, disk se naglo užari.',
      fact: 'Znanstveno ime zvijezde pratilice je V616 Monocerotis.',
      view: { disk: 0.7, diskT: 5200, in: 3, out: 9, comp: [16, 1, -10, 2.4], compT: 4300, el: 16 }
    },
    {
      id: 'gaia-bh2', name: 'Gaia BH2', type: 'zvjezdana', mass: 8.9, massTxt: '8,9 Sunaca',
      dist: '3.800 sg', where: 'Kentaur', found: '2023. · satelit Gaia',
      lead: 'Mirna crna rupa s crvenim divom.',
      text: 'Oko nje kruži crveni div — zvijezda na kraju života, napuhana na gotovo osam puta veći promjer od Sunca. Jedan krug traje 1.277 dana, oko tri i pol godine. Druga crna rupa koju je Gaia pronašla isključivo po njihanju zvijezde.',
      fact: 'U Mliječnoj stazi vjerojatno ima oko sto milijuna crnih rupa zvjezdane mase — a poznajemo ih tek nekoliko desetaka.',
      view: { disk: 0, comp: [20, 4, 14, 5.5], compT: 4000, el: 12 }
    },
    {
      id: 'cyg-x1', name: 'Cygnus X-1', type: 'zvjezdana', mass: 21, massTxt: '21 Sunce',
      dist: '7.200 sg', where: 'Labud', found: '1964. · potvrđena 1972.',
      lead: 'Prva crna rupa u koju su astronomi povjerovali.',
      text: 'Krade plin od plavog superdiva oko 40 puta težeg od Sunca s kojim kruži svakih 5,6 dana. Plin se u disku zagrije na milijune stupnjeva i sja rendgenskim zrakama. Stephen Hawking se 1974. okladio s Kipom Thorneom da Cygnus X-1 NIJE crna rupa — a 1990. priznao je poraz.',
      fact: 'Vrti se gotovo najbrže što dopušta Einsteinova teorija.',
      view: { disk: 1, diskT: 7600, in: 2.6, out: 11, jet: 0.5, comp: [-17, 2, 12, 4.2], compT: 26000, el: 18 }
    },
    {
      id: 'v404', name: 'V404 Cygni', type: 'zvjezdana', mass: 9, massTxt: '9 Sunaca',
      dist: '7.800 sg', where: 'Labud', found: '1989. · rendgenski bljesak',
      lead: 'Crna rupa koja se povremeno probudi.',
      text: 'Većinu vremena mirno siše plin svoje pratilice, a onda se na nekoliko tjedana razbjesni — zadnji put 2015., kad su njezine bljeskove mogli pratiti i astronomi amateri. Disk joj je nagnut pa se vrti kao zvrk, a mlazovi koje izbacuje njišu se poput vrtnog crijeva.',
      fact: 'Mlazovi joj mijenjaju smjer u samo nekoliko minuta do sati.',
      view: { disk: 1, diskT: 6400, in: 3, out: 12, jet: 1.0, comp: [15, -1, 13, 2.6], compT: 4600, el: 24 }
    },
    {
      id: 'omega-cen', name: 'ω Centauri', type: 'srednja', mass: 8200, massTxt: 'najmanje 8.200 Sunaca',
      dist: 'oko 17.000 sg', where: 'Kentaur', found: '2024. · Hubble',
      lead: 'Prva pouzdano potvrđena crna rupa srednje mase.',
      text: 'Astronomi su 20 godina snimali milijun zvijezda u golemom zvjezdanom skupu Omega Centauri i pronašli sedam koje jure prebrzo — tako brzo da bi bez nevidljive mase u središtu odavno pobjegle. Crne rupe srednje mase su „karika koja nedostaje” između zvjezdanih i supermasivnih. Novije analize govore da bi mogla biti i oko 40.000 Sunaca teška.',
      fact: 'Omega Centauri je vjerojatno ostatak jezgre male galaksije koju je Mliječna staza davno progutala.',
      view: { disk: 0, el: 30, gcSky: true }
    },
    {
      id: 'grs1915', name: 'GRS 1915+105', type: 'zvjezdana', mass: 12, massTxt: '12 Sunaca',
      dist: 'oko 28.000 sg', where: 'Orao', found: '1992. · satelit Granat',
      lead: 'Mikrokvazar — mala kopija kvazara.',
      text: 'Izbacuje mlazove plazme gotovo brzinom svjetlosti; promatrani sa Zemlje, njihovi oblaci kao da se miču brže od svjetlosti — to je optička varka zbog brzine kojom se kreću prema nama. Vrti se gotovo najvećom mogućom brzinom.',
      fact: 'Od Zemlje je otprilike jednako daleko kao središte galaksije, samo u drugom smjeru.',
      view: { disk: 1, diskT: 7000, in: 2.4, out: 10, jet: 1.4, comp: [-16, -2, -11, 2.8], compT: 4500, el: 20 }
    },
    {
      id: 'sgr-a', name: 'Strijelac A*', type: 'supermasivna', mass: 4.3e6, massTxt: '4,3 milijuna Sunaca',
      dist: '27.000 sg', where: 'Strijelac (središte Mliječne staze)', found: '1974. · radioizvor',
      lead: 'Crna rupa u srcu naše galaksije.',
      text: 'Sjedi u samom središtu Mliječne staze. Iako je četiri milijuna puta teža od Sunca, mirna je: guta vrlo malo plina pa sja milijardama puta slabije nego što bi mogla. Teleskop horizonta događaja (EHT) objavio je 12. svibnja 2022. prvu sliku njezine sjene.',
      fact: 'Horizont joj je promjera oko 25 milijuna km — stao bi unutar Merkurove putanje.',
      view: { disk: 0.9, diskT: 5600, in: 3, out: 13, el: 9, gcSky: true }
    },
    {
      id: 'm87', name: 'M87*', type: 'supermasivna', mass: 6.5e9, massTxt: '6,5 milijardi Sunaca',
      dist: '55 milijuna sg', where: 'Djevica (galaksija M87)', found: 'slika 10. 4. 2019.',
      lead: 'Prva crna rupa koju smo ikad „vidjeli”.',
      text: 'Fotografija njezine sjene, koju je EHT objavio 10. travnja 2019., obišla je svijet. Iz nje izbija mlaz plazme dug oko 5.000 svjetlosnih godina, brzinom bliskom svjetlosti. Horizont joj je veći od putanja svih planeta Sunčeva sustava.',
      fact: 'Za jednu sliku spojeno je osam radioteleskopa na četiri kontinenta — u teleskop veličine Zemlje.',
      view: { disk: 1, diskT: 5200, in: 3, out: 16, jet: 2.2, el: 52 }
    },
    {
      id: 'ton618', name: 'TON 618', type: 'supermasivna', mass: 4e10, massTxt: 'oko 40 milijardi Sunaca',
      dist: 'oko 10,8 milijardi sg', where: 'Lovački psi', found: '1957. · kvazar od 1970-ih',
      lead: 'Jedna od najtežih poznatih crnih rupa.',
      text: 'Napaja kvazar koji sja oko 140 bilijuna puta jače od Sunca — sjajnije od svih zvijezda Mliječne staze zajedno, tisućama puta. Svjetlost koju danas vidimo krenula je prije gotovo 11 milijardi godina, dok Sunca i Zemlje još nije bilo. Procjene mase su nesigurne.',
      fact: 'Njezin horizont mogao bi progutati 25 Sunčevih sustava do Neptuna poredanih u nizu.',
      view: { disk: 1.4, diskT: 9000, in: 3, out: 18, jet: 0.8, el: 22 }
    },
    {
      id: 'gw150914', name: 'GW150914', type: 'spajanje', mass: 62, massTxt: '36 + 29 → 62 Sunca',
      dist: 'oko 1,3 milijarde sg', where: 'južno nebo', found: '14. 9. 2015. · LIGO',
      lead: 'Prvi uhvaćeni gravitacijski valovi.',
      text: 'Dvije crne rupe od 36 i 29 Sunaca kružile su jedna oko druge sve brže dok se nisu spojile u jednu od 62 Sunca. Razlika — tri Sunčeve mase — u djeliću sekunde pretvorila se u energiju valova u prostor-vremenu. Kad su valovi 1,3 milijarde godina kasnije prošli kroz Zemlju, LIGO ih je uhvatio.',
      fact: 'U najjačem trenutku taj sudar zračio je više snage nego sve zvijezde svemira zajedno.',
      view: { disk: 0, el: 6 }
    },
    {
      id: 'gw231123', name: 'GW231123', type: 'spajanje', mass: 225, massTxt: 'oko 137 + 103 → 225 Sunaca',
      dist: 'nekoliko milijardi sg', where: '—', found: '23. 11. 2023. · LIGO (objava 2025.)',
      lead: 'Najteže spajanje crnih rupa dosad.',
      text: 'Obje crne rupe vrtjele su se gotovo najbrže što dopušta Einsteinova teorija. Toliko su teške da ih je teško objasniti urušavanjem jedne zvijezde — možda su i same nastale ranijim spajanjima manjih crnih rupa.',
      fact: 'Prije nje rekord je držao GW190521, oko 140 Sunaca.',
      view: { disk: 0, el: 8 }
    }
  ];

  /* ---------- blokovi putovanja ---------- */
  // tip: hero, ch (poglavlje), st (stanica = crna rupa iz kataloga), ms (prekretnica u padu), end
  const BLOCKS = [
    { t: 'hero', r: 26 },

    { t: 'ch', ch: 'zemlja', d: 0, kicker: '0 svjetlosnih godina · polazište', title: 'Ovdje smo <em>mi</em>',
      body: [
        'Zemlja, Sunčev sustav, mirni rub Mliječne staze. Ondje, u smjeru zviježđa Strijelca, 27.000 svjetlosnih godina daleko, skriva se crna rupa četiri milijuna puta teža od Sunca.',
        'Svjetlosti treba 27.000 godina do nje. Nama — nekoliko minuta. <b>Pomiči se prema dolje.</b> Gore desno su instrumenti, lijevo karta puta.'
      ] },

    { t: 'ch', ch: 'sto', d: 500, kicker: 'Poglavlje 1', title: 'Što je <em>crna rupa</em>?',
      body: [
        'Baci loptu uvis — vratit će se. Baci je brzinom većom od <b>11,2 km/s</b> i zauvijek će otići sa Zemlje. To je <b>brzina oslobađanja</b>. Što je tijelo gušće, to je ona veća.',
        'Stisni Zemlju na veličinu klikera i brzina oslobađanja s njezine površine postaje veća od brzine svjetlosti — 300.000 km/s. Ništa, ni svjetlost, više ne može pobjeći. To je crna rupa.',
        'Granica s koje nema povratka zove se <b>horizont događaja</b>, a njezin polumjer <b>Schwarzschildov polumjer</b>. Izračunao ga je Karl Schwarzschild krajem 1915., samo nekoliko tjedana nakon što je Einstein objavio opću teoriju relativnosti — dok je kao vojnik služio na ruskom bojištu.'
      ], widget: 'squeeze' },

    { t: 'st', id: 'gaia-bh1', d: 1560 },

    { t: 'ch', ch: 'nastanak', d: 1750, kicker: 'Poglavlje 2', title: 'Kako se rađa <em>crna rupa</em>',
      body: [
        'Zvijezda je stalna borba: gravitacija je stišće prema unutra, a nuklearna fuzija u jezgri gura prema van. Kod zvijezda težih od otprilike 20 Sunaca ta borba završava porazom.',
        'Kad jezgra postane željezo, fuzija više ne daje energiju. Željezna jezgra velika kao Zemlja uruši se u manje od sekunde — brzinom do četvrtine brzine svjetlosti. Vanjski slojevi odbiju se i eksplodiraju kao <b>supernova</b>, a ono što ostane u sredini postaje crna rupa.',
        'Neke zvijezde možda se uruše i bez eksplozije — samo nestanu s neba.'
      ], widget: 'collapse' },

    { t: 'st', id: 'gaia-bh3', d: 1926 },
    { t: 'st', id: 'a0620', d: 3300 },
    { t: 'st', id: 'gaia-bh2', d: 3800 },

    { t: 'ch', ch: 'vidjeti', d: 5000, kicker: 'Poglavlje 3', title: 'Kako vidjeti <em>nevidljivo</em>',
      body: [
        'Crnu rupu ne možemo vidjeti — ali vidimo što radi okolini:',
        '<span class="li">① <b>Zvijezde kruže oko ničega.</b> Tako su otkrivene Gaia BH1–3 i crna rupa u središtu galaksije.</span><span class="li">② <b>Užareni plin vrišti rendgenskim zrakama</b> dok spiralno pada u nju.</span><span class="li">③ <b>Savija svjetlost</b> zvijezda i galaksija iza sebe — kao leća.</span><span class="li">④ <b>Sudari crnih rupa tresu prostor-vrijeme</b> — gravitacijski valovi.</span><span class="li">⑤ <b>Sjena na pozadini užarenog plina</b> — slike teleskopa EHT.</span>',
        'Isprobaj gravitacijsku leću: povuci crnu rupu preko daleke galaksije.'
      ], widget: 'lens' },

    { t: 'st', id: 'cyg-x1', d: 7200 },
    { t: 'st', id: 'v404', d: 7800 },

    { t: 'ch', ch: 'velicine', d: 10500, kicker: 'Poglavlje 4', title: 'Od grada do <em>Sunčeva sustava</em>',
      body: [
        'Veličina horizonta raste s masom: crna rupa mase Sunca imala bi promjer od samo 6 km. Svaka dodatna Sunčeva masa dodaje 6 km.',
        '<b>Zvjezdane</b> crne rupe (5 – 100 Sunaca) velike su kao grad ili mala država. <b>Srednje</b> (stotine do stotine tisuća Sunaca) kao planet. <b>Supermasivne</b> (milijuni do milijarde Sunaca) nalaze se u središtu gotovo svake velike galaksije — a najveće bi progutale cijeli Sunčev sustav.'
      ], widget: 'sizes', unlock: ['m87', 'ton618'] },

    { t: 'ch', ch: 'valovi', d: 13500, kicker: 'Poglavlje 5', title: 'Kad se crne rupe <em>sudare</em>',
      body: [
        'Einstein je 1916. predvidio da masa koja se ubrzava stvara <b>valove u samom prostor-vremenu</b>. Sto godina kasnije, 14. rujna 2015., detektori LIGO uhvatili su prve: dvije crne rupe od 36 i 29 Sunaca spojile su se 1,3 milijarde svjetlosnih godina daleko.',
        'Kad je val prošao kroz Zemlju, krakove detektora duge 4 km promijenio je za manje od stotinke promjera protona. Za to otkriće Rainer Weiss, Barry Barish i Kip Thorne dobili su Nobelovu nagradu 2017. Danas znamo za stotine takvih sudara.',
        'Pretvoren u zvuk, takav sudar zvuči kao kratki „cvrkut”: sve brži i viši ton dok se crne rupe ne spoje.'
      ], widget: 'waves', unlock: ['gw150914', 'gw231123'] },

    { t: 'st', id: 'omega-cen', d: 17000 },

    { t: 'ch', ch: 'hawking', d: 20500, kicker: 'Poglavlje 6', title: 'Crne rupe <em>isparavaju</em>',
      body: [
        'Stephen Hawking otkrio je 1974. da crne rupe, zbog kvantnih pojava uz horizont, ipak vrlo slabo zrače — i zato polako gube masu. To zovemo <b>Hawkingovo zračenje</b>.',
        'Što je crna rupa manja, to je toplija i brže isparava. Crna rupa mase Sunca hladnija je od samog svemira — tek 60 milijarditih dijelova stupnja iznad apsolutne nule — pa zasad više upija nego što zrači. Isparit će za oko 10⁶⁷ godina, a svemir je star 1,38 · 10¹⁰ godina.',
        'Hawkingovo zračenje još nitko nije izmjerio — preslabo je.'
      ], widget: 'hawking' },

    { t: 'ch', ch: 'srediste', d: 26700, kicker: 'Poglavlje 7', title: 'Srce <em>Mliječne staze</em>',
      body: [
        'Ulazimo u središte galaksije. Zvijezde su ovdje i milijun puta gušće nego oko Sunca, a između njih kovitlaju se oblaci vrućeg plina.',
        'Iznad i ispod središta galaksije protežu se dva golema mjehura vrućeg plina, visoka po 25.000 svjetlosnih godina — vjerojatno trag vremena kad je Strijelac A* bio mnogo gladniji nego danas.'
      ], unlock: ['grs1915'] },

    { t: 'ch', ch: 'srediste', r: 9e4, kicker: 'Nobelova nagrada za fiziku 2020.', title: 'Zvijezda <em>S2</em>',
      body: [
        'Oko nevidljive točke u središtu kruže zvijezde S — označene su putanje. Zvijezda <b>S2</b> obiđe je svakih 16 godina. U najbližoj točki prolazi na 120 astronomskih jedinica — četiri puta dalje nego Neptun od Sunca — brzinom od <b>7.650 km/s</b>.',
        'Prateći te zvijezde 30 godina, Reinhard Genzel i Andrea Ghez dokazali su da je u središtu nevidljivo tijelo od 4,3 milijuna Sunaca, stisnuto u prostor manji od Sunčeva sustava. Za to su 2020., zajedno s Rogerom Penroseom, dobili Nobelovu nagradu.'
      ], unlock: ['sgr-a'], sstars: true },

    { t: 'ch', ch: 'srediste', r: 2600, kicker: 'Teleskop horizonta događaja', title: 'Slika <em>sjene</em>',
      body: [
        'Sliku Strijelca A* snimio je 2017. Teleskop horizonta događaja (EHT): osam radioteleskopa od Havaja do Južnog pola povezanih u jedan, veličine Zemlje. Objavljena je 2022. Oštrina? Kao da sa Zemlje vidiš krafnu na Mjesecu.',
        'Pritisni gumb i pogledaj ovu crnu rupu kroz oči EHT-a.'
      ], widget: 'eht' },

    { t: 'ms', ch: 'pad', r: 1000, big: 'Počinje pad', kicker: '1.000 Rₛ · 85 AJ od središta',
      body: [
        'Gasimo motore. Od sada padamo slobodno — ravno prema Strijelcu A*. Zanimljivo: ne osjećaš ništa. U slobodnom padu bestežinski si, kao astronauti u svemirskoj postaji.',
        'Instrumenti gore desno sada pokazuju tvoju brzinu, sat na Zemlji i plimnu silu.'
      ] },

    { t: 'ms', ch: 'pad', r: 120, big: 'Svjetlost se savija', kicker: '120 Rₛ',
      body: [
        'Pogledaj zvijezde oko crne rupe: razvučene su u lukove. Gravitacija savija njihovu svjetlost kao leća.',
        'Tamni krug u sredini je <b>sjena</b>. Oko 2,6 puta veća je od samog horizonta jer gravitacija savija i svjetlost koja prolazi tik uz njega.'
      ] },

    { t: 'ms', ch: 'pad', r: 18, big: 'Akrecijski disk', kicker: '18 Rₛ',
      body: [
        'Plin koji kruži oko crne rupe trlja se sam o sebe i zagrijava na milijune stupnjeva. Strana koja juri prema nama svjetlija je i plavija, a ona koja bježi tamnija i crvenija — to je <b>relativistički Dopplerov učinak</b>.',
        'Luk iznad sjene stražnja je strana diska: njegovu svjetlost gravitacija savija preko crne rupe prema nama.',
        '<small>Strijelac A* zapravo ima rijedak i slab tok plina — disk prikazujemo pojačano da se vidi kako izgleda.</small>'
      ] },

    { t: 'ms', ch: 'pad', r: 3, big: 'Zadnja stabilna putanja', kicker: '3 Rₛ',
      body: [
        'Bliže od ovoga ništa ne može stabilno kružiti. Plin ovdje juri brzinom upola manjom od brzine svjetlosti, a onda strmoglavo uranja.',
        'Na Zemlji je od početka pada prošlo nešto više vremena nego na tvom satu — i razlika sve brže raste.'
      ] },

    { t: 'ms', ch: 'pad', r: 1.5, big: 'Fotonska sfera', kicker: '1,5 Rₛ',
      body: [
        'Ovdje i sama svjetlost može kružiti oko crne rupe. Kad bi lebdio na ovom mjestu i pogledao u stranu, mogao bi — u teoriji — vidjeti vlastiti potiljak.',
        'Tanki prsten svjetlosti oko sjene čine zrake koje su ovuda prošle jedanput, dvaput, triput…'
      ], widget: 'spaghetti' },

    { t: 'ms', ch: 'horizont', r: 1.0, big: 'Horizont događaja', kicker: '1 Rₛ · točka bez povratka', horizon: true,
      body: [
        'Prešao si. Nije bilo zida ni bljeska — za tebe se ništa posebno nije dogodilo. Ali sada više nema povratka: ni svjetlost koju pošalješ ne može van.',
        'Promatrač na Zemlji nikada te neće vidjeti kako prelaziš. Za njega se zauvijek usporavaš, crveniš i blijediš na rubu crne rupe.'
      ] },

    { t: 'ms', ch: 'horizont', r: 0.55, big: 'Unutra', kicker: 'unutar horizonta',
      body: [
        'Unutar horizonta prostor i vrijeme zamijenili su uloge. Singularnost više nije mjesto ispred tebe — ona je <b>trenutak u tvojoj budućnosti</b>, neizbježan kao sutra.',
        'Do nje ti ostaje oko 28 sekundi tvojeg vremena. Nebo iznad tebe stišće se u sve tanji prsten svjetlosti.',
        '<small>Prikaz unutrašnjosti je umjetnički: nitko ne zna kako bi to doista izgledalo.</small>'
      ] },

    { t: 'ms', ch: 'singularnost', r: 0.018, big: 'Špagetifikacija', kicker: 'blizu singularnosti',
      body: [
        'Tek blizu samog središta plimne sile postaju smrtonosne: noge te vuku jače od glave, a sa strana te stišće. Razvlači te u dugu, tanku nit — fizičari to doista zovu <b>špagetifikacija</b>.'
      ] },

    { t: 'ms', ch: 'singularnost', r: 0.0, big: 'Singularnost', kicker: 'r = 0', singularity: true,
      body: [
        'Ovdje Einsteinova teorija prestaje vrijediti: gustoća i zakrivljenost postaju beskonačne. Što se zaista događa, ne zna nitko — za to nam treba kvantna teorija gravitacije, koju još nemamo.'
      ] },

    { t: 'end' }
  ];

  /* ---------- kviz ---------- */
  const QUIZ = [
    { q: 'Što je horizont događaja?', a: ['Granica s koje ni svjetlost ne može pobjeći', 'Čvrsta površina crne rupe', 'Vanjski rub akrecijskog diska', 'Mjesto gdje crna rupa isparava'], e: 'Horizont nije površina od tvari — to je zamišljena granica. Sve što je prijeđe, uključujući svjetlost, ne može se vratiti.' },
    { q: 'Na koliku bi veličinu trebalo stisnuti Zemlju da postane crna rupa?', a: ['Na veličinu klikera (oko 1,8 cm)', 'Na veličinu nogometne lopte', 'Na veličinu Mjeseca', 'Na veličinu kuće'], e: 'Schwarzschildov polumjer Zemlje je 8,9 mm, pa bi cijela Zemlja stala u kuglicu promjera 1,8 cm.' },
    { q: 'Kako se zove crna rupa u središtu naše galaksije?', a: ['Strijelac A*', 'M87*', 'Cygnus X-1', 'TON 618'], e: 'Strijelac A* (Sagittarius A*) nalazi se u smjeru zviježđa Strijelca, 27.000 svjetlosnih godina od nas.' },
    { q: 'Koliko je puta Strijelac A* teži od Sunca?', a: ['Oko 4,3 milijuna puta', 'Oko 4.300 puta', 'Oko 43 milijarde puta', 'Oko 4 puta'], e: 'Masu su izmjerili prateći zvijezde S koje kruže oko njega — najpoznatija je S2.' },
    { q: 'Koja je najbliža poznata crna rupa?', a: ['Gaia BH1', 'Strijelac A*', 'Cygnus X-1', 'M87*'], e: 'Gaia BH1 udaljena je 1.560 svjetlosnih godina, a otkrivena je 2022. po njihanju zvijezde koja oko nje kruži.' },
    { q: 'Koja je crna rupa prva „fotografirana” (2019.)?', a: ['M87*', 'Strijelac A*', 'Cygnus X-1', 'Gaia BH3'], e: 'EHT je 10. travnja 2019. objavio sliku sjene M87*. Slika Strijelca A* stigla je 2022.' },
    { q: 'Što su gravitacijski valovi?', a: ['Nabori samog prostor-vremena', 'Zvučni valovi u svemiru', 'Svjetlost koju zrače crne rupe', 'Valovi plina u akrecijskom disku'], e: 'Nastaju kad se velike mase ubrzavaju, npr. kad se dvije crne rupe vrte jedna oko druge, i putuju brzinom svjetlosti.' },
    { q: 'Kada su prvi put izravno uhvaćeni gravitacijski valovi?', a: ['2015.', '1916.', '1974.', '2022.'], e: 'LIGO ih je uhvatio 14. rujna 2015. Einstein ih je predvidio 1916.' },
    { q: 'Zašto je jedna strana akrecijskog diska svjetlija?', a: ['Plin na toj strani juri prema nama', 'Ta je strana bliže nama', 'Grije je obližnja zvijezda', 'Ondje je disk deblji'], e: 'Relativistički Dopplerov učinak: svjetlost tvari koja se približava gotovo brzinom svjetlosti pojačana je i plavlja.' },
    { q: 'Što je špagetifikacija?', a: ['Razvlačenje tijela zbog plimnih sila', 'Spiralno kruženje plina oko crne rupe', 'Isparavanje crne rupe', 'Savijanje svjetlosti u luk'], e: 'Gravitacija jače vuče bliži kraj tijela nego dalji. Blizu male crne rupe ta razlika razvlači sve u dugu nit.' },
    { q: 'Uz koju bi te crnu rupu plimne sile razvukle još PRIJE horizonta?', a: ['Uz malu, od 10 Sunaca', 'Uz supermasivnu, od milijardu Sunaca', 'Uz obje jednako', 'Ni uz jednu'], e: 'Kod male crne rupe horizont je malen i plimne sile izvan njega su ogromne. Kod supermasivne horizont prijeđeš a da ništa ne osjetiš.' },
    { q: 'Što bi promatrač izdaleka vidio dok padaš u crnu rupu?', a: ['Usporavaš se, crveniš i nikad ne prijeđeš horizont', 'Nestaneš u bljesku', 'Sve brže padaš i nestaneš', 'Ništa neobično'], e: 'Zbog gravitacijske dilatacije vremena tvoja slika za njega se zamrzava i blijedi na rubu.' },
    { q: 'Što je Hawkingovo zračenje?', a: ['Slabo kvantno zračenje zbog kojeg crne rupe polako isparavaju', 'Rendgensko zračenje akrecijskog diska', 'Mlazovi plazme iz crne rupe', 'Svjetlost zvijezda iza crne rupe'], e: 'Stephen Hawking predvidio ga je 1974. Još ga nitko nije izmjerio jer je preslabo.' },
    { q: 'Koje crne rupe najbrže isparavaju?', a: ['Najmanje', 'Najveće', 'One s akrecijskim diskom', 'One s mlazovima'], e: 'Temperatura crne rupe obrnuto je razmjerna masi: što je manja, to je toplija i brže zrači.' },
    { q: 'Što je fotonska sfera?', a: ['Područje u kojem svjetlost može kružiti oko crne rupe', 'Svjetleća površina zvijezde', 'Unutarnji rub diska', 'Prsten koji nastaje sudarom crnih rupa'], e: 'Kod nerotirajuće crne rupe nalazi se na 1,5 Schwarzschildova polumjera.' },
    { q: 'Kako je otkrivena Gaia BH1?', a: ['Po njihanju zvijezde koja oko nje kruži', 'Po rendgenskom zračenju', 'Na slici teleskopa EHT', 'Po gravitacijskim valovima'], e: 'Satelit Gaia vrlo precizno mjeri položaje zvijezda, pa je uočio zvijezdu koja kruži oko nevidljivog partnera.' },
    { q: 'Za dokaz supermasivne crne rupe u središtu galaksije Nobelovu nagradu 2020. dobili su:', a: ['Reinhard Genzel i Andrea Ghez', 'Stephen Hawking i Kip Thorne', 'Albert Einstein i Karl Schwarzschild', 'Rainer Weiss i Barry Barish'], e: 'Dijelili su je s Rogerom Penroseom, koji je pokazao da crne rupe slijede iz opće teorije relativnosti. Weiss, Barish i Thorne dobili su Nobelovu nagradu 2017. za gravitacijske valove.' },
    { q: 'Što može ostati nakon smrti zvijezde teže od otprilike 20 Sunaca?', a: ['Crna rupa', 'Bijeli patuljak', 'Planet', 'Komet'], e: 'Jezgra se uruši, a ako je dovoljno masivna, ništa ne može zaustaviti urušavanje — nastaje crna rupa.' },
    { q: 'Koliko tvojeg vremena traje put od horizonta Strijelca A* do singularnosti?', a: ['Oko pola minute', 'Milijun godina', 'Beskonačno dugo', 'Jednu milisekundu'], e: 'Za slobodan pad izdaleka to je oko 28 sekundi. Kod veće crne rupe trajalo bi dulje.' },
    { q: 'Tamna sjena crne rupe u odnosu na horizont je:', a: ['Oko 2,6 puta veća', 'Jednako velika', 'Upola manja', 'Sto puta veća'], e: 'Gravitacija savija i svjetlost koja prolazi blizu horizonta, pa sjena izgleda veća od samog horizonta.' },
    { q: 'Što je kvazar?', a: ['Iznimno sjajna jezgra galaksije koju pokreće supermasivna crna rupa', 'Zvijezda koja se vrti vrlo brzo', 'Ostatak supernove', 'Najmanja vrsta crne rupe'], e: 'Plin koji pada u supermasivnu crnu rupu može sjati jače od cijele galaksije — kao kod TON 618.' },
    { q: 'Kolika je brzina oslobađanja s površine Zemlje?', a: ['11,2 km/s', '300.000 km/s', '1 km/s', '343 m/s'], e: 'Toliko brzo mora letjeti tijelo da bez motora zauvijek ode sa Zemlje. Za crnu rupu ta brzina na horizontu jednaka je brzini svjetlosti.' },
    { q: 'Unutar horizonta, singularnost je:', a: ['U tvojoj budućnosti — neizbježna', 'Mjesto koje se može zaobići', 'Dokazani prolaz u drugi svemir', 'Iza tebe'], e: 'Unutar horizonta smjer prema singularnosti postaje smjer vremena: ne možeš ga izbjeći kao što ne možeš izbjeći sutra.' },
    { q: 'Kakve su crne rupe po masi?', a: ['Zvjezdane, srednje i supermasivne', 'Samo supermasivne', 'Male i nevidljive', 'Plave, crvene i bijele'], e: 'Zvjezdane imaju 5–100 Sunaca, srednje stotine do stotine tisuća, a supermasivne milijune do desetke milijardi Sunaca.' }
  ];

  /* ---------- izvori ---------- */
  const SOURCES = [
    ['GRAVITY Collaboration (2021, 2022) — masa Strijelca A* i udaljenost središta galaksije', 'https://www.mpe.mpg.de/6588951/The-black-hole'],
    ['Event Horizon Telescope — slike M87* (2019.) i Strijelca A* (2022.)', 'https://eventhorizontelescope.org'],
    ['LIGO / Caltech — GW150914 i GW231123', 'https://www.ligo.caltech.edu/news/ligo20250715'],
    ['ESA Gaia — Gaia BH1, BH2 i BH3', 'https://www.esa.int/Science_Exploration/Space_Science/Gaia/Sleeping_giant_surprises_Gaia_scientists'],
    ['MPG — crna rupa srednje mase u ω Centauri (Häberle i sur., Nature 2024)', 'https://www.mpg.de/22157737/black-hole-in-omega-centauri'],
    ['Nobelova nagrada za fiziku 2020. (Penrose, Genzel, Ghez) i 2017. (Weiss, Barish, Thorne)', 'https://www.nobelprize.org/prizes/physics/2020/summary/'],
    ['Miller-Jones i sur. (Science 2021) — masa Cygnus X-1', 'https://www.science.org/doi/10.1126/science.abb3363'],
    ['NASA — Black Holes (pregled za učenike i nastavnike)', 'https://science.nasa.gov/universe/black-holes/']
  ];

  /* ---------- serija putovanja ---------- */
  const SERIES = [
    { name: 'Duboko more', emoji: '🌊', url: 'https://duboko-more.pages.dev' },
    { name: 'Ljudsko tijelo', emoji: '🧬', url: 'https://ljudskotijelo.pages.dev' },
    { name: 'Crne rupe', emoji: '🌌', here: true },
    { name: 'Unutrašnjost Zemlje', emoji: '🌋' },
    { name: 'Sunčev sustav', emoji: '🚀' },
    { name: 'Era dinosaura', emoji: '🦖' },
    { name: 'Prašuma', emoji: '🌳' }
  ];

  window.DATA = { C, CHAPTERS, CATALOG, BLOCKS, QUIZ, SOURCES, SERIES };
})();
