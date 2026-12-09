import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import dayjs from "dayjs";
import api from "../services/api";

export default function NotificationMenu() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef(null);

  function load() {
    api.get("/notifications").then((res) => {
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    }).catch(() => {});
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      clearInterval(interval);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function handleMarkAll() {
    api.patch("/notifications/read-all").then(load);
  }

  return (
    <div className="relative" ref={ref}>
      <button className="relative p-2 rounded-full hover:bg-slate-100" onClick={() => setOpen((o) => !o)}>
        <Bell size={20} className="text-slate-600" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-[10px] leading-none rounded-full px-1.5 py-0.5 font-semibold">
            {unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 card max-h-96 overflow-y-auto z-30">
          <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100">
            <p className="font-semibold text-sm">Notifications</p>
            <button className="text-xs text-brand-600 font-semibold" onClick={handleMarkAll}>Mark all read</button>
          </div>
          {notifications.length === 0 && (
            <p className="text-sm text-slate-400 px-4 py-6 text-center">No notifications yet</p>
          )}
          {notifications.map((n) => (
            <div key={n.id} className={`px-4 py-2.5 border-b border-slate-50 ${n.isRead ? "" : "bg-brand-50/60"}`}>
              <p className="text-sm text-slate-700">{n.message}</p>
              <p className="text-xs text-slate-400 mt-0.5">{dayjs(n.createdAt).format("DD MMM, HH:mm")}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
