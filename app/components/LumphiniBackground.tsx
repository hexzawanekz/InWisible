"use client";

import styles from "./LumphiniBackground.module.css";

export type LumphiniBackgroundProps = {
  celebrateToken: number;
};

const PEEK_SPOTS = [
  { id: "left", className: styles.peekLeft },
  { id: "right", className: styles.peekRight, spriteClassName: styles.mirrorSprite },
  { id: "distant", className: styles.peekDistant, spriteClassName: styles.distantSprite },
] as const;

export default function LumphiniBackground({
  celebrateToken,
}: LumphiniBackgroundProps) {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={`${styles.layer} ${styles.skyline}`} />
      <div className={`${styles.layer} ${styles.trees}`} />
      <div className={`${styles.layer} ${styles.lake}`} />
      <div className={`${styles.layer} ${styles.foreground}`} />

      {PEEK_SPOTS.map((spot) => (
        <span key={spot.id} className={`${styles.peeker} ${spot.className}`}>
          <span
            className={[
              styles.monitorSprite,
              styles.peekSprite,
              "spriteClassName" in spot ? spot.spriteClassName : undefined,
            ]
              .filter(Boolean)
              .join(" ")}
          />
        </span>
      ))}

      <span className={styles.sunbather}>
        <span
          key={celebrateToken}
          className={`${styles.monitorSprite} ${styles.sunSprite} ${
            celebrateToken > 0 ? styles.celebrate : ""
          }`}
        />
      </span>
    </div>
  );
}
