"use client";
import { TruckLoader, type TruckVariant } from "@/components/ui/TruckLoader";
import styles from "@/components/ui/TruckLoader.module.css";

type Props = {
  status: "loading" | "error" | "empty";
  retry: () => void;
  label: string;
  variant?: TruckVariant;
  grid?: "home" | "shop";
};

export function DataStatus({ status, retry, label, variant, grid }: Props) {
  if (status === "loading") {
    const message = "Loading " + label + "…";
    if (!grid) return <TruckLoader variant={variant} message={message} />;

    const home = grid === "home";
    return (
      <div
        className={
          styles.skeleton +
          " " +
          (home ? "rg-wrap " + styles.home : "rg-shop-wide")
        }
      >
        <div
          aria-hidden="true"
          className={styles.row + " " + (home ? "rg-products" : "rg-shop-grid")}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i}>
              <div
                className={
                  styles.image + " " + (home ? "rg-photo" : "rg-shop-photo")
                }
              />
              <div
                className={
                  styles.lines + " " + (home ? "rg-copy" : "rg-shop-card-copy")
                }
              />
            </div>
          ))}
        </div>
        <TruckLoader variant="overlay" message={message} />
      </div>
    );
  }
  return (
    <p
      role="status"
      className="rg-intro"
      style={{ padding: "1rem", gridColumn: "1 / -1" }}
    >
      {status === "empty" ? (
        <>No published {label} yet.</>
      ) : (
        <>
          Unable to load {label}.{" "}
          <button type="button" className="rg-btn blue" onClick={retry}>
            Try again
          </button>
        </>
      )}
    </p>
  );
}
