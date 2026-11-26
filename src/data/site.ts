// Facts for the homepage. Source: veon/client.json (fact ids in comments). Nothing here is invented.

export const contacts = {
  // company.contacts.phones (B-F003)
  owner: { name: "Костянтин", role: "власник", display: "050 588 21 66", full: "+38 050 588 21 66", tel: "tel:+380505882166" },
  sales: { name: "Антон", role: "менеджер з продажу", display: "093 782 38 95", full: "+38 093 782 38 95", tel: "tel:+380937823895" },
  // company.contacts.messengers — Viber on the owner's number only (B-I001)
  viber: "viber://chat?number=%2B380505882166",
  telegram: "https://t.me/Ekloftcomua",
  email: "info@ekloft.com.ua",
  // company.contacts.addresses, B-F010
  address: { city: "Дніпро", street: "просп. Свободи, 93", postal: "Дніпро, просп. Свободи, 93" },
  hours: [
    { days: "Пн–Сб", time: "10:00–19:00" },
    { days: "Нд", time: "вихідний" },
  ],
  map: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Дніпро, проспект Свободи, 93"),
} as const;

export type Category = {
  key: string;
  title: string;
  count: number;
  from: number;
  /** grid span at desktop (12 columns) */
  span: 4 | 5 | 6 | 7;
  photo?: "tables" | "sofas" | "barstools";
  alt?: string;
  /** typographic tile: big measured value and its size-line label */
  measure?: string;
  measureLabel?: string;
  note?: string;
};

// products_services, B-F006: 162 items in 7 non-empty categories. Tile area follows the range (concept.md §5).
export const categories: Category[] = [
  { key: "supports", title: "Опори для столів", count: 48, from: 903, span: 6, measure: "40×20 50×25 60×30 80×40", measureLabel: "профіль труби, мм", note: "Ніжки й каркаси під вашу стільницю" },
  { key: "tables", title: "Столи", count: 54, from: 1538, span: 6, photo: "tables", note: "Від 1 538 до 9 100 ₴ за базову модель", alt: "Круглі столи з деревом і епоксидною смолою в шоурумі Ekloft" },
  { key: "bases", title: "Підстілля", count: 18, from: 2225, span: 5, measure: "±2 мм", measureLabel: "допуск під вашу стільницю", note: "Основа стола під вашу стільницю" },
  { key: "sofas", title: "Дивани", count: 23, from: 6990, span: 7, photo: "sofas", note: "Від 6 990 до 63 000 ₴ за базову модель", alt: "Диван на металевому каркасі в шоурумі Ekloft" },
  { key: "stoves", title: "Печі-буржуйки", count: 6, from: 4500, span: 4, measure: "30 м²", measureLabel: "обігрів, стінка 3–4 мм", note: "Обігрів до 30 м², стінка 3–4 мм" },
  { key: "bar", title: "Барні стільці", count: 5, from: 3700, span: 4, photo: "barstools", alt: "Барні стільці на металевих ніжках у шоурумі Ekloft", note: "На металевих ніжках, м'яке або жорстке сидіння" },
  { key: "bbq", title: "Мангали", count: 8, from: 2200, span: 4, measure: "8 моделей", measureLabel: "разом із дровником", note: "Мангали й дровник" },
];

export const price = (n: number) => n.toLocaleString("uk-UA").replace(/\s/g, "\u00A0") + "\u00A0₴";

export const positions = (n: number) => {
  const m10 = n % 10, m100 = n % 100;
  const word = m10 === 1 && m100 !== 11 ? "позиція" : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? "позиції" : "позицій";
  return `${n}\u00A0${word}`;
};
