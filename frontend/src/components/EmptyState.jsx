import { Inbox } from "lucide-react";

export default function EmptyState({ message = "Nothing here yet", icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-400">
      <Icon size={40} className="mb-2 opacity-60" />
      <p className="text-sm">{message}</p>
    </div>
  );
}
