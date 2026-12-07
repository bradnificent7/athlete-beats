import { useEffect, useMemo, useState } from "react";
import { collection, doc, limit, onSnapshot, query } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";

const ONLINE_MS = 5 * 60 * 1000; // seen in the last 5 minutes = online
const MAX_FRIENDS = 30;

export default function useOnlineFriends() {
  const { user } = useAuth();
  const uid = user ? user.uid : null;
  const [ids, setIds] = useState([]);
  const [seen, setSeen] = useState({}); // friend uid -> last seen (milliseconds)
  const [now, setNow] = useState(Date.now());

  // 1) who counts as a friend: people you follow + people who follow you
  useEffect(() => {
    if (!uid) {
      setIds([]);
      return;
    }
    let following = [];
    let followers = [];
    const merge = () =>
      setIds([...new Set([...following, ...followers])].slice(0, MAX_FRIENDS));

    const u1 = onSnapshot(
      query(collection(db, "users", uid, "following"), limit(MAX_FRIENDS)),
      (s) => {
        following = s.docs.map((d) => d.id);
        merge();
      },
      (e) => console.error("following", e),
    );
    const u2 = onSnapshot(
      query(collection(db, "users", uid, "followers"), limit(MAX_FRIENDS)),
      (s) => {
        followers = s.docs.map((d) => d.id);
        merge();
      },
      (e) => console.error("followers", e),
    );
    return () => {
      u1();
      u2();
    };
  }, [uid]);

  // 2) watch each friend's last-seen time, live
  const key = ids.join(",");
  useEffect(() => {
    const unsubs = ids.map((id) =>
      onSnapshot(
        doc(db, "presence", id),
        (snap) => {
          const d = snap.exists() ? snap.data() : null;
          const t = d && d.lastSeen && d.lastSeen.toMillis ? d.lastSeen.toMillis() : 0;
          setSeen((prev) => (prev[id] === t ? prev : { ...prev, [id]: t }));
        },
        () => {},
      ),
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // 3) re-check every 30 seconds so people drop off when they go quiet
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const online = useMemo(
    () =>
      ids
        .filter((id) => seen[id] && now - seen[id] < ONLINE_MS)
        .sort((a, b) => seen[b] - seen[a]),
    [ids, seen, now],
  );

  return { online };
}