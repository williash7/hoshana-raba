const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const memory = new Map();
const storage = {
  getItem: key => memory.has(key) ? memory.get(key) : null,
  setItem: (key, value) => memory.set(key, String(value)),
  removeItem: key => memory.delete(key),
};
const context = {
  console, Intl, Date, URL, encodeURIComponent, decodeURIComponent,
  setTimeout, clearTimeout, AbortController,
  localStorage: storage, sessionStorage: storage,
  matchMedia: () => ({matches: false}), screen: {width: 390, height: 844}, innerWidth: 390,
  document: {documentElement: {style: {setProperty() {}}, setAttribute() {}}},
};
context.window = context;
vm.createContext(context);
const source = fs.readFileSync(path.join(__dirname, '..', 'common.js'), 'utf8');
vm.runInContext(source + `
  globalThis.prayerTest = {setShacharitPref, inOrder, tflCtx, tflSections, tflFilter, tpToday, tflPieceSegments, tflPlain, tflPublicLabel, tflInline, tflAddNameVerses, tflKindDone, tflSetDone, tflSelichotRef, tflSelichotSegments, tflFastAvinu, tflShacharitMode, tflSetShacharitMode, tflTorahSpecs, tflSelectTorah, tflInsertTorah, tflPlaceKaddish};
`, context);
const api = context.prayerTest;

// alone (the default) there is no Torah reading; the order checks below are for a minyan
assert.equal(api.tflCtx('shacharit', new Date(2026, 11, 28, 9)).minyan, false);
assert.equal(api.tpToday(new Date(2026, 11, 28, 9)).some(p => p[0] === 's_torah'), false);
memory.set('minyan-v1', 'true');
assert.equal(api.tpToday(new Date(2026, 11, 28, 9)).some(p => p[0] === 's_torah'), true);
{ // Selichot alone: no Aramaic passage and nothing left of the Kaddish
  const c = api.tflCtx('shacharit', new Date(2026, 11, 20, 9)), segs = ['עֲנֵנוּ', 'רַחֲמָנָא דְעָנֵי לַעֲנִיֵּי עֲנֵינָא', 'יִתְגַּדַּל וְיִתְקַדַּשׁ', 'עֹשֶׂה הַשָּׁלוֹם בִּמְרוֹמָיו'];
  assert.deepEqual(Array.from(api.tflFilter('Fast Day Selichot', segs, Object.assign({}, c, {minyan: false})), api.tflPlain), ['עננו']);
  assert.equal(api.tflFilter('Fast Day Selichot', segs, c).length, 4);
}
{ // the Thirteen Attributes in Tachanun only with a minyan; what comes before and after stays
  const segs = ['אֵל אֶרֶךְ אַפַּיִם אַתָּה', 'וַיַּעֲבֹר יְיָ | עַל־פָּנָיו וַיִּקְרָא', 'יְיָ | יְיָ אֵל רַחוּם וְחַנּוּן אֶרֶךְ אַפַּיִם', 'רַחוּם וְחַנּוּן חָטָאנוּ לְפָנֶיךָ'];
  const c = api.tflCtx('mincha', new Date(2026, 11, 29, 14));
  for (const sec of ['Tachnun', 'Tachanun']) {
    assert.equal(api.tflFilter(sec, segs, c).length, 4);
    assert.deepEqual(Array.from(api.tflFilter(sec, segs, Object.assign({}, c, {minyan: false})), api.tflPlain), ['אל ארך אפים אתה', 'רחום וחנון חטאנו לפניך']);
  }
}
{ // which Kaddish is said where, by the day
  const T = {start:'יתגדל ויתקדש שמה רבא', rab:'על ישראל ועל רבנן', tit:'תתקבל צלותהון', shl:'יהא שלמא רבא', ose:'עשה שלום במרומיו'};
  const at = (kind, y, m, d, h) => api.tflCtx(kind, new Date(y, m - 1, d, h || 9));
  const names = (sec, segs, c, key) => Array.from(api.tflPlaceKaddish(sec, segs, c, T, key)).map(api.tflPlain).filter(s => /קדיש/.test(s) && !/^יתגדל/.test(s));
  const tz = s => '<div class="tfl-tzibbur">' + s + '</div>', full = [T.start, T.tit, T.shl, T.ose].map(tz);
  const HALF = 'הש״ץ אומר חצי קדיש:', FULL = 'הש״ץ אומר קדיש שלם:';
  const plain = at('shacharit', 2026, 12, 29), noTach = at('shacharit', 2026, 11, 29), chan = at('shacharit', 2026, 12, 6), rc = at('shacharit', 2026, 12, 10), fast = at('shacharit', 2026, 12, 20);
  assert.deepEqual(names('Morning Prayer', ['א'], plain), ['קדיש דרבנן:']);
  assert.deepEqual(names('The Amidah', ['א'], plain), []);
  assert.deepEqual(names('The Amidah', ['א'], noTach), [HALF]);
  assert.deepEqual(names('Hallel', ['א'], chan), [HALF]);
  assert.deepEqual(names('Hallel', ['א'], rc), [FULL]);
  assert.deepEqual(names('Ashrei Uva LeZion', ['א', ...full], plain), [FULL]);
  assert.deepEqual(names('Ashrei Uva LeZion', ['א', ...full], rc), []);
  assert.deepEqual(names('Tachnun', ['א', tz(T.start)], fast), []);
  assert.deepEqual(names('Song of the Day', ['א', tz('<small>קדיש יתום:</small>')], plain, 's_shir'), ['קדיש יתום:']);
  assert.deepEqual(names('Song of the Day', ['א', tz('<small>קדיש יתום:</small>')], rc, 's_shir'), []);
  assert.deepEqual(names('Song of the Day', ['א'], rc, 's_barchi'), ['קדיש יתום:']);
  assert.deepEqual(names('Amidah', ['א'], at('mincha', 2026, 11, 29)), [FULL]);
  const maariv = ['א', ...full, 'ואתה קדוש', 'עלינו לשבח'];
  assert.deepEqual(names('Maariv', maariv, at('maariv', 2026, 11, 21, 21)), [HALF, FULL]);
  assert.deepEqual(names('Maariv', maariv, at('maariv', 2026, 12, 29, 21)), [FULL]);
  assert.deepEqual(names('Maariv', maariv, at('maariv', 2027, 4, 17, 22)), [FULL]);   // Pesach falls in that week
  assert.equal(api.tflPlaceKaddish('Hallel', ['א'], chan, null).length, 1);              // alone: nothing is added
}
{ // only the form that is read, not the written-form note
  const c = api.tflCtx('shacharit', new Date(2026, 11, 28, 9));
  assert.equal(api.tflFilter('Morning Prayer', ["בְּכָל צָרָתָם לוֹ לא כ' צָר, וּמַלְאַךְ"], c)[0], 'בְּכָל צָרָתָם לוֹ צָר, וּמַלְאַךְ');
  assert.equal(api.tflFilter('Bedtime Shema', ['מְחֵה פְשָׁעָי׃ הרבה [הֶרֶב] כַּבְּסֵנִי'], c)[0], 'מְחֵה פְשָׁעָי׃ הֶרֶב כַּבְּסֵנִי');
}
{ // Kaddish and Barchu are recognised whatever the order of the vowel marks, also inside <b>
  const c = api.tflCtx('shacharit', new Date(2026, 11, 28, 9));
  const out = Array.from(api.tflFilter('Pesukei Dezimra', ['טקסט', '<b>יִתְגַּדַּֽל</b> וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא', '<small>חזן</small> <b>בָּרְכוּ</b> אֶת־יְיָ הַמְבֹרָךְ:', '<small>קהל וחזן</small> בָּרוּךְ יְיָ הַמְבֹרָךְ לְעוֹלָם וָעֶד:'], c));
  assert.deepEqual(out.map(s => !!api.tflPublicLabel('Pesukei Dezimra', s)), [false, true, true, true]);
}

const roshChodeshChanukah = new Date(2026, 11, 10, 9);
const rc = api.tflCtx('shacharit', roshChodeshChanukah);
assert.equal(rc.rc, true);
assert.equal(rc.chan, 6);
assert.equal(rc.hallel, 'full');

const sections = Array.from(api.tflSections('shacharit', rc));
assert.deepEqual(
  sections.slice(sections.indexOf('Shacharit, The Amidah') + 1),
  ['Hallel', 'Shacharit, Song of the Day', 'Shacharit, Torah Reading',
    'Shacharit, Ashrei Uva LeZion', 'Shacharit, Rabbenu Tam', 'Rosh Chodesh',
    'Shacharit, Kaveh', 'Shacharit, Aleinu', 'Shacharit, Six Remembrances']
);

const regularRoshChodesh = api.tflCtx('shacharit', new Date(2027, 1, 8, 9));
assert.equal(regularRoshChodesh.rc, true);
assert.equal(regularRoshChodesh.chan, 0);
assert.equal(regularRoshChodesh.hallel, 'half');

const beforeChatzot = api.tflCtx('shacharit', new Date(2027, 1, 9, 9));
// after midday the full prayer stays the default; the shorter wording is a choice
assert.equal(api.tflCtx('shacharit', new Date(2027, 1, 9, 15)).lateShacharit, false);
api.tflSetShacharitMode('late', new Date(2027, 1, 9, 15));
assert.equal(api.tflCtx('shacharit', new Date(2027, 1, 10, 15)).lateShacharit, false);
const afterChatzot = api.tflCtx('shacharit', new Date(2027, 1, 9, 15));
assert.equal(beforeChatzot.lateShacharit, false);
assert.equal(afterChatzot.lateShacharit, true);
assert.equal(api.tflSections('shacharit', beforeChatzot).includes('Shacharit, The Amidah'), true);
assert.equal(api.tflSections('shacharit', afterChatzot).includes('Shacharit, The Amidah'), false);
assert.equal(api.tflSections('shacharit', afterChatzot).includes('Shacharit, Tachnun'), false);
assert.equal(api.tflSections('shacharit', afterChatzot).includes('Shacharit, Torah Reading'), false);
assert.equal(api.tflSections('shacharit', afterChatzot).includes('Shacharit, Blessings of the Shema'), true);
assert.equal(afterChatzot.afterChatzot, true);

api.tflSetShacharitMode('full', new Date(2027, 1, 9, 15));
const fullAfterChatzot = api.tflCtx('shacharit', new Date(2027, 1, 9, 15));
assert.equal(fullAfterChatzot.afterChatzot, true);
assert.equal(fullAfterChatzot.lateShacharit, false);
assert.equal(api.tflShacharitMode(new Date(2027, 1, 9, 15)), 'full');
for (const section of ['Shacharit, The Amidah', 'Shacharit, Tachnun']) {
  assert.equal(api.tflSections('shacharit', fullAfterChatzot).includes(section), true, section);
}
const fullLateKeys = Array.from(api.tpToday(new Date(2027, 1, 9, 15)), p => p[0]);
for (const kept of ['s_shemaB', 's_emet', 's_amida', 's_tach']) assert.equal(fullLateKeys.includes(kept), true, kept);
assert.equal(fullLateKeys.includes('s_torah'), false);
api.tflSetShacharitMode('late', new Date(2027, 1, 9, 15));

// choosing in the settings replaces the choice made that day; a later choice for the day wins over the setting
api.setShacharitPref('full');
assert.equal(api.tflCtx('shacharit', new Date(2027, 1, 9, 15)).lateShacharit, false);
api.tflSetShacharitMode('late', new Date(2027, 1, 9, 15));
assert.equal(api.tflCtx('shacharit', new Date(2027, 1, 9, 15)).lateShacharit, true);
assert.equal(api.tflCtx('shacharit', new Date(2027, 1, 10, 15)).lateShacharit, false);
api.setShacharitPref('late');
assert.equal(api.tflCtx('shacharit', new Date(2027, 1, 10, 15)).lateShacharit, true);
assert.equal(api.tflCtx('shacharit', new Date(2027, 1, 10, 9)).lateShacharit, false);
memory.delete('shacharit-after-chatzot-pref-v1');
api.tflSetShacharitMode('late', new Date(2027, 1, 9, 15));
// an order changed while reading: only the pieces it knows move, each into a slot one of them had
assert.deepEqual(Array.from(api.inOrder(['a','x','b~e0.5','c'], ['c','a','b'])), ['c','x','a','b~e0.5']);

const lateKeys = Array.from(api.tpToday(new Date(2027, 1, 9, 15)), p => p[0]);
for (const skipped of ['s_shemaB', 's_emet', 's_amida', 's_tach', 's_torah']) assert.equal(lateKeys.includes(skipped), false, skipped);
for (const kept of ['s_pzd', 's_shema', 's_vehaya', 's_vayomer', 's_ashrei']) assert.equal(lateKeys.includes(kept), true, kept);

const asaraBTevet = api.tflCtx('shacharit', new Date(2026, 11, 20, 9));
assert.equal(asaraBTevet.fast, 'עשרה בטבת');
assert.equal(api.tflSelichotRef(asaraBTevet), 'chabad:asara-btevet');
const fastSections = Array.from(api.tflSections('shacharit', asaraBTevet));
assert.equal(fastSections[fastSections.indexOf('Shacharit, Tachnun') + 1], 'Fast Day Selichot');
assert.equal(fastSections[fastSections.indexOf('Fast Day Selichot') + 1], 'Shacharit, Torah Reading');
const fastKeys = Array.from(api.tpToday(new Date(2026, 11, 20, 9)), p => p[0]);
assert.equal(fastKeys[fastKeys.indexOf('s_tach') + 1], 's_selichot');
assert.equal(fastKeys[fastKeys.indexOf('s_selichot') + 1], 's_torah');
const fastTorahSpecs = Array.from(api.tflTorahSpecs(asaraBTevet));
assert.equal(fastTorahSpecs.length, 1);
assert.match(fastTorahSpecs[0].ref, /Fast Day Torah Reading$/);
const fastTorah = Array.from(api.tflSelectTorah({he:['<b>קריאה בתורה לתענית ציבור</b>','וַיְחַל מֹשֶׁה']}, fastTorahSpecs[0]));
assert.deepEqual(fastTorah, ['<b>קריאה בתורה לתענית ציבור</b>','וַיְחַל מֹשֶׁה']);
const insertedTorah = Array.from(api.tflInsertTorah(['ברכה לפניה','<small>ואחר הקריאה יברך:</small>','ברכה לאחריה'],fastTorah));
assert.deepEqual(insertedTorah, ['ברכה לפניה','<b>קריאה בתורה לתענית ציבור</b>','וַיְחַל מֹשֶׁה','<small>ואחר הקריאה יברך:</small>','ברכה לאחריה']);
const chanSource = {he:Array.from({length:22},(_,i)=>'קטע '+i)};
assert.deepEqual(Array.from(api.tflSelectTorah(chanSource,{kind:'chan',day:3})),['קטע 9','קטע 10','קטע 11']);
assert.deepEqual(Array.from(api.tflSelectTorah({he:['<b>פרשת לך לך</b>','פסוקי לך לך']},{kind:'weekly',he:'לך־לך'})),['<b>פרשת לך לך</b>','פסוקי לך לך']);
const tishaTorah = Array.from(api.tflTorahSpecs({torah:true,lateShacharit:false,tishaBav:true}));
assert.equal(tishaTorah[0].kind, 'tanakh');
assert.equal(tishaTorah[0].ref, 'Deuteronomy 4:25-40');
api.tflSetShacharitMode('late', new Date(2026, 11, 20, 15));
const lateFast = api.tflCtx('shacharit', new Date(2026, 11, 20, 15));
assert.equal(api.tflSelichotRef(lateFast), null);
assert.equal(api.tflSections('shacharit', lateFast).includes('Fast Day Selichot'), false);
assert.equal(api.tflSelichotRef({fast:'תשעה באב',tishaBav:true,lateShacharit:false}), null);
const selichotRefs = ['גדליה','עשרה בטבת','תענית אסתר','שבעה עשר בתמוז'].map(fast => {
  const ref = api.tflSelichotRef({fast,tishaBav:false,lateShacharit:false});
  assert.ok(ref, fast);
  return ref;
});
assert.equal(new Set(selichotRefs).size, 4);

const chabadSelichot = Array.from(api.tflSelichotSegments({he:[
  'פתיחה שאינה מנוסח חב״ד',
  'זְכֹר רַחֲמֶיךָ יְהֹוָה וַחֲסָדֶיךָ',
  'המשך משותף',
]}, asaraBTevet));
assert.match(api.tflPlain(chabadSelichot[0]), /^כי עם יהוה החסד/);
assert.equal(api.tflPlain(chabadSelichot.join(' ')).includes('פתיחה שאינה מנוסח חבד'), false);
assert.match(api.tflPlain(chabadSelichot.join(' ')), /מלך מלא רחמים/);
assert.ok(chabadSelichot.filter(s => /^אבותי כי בטחו/.test(api.tflPlain(s))).length > 1);
assert.equal(chabadSelichot.includes('<small>אבותי:</small>'), false);
assert.equal(api.tflPlain(chabadSelichot[0]).includes('פודה יהוה נפש עבדיו'), false);
const selichotPlain=chabadSelichot.map(api.tflPlain);
assert.equal(selichotPlain.some(s => /^ויאמר דוד אל גד/.test(s)), false);
assert.equal(selichotPlain.some(s => /^שומר ישראל/.test(s)), false);
assert.equal(selichotPlain.some(s => /^אבינו מלכנו אבינו אתה/.test(s)), false);
assert.ok(selichotPlain.some(s => /^רחמנא דעני לעניי ענינא/.test(s)));
assert.ok(chabadSelichot.some(s => /^זכ(?:ו)?ר רחמיך/.test(api.tflPlain(s))));
const chabadFastStarts = new Map([
  ['צום גדליה', /^אשרי יושבי ביתך/],
  ['תענית אסתר', /^קוה קוינו אל יהוה/],
  ['שבעה עשר בתמוז', /^אל תתנו דמי לו/],
]);
for (const [fast, start] of chabadFastStarts) {
  const text = Array.from(api.tflSelichotSegments({he:[]}, {fast}));
  const plain = text.map(api.tflPlain);
  assert.match(api.tflPlain(text[0]), start, fast);
  assert.ok(text.some(s => /^זכ(?:ו)?ר רחמיך/.test(api.tflPlain(s))), fast);
  assert.ok(plain.some(s => /^רחמנא דעני לעניי ענינא/.test(s)), fast);
  assert.equal(plain.some(s => /^ויאמר דוד אל גד/.test(s)), false, fast);
}
const individualSelichot = Array.from(api.tflFilter('Fast Day Selichot', chabadSelichot, asaraBTevet));
const individualSelichotText = api.tflPlain(individualSelichot.join(' '));
assert.equal(individualSelichotText.includes('ביחיד אין אומר זה'), false);
assert.equal(individualSelichotText.includes('ויעבר יהוה על פניו'), false);
assert.match(individualSelichotText, /סלח לנו אבינו כי חטאנו/);

const longAvinuSource = '<small>בתענית ציבור ובעשי״ת אומרים כאן אבינו מלכנו.<br>אָבִינוּ מַלְכֵּנוּ חַדֵּשׁ (<small>בתענית ציבור:</small> בָּרֵךְ) עָלֵינוּ שָׁנָה טוֹבָה:<br><small>בעשרת ימי תשובה:</small><br>אָבִינוּ מַלְכֵּנוּ כָּתְבֵנוּ בְּסֵפֶר חַיִּים טוֹבִים:<br>[<small>בתענית ציבור</small><br><b>אָבִינוּ מַלְכֵּנוּ זָכְרֵנוּ לְחַיִּים טוֹבִים:</b>]<br>אָבִינוּ מַלְכֵּנוּ הַצְמַח לָנוּ יְשׁוּעָה בְקָרוֹב:</small>';
const fastTachnunTail = Array.from(api.tflFilter('Tachnun', [
  longAvinuSource,
  'אָבִינוּ מַלְכֵּנוּ אָבִינוּ אָתָּה: אָבִינוּ מַלְכֵּנוּ רַחֵם עָלֵינוּ:',
  'וַאֲנַחְנוּ לֹא נֵדַע מַה נַּעֲשֶׂה:',
], asaraBTevet));
assert.deepEqual(fastTachnunTail, []);
const longFastAvinu = api.tflFastAvinu({he:[longAvinuSource]}, asaraBTevet);
assert.match(longFastAvinu, /^<small>בתענית ציבור ובעשי״ת[^<]*<\/small><br>/);
assert.equal(/<\/?b>/.test(longFastAvinu), false);
assert.match(api.tflPlain(longFastAvinu), /אבינו מלכנו ברך עלינו שנה טובה/);
assert.match(api.tflPlain(longFastAvinu), /אבינו מלכנו זכרנו לחיים טובים/);
assert.equal(api.tflPlain(longFastAvinu).includes('בעשרת ימי תשובה'), false);
assert.equal(api.tflPlain(longFastAvinu).includes('כתבנו'), false);
const orderedFastSelichot = Array.from(api.tflFilter('Fast Day Selichot',
  api.tflSelichotSegments({he:[]}, asaraBTevet, longFastAvinu), asaraBTevet));
const avinuAt = orderedFastSelichot.findIndex(s => /אבינו מלכנו ברך עלינו שנה טובה/.test(api.tflPlain(s)));
const vaanachnuAt = orderedFastSelichot.findIndex(s => /^ואנחנו לא נדע/.test(api.tflPlain(s)));
const rahamanaAt = orderedFastSelichot.findIndex(s => /^רחמנא דעני לעניי ענינא/.test(api.tflPlain(s)));
assert.ok(avinuAt >= 0);
assert.equal(avinuAt, rahamanaAt + 1);
assert.equal(vaanachnuAt, avinuAt + 1);
assert.equal(api.tflPlain(orderedFastSelichot.join(' ')).includes('אבינו מלכנו אבינו אתה'), false);

const latePzd = Array.from(api.tflFilter('Pesukei Dezimra', [
  'קטע לפני',
  '<small>פותחים:</small> בָּרוּךְ שֶׁאָמַר וְהָיָה הָעוֹלָם',
  'המשך ברכת הפתיחה',
  'מֶלֶךְ מְהֻלָּל בַּתִּשְׁבָּחוֹת',
  'מִזְמוֹר לְתוֹדָה',
  '<small>מסיימים:</small> יִשְׁתַּבַּח שִׁמְךָ לָעַד',
  'המשך ברכת הסיום',
  'מֶלֶךְ אֵל חֵי הָעוֹלָמִים',
  'קטע אחרי',
], afterChatzot));
assert.equal(api.tflPlain(latePzd.join(' ')), 'קטע לפני מזמור לתודה קטע אחרי');

const lateShema = Array.from(api.tflFilter('Blessings of the Shema', [
  'ברכת יוצר אור',
  'סוף הברכה שְׁמַע יִשְׂרָאֵל יְיָ אֱלֹהֵינוּ יְיָ אֶחָד',
  'וְהָיָה אִם שָׁמֹעַ',
  'וַיֹּאמֶר יְיָ אֶל מֹשֶׁה אֱמֶת | וְיַצִּיב וְנָכוֹן',
  'המשך הברכה שאחרי שמע',
], afterChatzot));
const lateShemaText = api.tflPlain(lateShema.join(' '));
assert.match(lateShemaText, /^שמע ישראל .*והיה אם שמע .*ויאמר יי אל משה אמת$/);
assert.equal(/יוצר אור|ויציב|המשך הברכה/.test(lateShemaText), false);
assert.match(api.tflPlain(api.tflFilter('Blessings of the Shema', ['וְהָיָה אִם שָׁמֹעַ'], afterChatzot, 's_vehaya')[0]), /^והיה אם שמע$/);
assert.match(api.tflPlain(api.tflFilter('Blessings of the Shema', ['וַיֹּאמֶר יְיָ אֶל מֹשֶׁה'], afterChatzot, 's_vayomer')[0]), /^ויאמר יי אל משה$/);

const lateKaddish = Array.from(api.tflFilter('Kaveh', [
  '<small>קדיש יתום:</small>',
  'יִתְגַּדַּל וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא',
  'יְהֵא שְׁלָמָא רַבָּא מִן שְׁמַיָּא',
], afterChatzot));
assert.equal(lateKaddish.length, 0);

const yaaleh = api.tflInline('בְּיוֹם <small>בראש חדש:</small> רֹאשׁ הַחֹדֶשׁ הַזֶּה. <small>בחוה״מ פסח:</small> חַג הַמַּצּוֹת הַזֶּה. <small>בחוה״מ סוכות:</small> חַג הַסֻּכּוֹת הַזֶּה. זָכְרֵנוּ יְיָ אֱלֹהֵינוּ בּוֹ לְטוֹבָה. וּפָקְדֵנוּ בוֹ לִבְרָכָה. וְהוֹשִׁיעֵנוּ בוֹ לְחַיִּים טוֹבִים.', rc);
assert.match(api.tflPlain(yaaleh), /ראש החדש הזה\. זכרנו .* ופקדנו .* והושיענו/);
assert.equal(/חג המצות|חג הסכות/.test(api.tflPlain(yaaleh)), false);

storage.setItem('personal-verses-v1', JSON.stringify({names:[{
  name:'יוסף', text:'יִשְׂמַח לֵב מְבַקְשֵׁי יְיָ:', heRef:'תהלים ק״ה:ג׳'
}]}));
const amidahWithVerses = Array.from(api.tflAddNameVerses('The Amidah', [
  'יִהְיוּ לְרָצוֹן אִמְרֵי פִי:',
  'אֱלֹהַי נְצֹר לְשׁוֹנִי מֵרָע. יִהְיוּ לְרָצוֹן אִמְרֵי פִי:'
]));
const amidahText = api.tflPlain(amidahWithVerses.join(' '));
assert.equal((amidahText.match(/יהיו לרצון/g) || []).length, 2);
assert.match(amidahText, /מאור עינים .* מה טבו .* הפסוק האישי .* ישמח לב .* יהיו לרצון/);
storage.removeItem('personal-verses-v1');

const songSource = [
  '<small>בימים שאין אומרים תחנון אין אומרים תפלה לדוד:</small>',
  'תפלה לדוד', 'בית יעקב', 'יהי', 'שיר המעלות', 'שיר של יום',
  '<small>בראשון בשבת:</small> הַיּוֹם יוֹם רִאשׁוֹן בַּשַּׁבָּת',
  'מזמור של יום ראשון',
  '<small>בחמישי בשבת:</small> הַיּוֹם יוֹם חֲמִישִׁי בַּשַּׁבָּת',
  'מזמור של יום חמישי', 'הוֹשִׁיעֵנוּ יי אלהינו',
  '<small>קדיש יתום:</small>', 'יִתְגַּדַּל וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא',
  '<small>בראש חדש אחר שיר של יום אומרים:</small>', 'בָּרְכִי נַפְשִׁי את יי',
  '<small>קדיש יתום:</small>', 'יִתְגַּדַּל וְיִתְקַדַּשׁ שְׁמֵהּ רַבָּא',
];
const song = Array.from(api.tflFilter('Song of the Day', songSource, rc));
assert.equal(song.some(s => /בית יעקב|שיר המעלות/.test(api.tflPlain(s))), false);
assert.match(api.tflPlain(song[0]), /^היום יום חמישי בשבת/);
assert.equal(api.tflPieceSegments('song', song, rc).length, 2);
assert.match(api.tflPlain(api.tflPieceSegments('hoshienu', song, rc)[0]), /^הושיענו /);
assert.match(api.tflPlain(api.tflPieceSegments('barchi', song, rc)[0]), /^ברכי נפשי /);
assert.equal(api.tflPieceSegments('hoshienu', song, rc).some(s => api.tflPublicLabel('Song of the Day', s) === 'קדיש (במנין)'), true);
assert.equal(api.tflPieceSegments('barchi', song, rc).some(s => api.tflPublicLabel('Song of the Day', s) === 'קדיש (במנין)'), true);

const hallel = Array.from(api.tflFilter('Hallel', [
  '<b>הוֹדוּ לַייָ כִּי־טוֹב כִּי לְעוֹלָם חַסְדּוֹ:</b>',
  '<b>יֹאמַר־נָא יִשְׂרָאֵל כִּי לְעוֹלָם חַסְדּוֹ:</b>',
  '<b>יֹאמְרוּ־נָא בֵית־אַהֲרֹן כִּי לְעוֹלָם חַסְדּוֹ:</b>',
  '<b>יֹאמְרוּ־נָא יִרְאֵי יְיָ כִּי לְעוֹלָם חַסְדּוֹ:</b>',
  'אוֹדְךָ כִּי עֲנִיתָנִי: <small>אודך</small> אֶבֶן מָאֲסוּ הַבּוֹנִים: <small>אבן</small> מֵאֵת יְיָ הָיְתָה זֹּאת: <small>מאת</small> זֶה־הַיּוֹם עָשָׂה יְיָ: <small>זה</small>',
  '<b>בָּרוּךְ</b> הַבָּא בְּשֵׁם יְיָ: <small>ברוך</small> אֵל יְיָ וַיָּאֶר לָנוּ: <small>אל יי</small> אֵלִי אַתָּה וְאוֹדֶךָ: <small>אלי אתה</small> הוֹדוּ לַייָ כִּי־טוֹב: <small>הודו ליי</small>',
  'וְאַבְרָהָם זָקֵן בָּא בַּיָּמִים וַייָ בֵּרַךְ אֶת־אַבְרָהָם בַּכֹּל:',
  '<small>ויאמר</small> זבדיה ישמרני ויחייני. <small>כל זה יאמר ג׳ פעמים.</small>',
], rc));
assert.equal(hallel.filter(s => /^הודו ליי כי טוב/.test(api.tflPlain(s))).length, 4);
for (const start of ['אודך כי עניתני', 'אבן מאסו הבונים', 'מאת יי היתה זאת', 'זה היום עשה יי', 'ברוך הבא בשם יי', 'אל יי ויאר לנו', 'אלי אתה ואודך']) {
  assert.equal((api.tflPlain(hallel.join(' ')).match(new RegExp(start, 'g')) || []).length, 2, start);
}
assert.equal((api.tflPlain(hallel.join(' ')).match(/הודו ליי כי טוב/g) || []).length, 6);
assert.equal((api.tflPlain(hallel.join(' ')).match(/ואברהם זקן/g) || []).length, 3);
assert.equal(/<small>\s*(אודך|אבן|מאת|זה|ברוך|אל יי|אלי אתה|הודו ליי)\s*<\/small>/.test(hallel.join(' ')), false);

api.tflSetDone('shacharit', true);
assert.equal(api.tflKindDone('shacharit').f, 1);
assert.equal(api.tflKindDone('shacharit').pieces, 1);
api.tflSetDone('shacharit', false);
assert.equal(api.tflKindDone('shacharit').f, 0);
assert.equal(api.tflKindDone('shacharit').pieces, 0);

const pieceKeys = Array.from(api.tpToday(roshChodeshChanukah), p => p[0]);
assert.deepEqual(
  pieceKeys.slice(pieceKeys.indexOf('s_hallel'), pieceKeys.indexOf('s_zchirot') + 1),
  ['s_hallel', 's_shir', 's_hoshienu', 's_barchi', 's_torah', 's_ashrei', 's_uva',
    's_rt', 's_musaf', 's_kaveh', 's_ein', 's_aleinu', 's_zchirot']
);

console.log('Rosh Chodesh prayer order tests passed');
