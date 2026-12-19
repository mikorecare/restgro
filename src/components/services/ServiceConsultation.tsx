import { Reveal } from "./Reveal";
import type { Section } from "@/lib/content";
import { heading, cards, heroImages } from "./service.utils";
import { Accent, Copy, Photos } from "./ServiceContent";
import styles from "./service.module.css";
import { Icon } from "@/components/layout/shared";
import { BookingCalendar } from "./BookingCalendar";
export function ServiceConsultation({ consultation, pageId }: {
    consultation: Section | undefined;
    pageId: string;
}) {
    const consultationItems = consultation?.items ?? [];
    const equipmentPage = pageId === "services_equipment-estimate-quotation";
    const stepIndex = consultationItems.findIndex(i => i.type === "h2" && "text" in i && /how it works/i.test(i.text));
    const phonePage = pageId === "services_phone-consultation";
    const phoneSteps = ["Book a Call: Choose your preferred time slot.", "Tell Us Your Needs: Share a few details about your project.", "Get Expert Guidance: Speak directly with our specialists.", "Next Steps: Whether you need a food service plan, equipment, or full project support, we’ll guide you."];
    return <section className={`${styles.consult} ${styles.wrap}`}><Reveal direction="fade"><h2><Accent text={phonePage ? "Why Book a Consultation?" : heading(consultation) || "Book a Consultation"}/></h2></Reveal><div className={styles.columns}><Reveal direction="left" className={styles.details}>{phonePage ? <><ul>{["Save Time: Get answers fast without endless research.", "Save Money: Learn how to optimize layouts & purchases.", "Plan Better: Align ideas with proven industry standards.", "Confidence: Move forward backed by expert guidance."].map((v, n) => <li key={v}><Icon name={n === 0 ? "time" : n === 1 ? "bag" : n === 2 ? "page" : "user"}/>{v}</li>)}</ul><h3>How It Works?</h3><ol>{phoneSteps.map(v => <li key={v}>{v}</li>)}</ol><Photos items={consultationItems}/></> : equipmentPage ? <><ul className={styles.checklist}>{consultationItems.slice(1, stepIndex < 0 ? undefined : stepIndex).map((i, n) => i.type === "p" ? <li key={n}>{i.text}</li> : null)}</ul><h3>How It Works?</h3><ol className={styles.equipmentSteps}>{consultationItems.slice(stepIndex + 1).map((i, n) => i.type === "p" ? <li key={n}>{i.text.replace(/^\d+\.\s*/, "")}</li> : null)}</ol><Photos items={consultationItems}/></> : <><Copy items={consultationItems.slice(1)}/><Photos items={consultationItems}/></>}</Reveal><Reveal direction="right"><BookingCalendar /></Reveal></div></section>;
}
