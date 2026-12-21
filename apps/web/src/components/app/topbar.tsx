import Link from "next/link";
import { Bell } from "lucide-react";
import styles from "./topbar.module.css";

/** Barre du haut : page courante, état de l'extension et notifications. `extension` vaut null si l'état n'a pas pu être lu. */
export function Topbar({ title, extension, unread }: { title: string; extension: boolean | null; unread: number }) {
  return (
    <header className={styles.topbar}>
      <p className={styles.crumb}>{title}</p>
      <div className={styles.topActions}>
        <ExtensionStatus connected={extension} />
        <Link href="/notifications" className={styles.bell} aria-label={unread > 0 ? `Notifications, ${unread} non lue${unread > 1 ? "s" : ""}` : "Notifications"}>
          <Bell size={18} aria-hidden="true" />
          {unread > 0 && <span className={styles.bellDot} aria-hidden="true" />}
        </Link>
      </div>
    </header>
  );
}

function ExtensionStatus({ connected }: { connected: boolean | null }) {
  if (connected === null) return null;
  if (connected)
    return (
      <p className={styles.extension} data-on="true">
        <span aria-hidden="true" /> Extension connectée
      </p>
    );
  return (
    <Link href="/extension" className={styles.extension}>
      <span aria-hidden="true" /> Connecter l&apos;extension
    </Link>
  );
}
