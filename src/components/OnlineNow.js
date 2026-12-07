import React from "react";
import { Link } from "react-router-dom";
import useOnlineFriends from "../hooks/useOnlineFriends";
import useUser from "../hooks/useUser";
import "./OnlineNow.css";

function Friend({ uid }) {
  const u = useUser(uid);
  const name = u ? u.displayName || u.username || "..." : "...";
  const to = u && u.username ? `/messages/${u.username}` : "/messages";
  return (
    <Link to={to} className="online-user" title={`Message ${name}`}>
      <div className="online-dot" />
      <span>{name}</span>
    </Link>
  );
}

export default function OnlineNow() {
  const { online } = useOnlineFriends();
  return (
    <div className="sidebar-online">
      <p className="sidebar-section-label">
        Online Now{online.length ? ` (${online.length})` : ""}
      </p>
      {online.length === 0 && (
        <p className="online-empty">No one's online right now.</p>
      )}
      {online.slice(0, 8).map((id) => (
        <Friend key={id} uid={id} />
      ))}
    </div>
  );
}
