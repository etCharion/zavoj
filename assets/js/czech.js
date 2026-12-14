/* ZÁVOJ — situace v ČR.
   Dřív si třída psala vlastní ústavu. Teď aplikace vychází z toho, co v Česku
   opravdu platí: postava se narodí do českých podmínek a na kartě „V ČR“ se
   dozví, jaké šance z toho pro ni plynou. Tohle je podklad pro tu kartu. */
(function (root) {
  'use strict';
  var Z = root.ZAVOJ = root.ZAVOJ || {};

  Z.czech = {
    headline: 'Tato pravidla platí pro všechny stejně',
    lead: 'Postava si je nevybírá — narodí se do nich. Přesto každá dopadne jinak, ' +
      'protože start není stejný.',
    facts: [
      {
        icon: 'heart',
        name: 'Zdravotnictví',
        text: 'Veřejné pojištění pro všechny. Nadstandard a část péče nad rámec se platí.',
        src: 'MZ ČR'
      },
      {
        icon: 'edu',
        name: 'Školství',
        text: 'Veřejné školy zdarma včetně vysokých. VŠ má 18,7 % lidí nad 15 let.',
        src: 'SLDB 2021'
      },
      {
        icon: 'coin',
        name: 'Daně',
        text: 'Z příjmu 15 %, nad trojnásobek průměrné mzdy 23 %.',
        src: 'zákon o daních z příjmů'
      },
      {
        icon: 'shield',
        name: 'Sociální síť',
        text: 'Dávky, příspěvek na bydlení, existenční minimum. Ohroženo chudobou je 9,5 % populace, u dětí kolem 15 %.',
        src: 'ČSÚ, MPSV'
      },
      {
        icon: 'passport',
        name: 'Migrace',
        text: 'Cizinci tvoří 10 % populace. Pobyt upravují víza, povolení a kvóty.',
        src: 'ČSÚ 2024'
      },
      {
        icon: 'scale',
        name: 'Antidiskriminace',
        text: 'Antidiskriminační zákon (2009) a Listina základních práv. Vymáhání je pomalé.',
        src: '198/2009 Sb.'
      },
      {
        icon: 'crown',
        name: 'Dědictví',
        text: 'Dědická daň zrušena 2014, daň z nabytí nemovitosti 2020. Majetek přechází bez daně.',
        src: 'zákony 2013 a 2020'
      }
    ],
    note: 'Čísla jsou model, ne předpověď. Vycházejí z českých statistik a z toho, ' +
      'jak spolu jednotlivé výhody a nevýhody souvisí.'
  };
})(typeof window !== 'undefined' ? window : globalThis);
