import { useEffect } from "react";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

const BEAT_MS = 2 * 60 * 1000; // every 2 minutes
const MIN_GAP_MS = 30 * 1000;  // never write more than once per 30 seconds

export default function usePresenceHeartbeat() {
  const { user } = useAuth();
  const uid = user ? user.uid : null;

  useEffect(() => {
    if (!uid) return;
    const ref = doc(db, "presence", uid);
    let last = 0;

    const beat = () => {
      // only count you as online while the tab is actually on screen
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - last < MIN_GAP_MS) return;
      last = now;
      setDoc(ref, { lastSeen: serverTimestamp() }).catch(() => {});
    };

    beat();
    const timer = setInterval(beat, BEAT_MS);
    document.addEventListener("visibilitychange", beat);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, [uid]);
}