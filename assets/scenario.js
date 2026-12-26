/* The demo conversation, using the bot's real message formats (from botas.py).
   LT is the bot's real language; EN is a translation for readers.
   Names and the email thread are made up. Dates and times follow the visitor's own clock. */
(function () {
  const LT_DAY = ['Sk', 'Pr', 'An', 'Tr', 'Kt', 'Pn', 'Št'];            // Date.getDay() order
  const EN_DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const pad = n => String(n).padStart(2, '0');
  const add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const md = d => `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const hm = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

  function make(now) {
    const tomorrow = add(now, 1), yesterday = add(now, -1);
    let toThu = (4 - now.getDay() + 7) % 7 || 7;        // next Thursday, at least next week if it is very close
    if (toThu <= 2) toThu += 7;
    const thu = add(now, toThu);
    const t0 = hm(now), t1 = hm(new Date(now.getTime() + 60000));
    const lt = d => `${LT_DAY[d.getDay()]} ${md(d)}`, en = d => `${EN_DAY[d.getDay()]} ${md(d)}`;

    return [
      { id: 'voice', who: 'me', type: 'voice', dur: '0:16', time: t0 },
      { id: 'heard', who: 'bot', type: 'heard', time: t0,
        pending: { lt: 'Klausau...', en: 'Listening...' },
        label: { lt: 'Išgirdau:', en: 'Heard:' },
        text: {
          lt: 'Rask paskutinį Tomo laišką ir atsakyk jam neformaliai, kad penktadienį tinka. Priminimas kitą ketvirtadienį 9 val. sumokėti už internetą. Ką turiu rytoj kalendoriuje? Rezervuok rytojaus Žalgirio rungtynes per televizorių. Ir paleisk Kietą riešutėlį, kurį vakar rodė TV3.',
          en: 'Find the last email from Tomas and reply informally that Friday works. Reminder next Thursday at 9 to pay for the internet. What\'s on my calendar tomorrow? Book tomorrow\'s Žalgiris game on TV. And play Die Hard, the one TV3 showed yesterday.'
        } },
      { id: 'mail', who: 'bot', time: t0, wait: { lt: 'Galvoju...', en: 'Thinking...' },
        title: { lt: '✉️ Juodraštis', en: '✉️ Draft' },
        meta: { lt: ['Kam: Tomas Petraitis', 'Tema: Re: Susitikimas'], en: ['To: Tomas Petraitis', 'Subject: Re: Meeting'] },
        text: { lt: 'Labas, Tomai,<br>penktadienis man tinka. Iki!', en: 'Hi Tomas,<br>Friday works for me. See you!' },
        note: { lt: 'Taisyti: pasakyk žodžiu (pvz. „trumpiau“, „pridėk, kad…“).', en: 'To edit, just say it (e.g. "shorter", "add that…").' },
        buttons: [[
          { label: { lt: '📤 Siųsti', en: '📤 Send' }, primary: true,
            reply: { lt: '📤 Išsiųsta. Kam: Tomas Petraitis · Tema: Re: Susitikimas', en: '📤 Sent. To: Tomas Petraitis · Subject: Re: Meeting' } },
          { label: { lt: 'Palikti juodraštį', en: 'Keep draft' }, done: { lt: 'Juodraštis paliktas Gmail', en: 'Draft kept in Gmail' } },
          { label: { lt: 'Atšaukti', en: 'Cancel' }, done: { lt: 'Atšaukta', en: 'Cancelled' } }
        ]] },
      { id: 'reminder', who: 'bot', time: t0, wait: { lt: 'Atlieku...', en: 'Working...' },
        text: { lt: `Priminsiu: ${lt(thu)} 09:00 - sumokėti už internetą`, en: `I'll remind you: ${en(thu)} 09:00 - pay for the internet` },
        buttons: [[{ label: { lt: 'Atšaukti', en: 'Cancel' }, done: { lt: 'Priminimas atšauktas', en: 'Reminder cancelled' } }]] },
      { id: 'calendar', who: 'bot', time: t0, wait: { lt: 'Atlieku...', en: 'Working...' },
        title: { lt: 'Kalendorius (rytoj):', en: 'Calendar (tomorrow):' },
        sub: { lt: `${lt(tomorrow)}:`, en: `${en(tomorrow)}:` },
        list: { lt: [['09:30-10:00', 'Skambutis su buhaltere'], ['13:00-14:00', 'Pietūs su Rasa'], ['17:30-18:30', 'Sporto klubas']],
                en: [['09:30-10:00', 'Call with the accountant'], ['13:00-14:00', 'Lunch with Rasa'], ['17:30-18:30', 'Gym']] } },
      { id: 'booking', who: 'bot', time: t1, wait: { lt: 'Atlieku...', en: 'Working...' },
        title: { lt: `Rezervuota: Žalgiris - Real · TV3 · ${lt(tomorrow)} 20:00 · LIVE`, en: `Booked: Žalgiris - Real · TV3 · ${en(tomorrow)} 20:00 · LIVE` },
        text: { lt: 'Likus 5 min. atsiųsiu priminimą (jį galėsi atšaukti), o prasidėjus laidai įjungsiu televizorių.',
                en: 'I\'ll send a reminder 5 minutes before (you can cancel it), and switch the TV on when it starts.' } },
      { id: 'tv', who: 'bot', time: t1, wait: { lt: 'Atlieku...', en: 'Working...' },
        text: { lt: `Paleidau: Kietas riešutėlis · TV3 · ${lt(yesterday)} 21:30-23:50`, en: `Playing: Die Hard · TV3 · ${en(yesterday)} 21:30-23:50` },
        note: { lt: 'GO3 klausia, nuo kurios vietos rodyti.', en: 'GO3 asks where to start.' },
        buttons: [[{ label: { lt: 'Tęsti', en: 'Continue' }, done: { lt: 'Tęsiama', en: 'Continuing' } },
                   { label: { lt: 'Nuo pradžios', en: 'From the start' }, primary: true, done: { lt: 'Rodoma nuo pradžios', en: 'Playing from the start' } }]] },
      { id: 'listask', who: 'me', time: t1,
        text: { lt: 'Į Maximą pridėk tris pakelius pieno, sviesto, svogūnų ir kavos', en: 'Add to Maxima three cartons of milk, butter, onions and coffee' } },
      { id: 'listbot', who: 'bot', time: t1, wait: { lt: 'Galvoju...', en: 'Thinking...' },
        lead: { lt: 'Pridėjau: Pienas 3 pakeliai, Sviestas, Svogūnai, Kava', en: 'Added: Milk 3 cartons, Butter, Onions, Coffee' },
        cart: { lt: '🛒 Maxima (0 iš 4)', en: '🛒 Maxima (0 of 4)' },
        groups: { lt: [['Bakalėja', ['Kava']], ['Pieno produktai ir kiaušiniai', ['Pienas 3 pakeliai', 'Sviestas']], ['Vaisiai ir daržovės', ['Svogūnai']]],
                  en: [['Groceries', ['Coffee']], ['Dairy and eggs', ['Milk 3 cartons', 'Butter']], ['Fruit and vegetables', ['Onions']]] } },
      // the Lists window is open over the chat during this step; the bot's answer appears once something is saved
      { id: 'saved', who: 'bot', time: t1, skip: true, title: { lt: '✅ Išsaugota', en: '✅ Saved' }, text: { lt: '', en: '' } },
      // the reminder set earlier goes off, on its own day
      { id: 'due', who: 'bot', time: '09:00', date: thu, day: { lt: `${lt(thu)}`, en: `${en(thu)}` },
        text: { lt: '⏰ Priminimas: sumokėti už internetą', en: '⏰ Reminder: pay for the internet' },
        buttons: [[{ label: { lt: '✅ Atlikta', en: '✅ Done' }, primary: true, done: { lt: 'Atlikta', en: 'Done' } }],
                  [{ label: { lt: '10 min', en: '10 min' }, snooze: 10 }, { label: { lt: '30 min', en: '30 min' }, snooze: 30 }, { label: { lt: '1 val', en: '1 h' }, snooze: 60 }]] }
    ];
  }

  window.SCENARIO = make(new Date());
})();
