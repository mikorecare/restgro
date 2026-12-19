import Image from "next/image";
import site from "@/content/site.json";
import { destination } from "@/config/site";
import { asset, phone, commerce, shop, account, Icon } from "./shared";
import { serviceIcons } from "./service-icons";
import { ActiveLink } from "./ActiveLink";
import { ServicesMegaMenu } from "./ServicesMegaMenu";

function Social() {
  return (
    <div className="rg-social">
      {site.social.map((item, i) => (
        <a href={item.href} key={item.href}>
          <Image
            src={`/restgro/social${i}.webp`}
            width={30}
            height={30}
            alt={item.text}
          />
        </a>
      ))}
    </div>
  );
}

const menuIcons = [
  "home",
  "user",
  "service",
  "bag",
  "page",
  "page",
  "phone",
] as const;

function Menu({
  footer = false,
  desktop = false,
}: {
  footer?: boolean;
  desktop?: boolean;
}) {
  return (
    <nav
      aria-label={footer ? "Footer" : "Main"}
      className={footer ? "rg-menu-foot" : "rg-menu"}
    >
      {site.nav.map((l, i) => {
        const isServices = l.text === "Services";
        const href = l.text === "Products" ? "/shop/" : l.href;

        return (
          <div key={l.text}>
            {footer && <Icon name={menuIcons[i] ?? "page"} />}

            {isServices ? (
              desktop || footer ? (
                <ServicesMegaMenu
                  href="/services/"
                  mascot={asset(site.mascot.src, "/restgro/coolio.webp")}
                  links={site.services.map((link, index) => ({
                    ...link,
                    icon: asset(
                      `/assets/${serviceIcons[index]}.webp`,
                      `/restgro/service${index}.webp`,
                    ),
                  }))}
                />
              ) : (
                <details className="rg-mobile-services">
                  <summary>
                    Services <span aria-hidden="true">▾</span>
                  </summary>

                  <div>
                    {site.services.map((service) => (
                      <ActiveLink key={service.href} href={service.href}>
                        {service.text}
                      </ActiveLink>
                    ))}
                  </div>
                </details>
              )
            ) : (
              <ActiveLink href={href}>{l.text}</ActiveLink>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function Header() {
  return (
    <>
      <div className="rg-strip">
        <div className="rg-wrap">
          <Social />

          <div className="rg-welcome">
            Welcome to{" "}
            <Image
              alt="RestGro"
              src="/restgro/welcome.webp"
              width={74}
              height={34}
            />
          </div>

          <div className="rg-account">
            {site.account.slice(0, 2).map((x, i) => (
              <a key={x.text} href={account}>
                <Icon name={i ? "user" : "lock"} />
                {x.text}
              </a>
            ))}
          </div>
        </div>
      </div>

      <header className="rg-bar">
        <div className="rg-wrap">
          <a href="/" className="rg-logo">
            <Image
              src={asset(site.logo.src, "/restgro/horizontal.webp")}
              width={178}
              height={49}
              alt="RestGro home"
              loading="eager"
            />
          </a>

          <Menu desktop />

          <details className="rg-mobile">
            <summary aria-label="Navigation menu">☰</summary>
            <Menu />
          </details>

          <a className="rg-phone" href={phone} aria-label={site.phone.text}>
            <Icon name="phone" />
            <span>{site.phone.text}</span>
          </a>
        </div>
      </header>
    </>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="rg-foot">
        <div className="rg-wide">
          <div>
            <a href="/">
              <Image
                width={235}
                height={228}
                alt="RestGro home"
                src={asset(
                  "/assets/451c6b7a61c67a-restgro-logo-revised-1024x851.webp",
                  "/restgro/vertical.webp",
                )}
              />
            </a>

            <Social />
          </div>

          <div>
            <h3>Links</h3>

            <a href="/apply-influencer-program/">
              <Icon name="user" />
              Apply Influencer Program
            </a>

            <a href="/we-buy-equipment/">
              <Icon name="service" />
              We Buy Equipment
            </a>

            <h3>Payments</h3>

            <Image
              src={asset(
                "/assets/5c45132667dd11-PAYMENTS-1-300x141.webp",
                "/restgro/payments.webp",
              )}
              alt="Visa, Discover, American Express, Mastercard, PayPal and Google Pay"
              width={320}
              height={125}
            />
          </div>

          <div>
            <h3>Menu</h3>
            <Menu footer />
          </div>

          <div>
            <h3>Help</h3>

            <strong>RestGro</strong>

            <p>Commercial Kitchen Equipment, Supplies &amp; Consulting</p>

            <a href="https://maps.app.goo.gl/mYkc7pkQaepvT4vk9">
              <Icon name="pin" />
              Address: 151 Hiers Ave, Moultrie, GA 31788
            </a>

            <a href="tel:+12292228997">
              <Icon name="phone" />
              Phone: (229) 222-8997
            </a>

            <a href="mailto:sales@restgro.com">
              <Icon name="mail" />
              Email: sales@restgro.com
            </a>

            <p>
              <Icon name="time" />
              Business Hours: Mon–Fri, 8AM–5PM EST
            </p>
          </div>
        </div>
      </div>

      <nav className="rg-policies" aria-label="Policies">
        {site.footer
          .filter((x) => /policy|terms-and-condition/.test(x.href))
          .map((l) => (
            <a key={l.href} href={l.href}>
              {l.text}
            </a>
          ))}
      </nav>
    </footer>
  );
}

export function FloatingLinks() {
  return (
    <>
      <a
        className="rg-cart"
        href={commerce ? destination("commerce:/cart/") : "/shop/"}
        aria-label={
          commerce ? "Open shopping cart" : "Browse featured equipment"
        }
      >
        <Icon name="cart" />
      </a>

      <aside className="rg-cookie" aria-label="Cookie notice">
        We use cookies to ensure that we give you the best experience on our
        website. If you continue to use this site we will assume that you are
        happy with it.
        <button>Accept</button>
      </aside>

      <a className="rg-call" href={phone}>
        <span>
          <Icon name="phone" />
          {site.call}
        </span>

        <Image width={60} height={60} alt="" src="/restgro/call.webp" />
      </a>
    </>
  );
}
