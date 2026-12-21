import Image from "next/image";
import type { Site, Section } from "@/lib/content";
import { destination } from "@/config/site";
import { ContactForm, Carousel } from "./client";
import { LiveFAQs } from "@/components/data/LiveFAQs";
function Blocks({ section }: { section: Section }) {
  return section.items.map((item, i) => {
    const key = section.id + i;
    if (item.type === "image") {
      const photo = (
        <Image
          src={item.image.src}
          alt={item.image.alt}
          width={640}
          height={420}
        />
      );
      return item.href ? (
        <a key={key} href={destination(item.href)}>
          {photo}
        </a>
      ) : (
        <div key={key}>{photo}</div>
      );
    }
    if (item.type === "link")
      return (
        <a
          key={key}
          className={section.type === "hero" ? "cta" : "text-link font-bold"}
          href={destination(item.href)}
        >
          {item.text}
        </a>
      );
    if (item.type === "faq")
      return (
        <details key={key}>
          <summary>{item.text}</summary>
          <p>{item.answer}</p>
        </details>
      );
    const Tag = item.type;
    return <Tag key={key}>{item.text}</Tag>;
  });
}
function Hero({ section }: { section: Section }) {
  return (
    <section className="hero">
      <Blocks section={section} />
    </section>
  );
}
function Gallery({ section }: { section: Section }) {
  return (
    <section className="gallery">
      {(() => {
        const start = section.items.findIndex((i) => i.type === "image");
        const groups: Section["items"][] = [];
        for (const item of section.items.slice(start)) {
          if (item.type === "image" || !groups.length) groups.push([]);
          groups[groups.length - 1].push(item);
        }
        return (
          <>
            <Blocks
              section={{ ...section, items: section.items.slice(0, start) }}
            />
            <div className="gridCards">
              {groups.map((items, i) => (
                <article key={i}>
                  <Blocks section={{ ...section, items }} />
                </article>
              ))}
            </div>
          </>
        );
      })()}
    </section>
  );
}
function Content({ section }: { section: Section }) {
  return (
    <section>
      <Blocks section={section} />
    </section>
  );
}

function Partners({ section }: { section: Section }) {
  return (
    <section className="partners">
      <Blocks section={section} />
    </section>
  );
}
function Business({ section }: { section: Section }) {
  return (
    <section className="flex flex-wrap justify-around text-xl">
      <Blocks section={section} />
    </section>
  );
}
function Testimonials({ section }: { section: Section }) {
  const [heading, ...items] = section.items;
  return (
    <section className="reviews">
      <Blocks section={{ ...section, items: [heading] }} />
      <Carousel>
        {Array.from({ length: Math.ceil(items.length / 5) }, (_, i) => (
          <article key={i}>
            <Blocks
              section={{ ...section, items: items.slice(i * 5, i * 5 + 5) }}
            />
          </article>
        ))}
      </Carousel>
    </section>
  );
}
const registry = {
  hero: Hero,
  gallery: Gallery,
  content: Content,
  partners: Partners,
  business: Business,
  testimonials: Testimonials,
};

export function Sections({
  sections,
  site,
  contact,
  pageKey,
}: {
  sections: Section[];
  site: Site;
  contact: boolean;
  pageKey?: string;
}) {
  return (
    <main className="rg-legacy-content">
      {sections.map((section, i) => {
        const Component = registry[section.type];
        return (
          <div key={section.id}>
            {pageKey && section.items.some(item=>item.type==="faq") ? <section><LiveFAQs pageKey={pageKey}/></section> : <Component section={section} />}
            {contact && i === 0 && (
              <section>
                <ContactForm fields={site.fields} phone={site.phone} />
              </section>
            )}
          </div>
        );
      })}
    </main>
  );
}
