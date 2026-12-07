import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { homeLocales } from "@/content/homeCopy";
import { GUEST_REVIEWS, REVIEWS_URL, REVIEW_RATINGS, reviewCopy } from "@/content/guestReviews";

const AUTOPLAY_MS = 6000;

function Stars({ value, size = 15 }: { value: number; size?: number }) {
  return (
    <span className="rtr-review-stars" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((index) => <Star key={index} size={size} className={index <= value ? "is-on" : undefined} aria-hidden />)}
    </span>
  );
}

/** Home page section: highlighted guest reviews in a swipeable carousel beside the overall ratings. */
export function GuestReviews() {
  const { language } = useLanguage();
  const copy = reviewCopy[language];
  const [emblaRef, embla] = useEmblaCarousel({ loop: true, align: "start", duration: 30 });
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);

  const onSelect = useCallback(() => { if (embla) setSelected(embla.selectedScrollSnap()); }, [embla]);
  useEffect(() => {
    if (!embla) return;
    onSelect();
    embla.on("select", onSelect);
    embla.on("pointerDown", () => setPaused(true));
    return () => { embla.off("select", onSelect); };
  }, [embla, onSelect]);
  useEffect(() => {
    if (!embla || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => embla.scrollNext(), AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [embla, paused]);

  const month = (value: string) => {
    const [year, monthIndex] = value.split("-").map(Number);
    return new Date(year, monthIndex - 1, 1).toLocaleDateString(homeLocales[language], { month: "short", year: "numeric" });
  };

  return (
    <section className="rtr-reviews rtr-section" aria-labelledby="reviews-title" data-reveal>
      <div className="rtr-reviews-head">
        <h2 id="reviews-title">{copy.title}</h2>
        <div className="rtr-review-ratings">
          {REVIEW_RATINGS.map((item) => (
            <a key={item.source} href={item.url} target="_blank" rel="noreferrer" className="rtr-review-rating">
              <strong>{item.rating}</strong>
              <span>
                <Stars value={5} size={13} />
                <small>{item.source}</small>
              </span>
            </a>
          ))}
        </div>
      </div>

      <div className="rtr-reviews-carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)}>
        <div className="rtr-reviews-viewport" ref={emblaRef}>
          <div className="rtr-reviews-track">
            {GUEST_REVIEWS.map((review, index) => (
              <figure
                key={review.name}
                className="rtr-review-card"
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} / ${GUEST_REVIEWS.length}`}
              >
                <span className="rtr-review-mark" aria-hidden>“</span>
                <Stars value={review.stars} />
                <blockquote lang="en">{review.quote}</blockquote>
                <figcaption>
                  <span className="rtr-review-avatar" aria-hidden>{review.name.charAt(0)}</span>
                  <span>
                    <strong>{review.name}</strong>
                    <small>{review.source} · {month(review.month)}</small>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
        <div className="rtr-reviews-controls">
          <div className="rtr-reviews-dots">
            {GUEST_REVIEWS.map((review, index) => (
              <button
                key={review.name}
                type="button"
                className={index === selected ? "is-active" : undefined}
                aria-label={`${copy.slide} ${index + 1}`}
                aria-current={index === selected}
                onClick={() => embla?.scrollTo(index)}
              />
            ))}
          </div>
          <div className="rtr-reviews-arrows">
            <button type="button" aria-label={copy.previous} onClick={() => embla?.scrollPrev()}><ChevronLeft size={20} /></button>
            <button type="button" aria-label={copy.next} onClick={() => embla?.scrollNext()}><ChevronRight size={20} /></button>
          </div>
        </div>
        <a href={REVIEWS_URL} target="_blank" rel="noreferrer" className="rtr-text-link rtr-reviews-cta">
          {copy.cta}
          <ArrowUpRight size={17} />
        </a>
      </div>
    </section>
  );
}
