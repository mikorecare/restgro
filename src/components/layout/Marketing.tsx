import { useId, type ReactNode } from "react";
import { Icon } from "./shared";

export function Newsletter() {
  const emailId = useId();
  const endpoint = process.env.NEXT_PUBLIC_NEWSLETTER_URL;
  return (
    <section className="rg-news rg-wide">
      <div>
        <h2>
          Subscribe to <span>Our Newsletter</span>
        </h2>
        <p>
          Get updates to our latest products, exclusive industry insights, and
          special offers delivered straight to your inbox.
        </p>
      </div>
      <form
        method="post"
        action={endpoint || "mailto:sales@restgro.com"}
        data-mail={endpoint ? "post" : "email"}
        style={{padding: "14px"}}
      >
        <label htmlFor={emailId}>Email *</label>
        <div>
          <Icon name="mail" />
          <input
            type="email"
            name="email"
            id={emailId}
            required
            placeholder="Email"
            autoComplete="email"
          />
        </div>
        <button type="submit">
          {endpoint ? "Submit" : "Request by email"}
        </button>
        <output aria-live="polite" />
      </form>
    </section>
  );
}

export function DreamCTA() {
  return (
    <section className="rg-dream">
      <h2>Ready to Build Your Dream Kitchen?</h2>
      <p className="rg-intro">
        Whether you need affordable equipment or a full food service plan,
        RestGro is here to guide you every step of the way. Let’s bring your
        restaurant or grocery store project to life.
      </p>
      <a className="rg-btn orange" href="/contact-us/">
        Get Started
      </a>
    </section>
  );
}

export function MarketingSections({
  wrapNewsletter,
  wrapCTA,
}: {
  wrapNewsletter?: (content: ReactNode) => ReactNode;
  wrapCTA?: (content: ReactNode) => ReactNode;
} = {}) {
  const newsletter = <Newsletter />;
  const cta = <DreamCTA />;
  return (
    <>
      {wrapNewsletter ? wrapNewsletter(newsletter) : newsletter}
      {wrapCTA ? wrapCTA(cta) : cta}
    </>
  );
}
