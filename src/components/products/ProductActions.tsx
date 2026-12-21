import { Icon } from "@/components/layout/icons";
import type { MouseEventHandler } from "react";

type Props = {
  name: string;
  onPreview: MouseEventHandler<HTMLButtonElement>;
};

export function ProductActions({ name, onPreview }: Props) {
  return (
    <div className="rg-card-actions">
      <button type="button" aria-label={`Preview ${name}`} onClick={onPreview}>
        <Icon name="search" /> Quick view
      </button>
      <a href={`/contact-us/?product=${encodeURIComponent(name)}`}
        aria-label={`Inquire about ${name}`} title="Inquire about this product">
        <Icon name="bag" />
      </a>
    </div>
  );
}
