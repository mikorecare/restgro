import Image from "next/image";
import { MarketingSections } from "@/components/layout/Marketing";
import { TeamCarousel } from "./TeamCarousel";

const milestones = [
  ["35+", "Years of Experience"],
  ["100+", "Projects Completed"],
  ["300+", "Products Sold"],
  ["98%", "Happy Clients"],
] as const;

const values = [
  ["R", "Resourcefulness", "Delivering value through high-quality new, used, and reconditioned equipment."],
  ["E", "Excellence", "Executing superior projects backed by 35 years of proven construction expertise."],
  ["S", "Service", "Personalized solutions informed by 25 years of culinary experience."],
  ["T", "Teamwork", "Close collaboration to build seamless, high-impact spaces."],
  ["G", "Growth", "Continuous improvement and expanding to support client success."],
  ["R", "Responsibility", "Acting with integrity, accountability, and sustainability."],
  ["O", "Originality", "Creating distinctive spaces that set RestGro and our clients apart."],
] as const;

export function About() {
  return (
    <main className="rg-about">
      <section className="rg-about-hero">
        <h1>About Rest<span>Gro</span></h1>
        <p>Pioneering Excellence in Commercial Kitchen Solutions since 1991.</p>
      </section>
      <section className="rg-about-stats" aria-label="RestGro in numbers">
        <dl>{milestones.map(([number, label]) => (
          <div key={label}><dt>{label}</dt><dd>{number}</dd></div>
        ))}</dl>
      </section>
      <section className="rg-about-who">
        <div className="rg-wrap">
          <div className="rg-who-photo">
            <Image src="/assets/3ec8436f56a010-about-us-1st-section-image.webp" width={402} height={402} alt="RestGro's planning team reviewing construction drawings" />
          </div>
          <div className="rg-who-copy">
            <h2>Who We Are</h2>
            <p>RestGro is a leading <strong>Restaurant</strong>, <strong>Grocery</strong>, and <strong>Convenience Equipment</strong> Company headquartered in Moultrie, Georgia, serving clients nationwide. With <strong>35 years of construction expertise and 25 years of culinary experience</strong>, we specialize in designing efficient, sustainable, and easy-to-clean spaces while supplying high-quality new, used, and reconditioned equipment.</p>
            <p>We partner with a diverse range of businesses—including <strong>restaurants</strong> (from fast casual and fine dining to food trucks and ghost kitchens), <strong>grocery stores</strong> (supermarkets, delis, and specialty markets), and <strong>convenience stores</strong>—to deliver cost-effective solutions that prioritize savings, employee retention, operational efficiency, and scalability for future growth or franchising.</p>
          </div>
        </div>
      </section>
      <section className="rg-about-purpose">
        <div className="rg-wrap">
          <article>
            <div><h2>Our Mission</h2><Image src="/assets/fb8e1aed15b805-mission.webp" alt="" width={54} height={54} /></div>
            <p>To design and equip <strong>restaurant, grocery,</strong> and <strong>convenience</strong> spaces across the United States with innovative, cost-effective solutions using high-quality <strong>new, used,</strong> and <strong>reconditioned</strong> equipment.</p>
          </article>
          <article>
            <div><h2>Our Vision</h2><Image src="/assets/fc4f029f56ba02-vision.webp" alt="" width={54} height={54} /></div>
            <p>To become the leading <strong>Restaurant, Grocery,</strong> and <strong>Convenience Equipment</strong> Company in the United States, recognized for our deep expertise, resourceful solutions, scalable franchise support, and ability to create distinctive, highly efficient spaces that help clients stand out and succeed.</p>
          </article>
        </div>
      </section>
      <section className="rg-about-team">
        <h2>The Rest<span>Gro</span> Team</h2>
        <p className="rg-intro">A dedicated collective of designers, equipment specialists, and consultants committed to your success.</p>
        <TeamCarousel />
      </section>
      <section className="rg-about-values">
        <h2>Our Core Values</h2>
        <div className="rg-wrap">
          {values.map(([letter, title, copy]) => (
            <article key={title}>
              <div className="rg-value-letter" aria-hidden="true">{letter}</div>
              <h3>{title}</h3><p>{copy}</p>
            </article>
          ))}
        </div>
      </section>
      <MarketingSections />
    </main>
  );
}
