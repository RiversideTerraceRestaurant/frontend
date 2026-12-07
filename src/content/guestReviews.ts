import type { Language } from "@/contexts/LanguageContext";

/**
 * Highlighted guest reviews from the restaurant's Google listing (excerpts quoted as written; the
 * reviews themselves stay in the guests' own language). Replace or extend freely.
 */
export interface GuestReview {
  name: string;
  stars: number;
  quote: string;
  /** ISO month of the review, shown as "May 2026". */
  month: string;
  source: "Google";
}

export const GUEST_REVIEWS: GuestReview[] = [
  { name: "Tereh G", stars: 5, quote: "We had a wonderful dining experience at Riverside Terrace Restaurant.", month: "2026-05", source: "Google" },
  { name: "Raghib A", stars: 5, quote: "I had such an amazing time at this Italian restaurant near Dragon Bridge.", month: "2025-11", source: "Google" },
  { name: "Victorina H", stars: 5, quote: "I liked having different seating options, especially the open rooftop terrace", month: "2026-06", source: "Google" },
  { name: "Ellanah B", stars: 5, quote: "Our food did take an hour to come out, however, it was worth it!!", month: "2026-06", source: "Google" },
];

/** Ratings shown beside the carousel. */
export const REVIEW_RATINGS = [
  { source: "Google", rating: "4.9", url: "https://www.google.com/maps/search/?api=1&query=Riverside+Terrace+Restaurant+493+Tran+Hung+Dao+Da+Nang" },
  { source: "Tripadvisor", rating: "5.0", url: "https://www.tripadvisor.com/Restaurant_Review-g298085-d27732890-Reviews-Riverside_Terrace_Restaurant-Da_Nang.html" },
];

export const REVIEWS_URL = REVIEW_RATINGS[0].url;

type ReviewCopy = { intro: string; title: string; cta: string; previous: string; next: string; slide: string };

export const reviewCopy: Record<Language, ReviewCopy> = {
  en: { intro: "What our guests say", title: "Loved by the river", cta: "Read all reviews on Google", previous: "Previous review", next: "Next review", slide: "Go to review" },
  vi: { intro: "Khách nói gì về chúng tôi", title: "Được yêu mến bên dòng sông", cta: "Xem tất cả đánh giá trên Google", previous: "Đánh giá trước", next: "Đánh giá sau", slide: "Xem đánh giá" },
  ko: { intro: "고객 후기", title: "강변에서 사랑받는 곳", cta: "Google에서 모든 리뷰 보기", previous: "이전 리뷰", next: "다음 리뷰", slide: "리뷰로 이동" },
  ja: { intro: "お客様の声", title: "川辺で愛されるレストラン", cta: "Googleですべてのレビューを見る", previous: "前のレビュー", next: "次のレビュー", slide: "レビューへ移動" },
  cn: { intro: "宾客评价", title: "河畔深受喜爱", cta: "在 Google 查看全部评价", previous: "上一条评价", next: "下一条评价", slide: "查看评价" },
  ru: { intro: "Что говорят гости", title: "Любимое место у реки", cta: "Все отзывы в Google", previous: "Предыдущий отзыв", next: "Следующий отзыв", slide: "Перейти к отзыву" },
  kz: { intro: "Қонақтар пікірі", title: "Өзен жағасындағы сүйікті орын", cta: "Барлық пікірлер Google-да", previous: "Алдыңғы пікір", next: "Келесі пікір", slide: "Пікірге өту" },
  es: { intro: "Lo que dicen nuestros clientes", title: "Querido junto al río", cta: "Ver todas las reseñas en Google", previous: "Reseña anterior", next: "Reseña siguiente", slide: "Ir a la reseña" },
  fr: { intro: "Ce que disent nos clients", title: "Adoré au bord de la rivière", cta: "Voir tous les avis sur Google", previous: "Avis précédent", next: "Avis suivant", slide: "Aller à l'avis" },
  it: { intro: "Cosa dicono i nostri ospiti", title: "Amato sul fiume", cta: "Leggi tutte le recensioni su Google", previous: "Recensione precedente", next: "Recensione successiva", slide: "Vai alla recensione" },
  th: { intro: "เสียงจากแขกของเรา", title: "ร้านโปรดริมแม่น้ำ", cta: "อ่านรีวิวทั้งหมดบน Google", previous: "รีวิวก่อนหน้า", next: "รีวิวถัดไป", slide: "ไปที่รีวิว" },
  ms: { intro: "Kata tetamu kami", title: "Disayangi di tepi sungai", cta: "Baca semua ulasan di Google", previous: "Ulasan sebelumnya", next: "Ulasan seterusnya", slide: "Pergi ke ulasan" },
  id: { intro: "Kata tamu kami", title: "Dicintai di tepi sungai", cta: "Baca semua ulasan di Google", previous: "Ulasan sebelumnya", next: "Ulasan berikutnya", slide: "Lihat ulasan" },
};
