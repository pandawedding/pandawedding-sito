import { localePath, ui, type Lang } from '../i18n';

export const site = {
  name: 'PandA Wedding',
  // Online su www.pandawedding.it dal 30/11/2026: indicizzabile.
  // (false = noindex su tutte le pagine, solo per versioni di prova)
  indexable: true,
  email: 'info@pandawedding.it',
  whatsapp: 'https://wa.me/393489538074',
  phone: '+393489538074',
  // Profili ufficiali per i dati strutturati (sameAs): Google li usa per collegare il marchio.
  // La scheda Google è indicata con il suo cid, che non cambia se la scheda viene rinominata.
  sameAs: [
    'https://www.instagram.com/pandawedding.it/',
    'https://www.facebook.com/pandawedding.it/',
    'https://www.google.com/maps?cid=9237137871559539837',
  ] as string[],
  company: {
    name: 'Panda Bros. Productions di Molinaroli Alberto',
    street: 'Via Pontesello 9',
    city: '37030 Colognola ai Colli (VR)',
    postalCode: '37030',
    locality: 'Colognola ai Colli',
    region: 'VR',
    // P.IVA confermata dal proprietario il 03/11/2026
    vat: '04207220239' as string | null,
  },
};

// Landing unica: il menu punta alle sezioni (ordine della pagina), nella lingua della pagina
export const navFor = (lang: Lang) => {
  const labels = ui[lang].nav;
  return [
    { label: labels.films, href: localePath(lang, '/#films') },
    { label: labels.portfolio, href: localePath(lang, '/#portfolio') },
    { label: labels.diaries, href: localePath(lang, '/#real-weddings') },
    { label: labels.about, href: localePath(lang, '/#about') },
    { label: labels.contact, href: localePath(lang, '/#contatti') },
  ];
};
