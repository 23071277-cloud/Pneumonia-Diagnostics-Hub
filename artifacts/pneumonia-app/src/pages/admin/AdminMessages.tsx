import { useState, useEffect, useRef } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useListConversations, useListMessages, useSendMessage } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import { MessageSquare, Send } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { getListMessagesQueryKey, getListConversationsQueryKey } from "@workspace/api-client-react";

export default function AdminMessages() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const { data: convs } = useListConversations({ query: { refetchInterval: 10000 } });
  const { data: msgs } = useListMessages(
    selectedUserId ? { conversationWith: selectedUserId } : {},
    { query: { enabled: !!selectedUserId, refetchInterval: 5000 } }
  );

  const sendMutation = useSendMessage({
    mutation: {
      onSuccess: () => {
        setMessage("");
        qc.invalidateQueries({ queryKey: getListMessagesQueryKey() });
        qc.invalidateQueries({ queryKey: getListConversationsQueryKey() });
      }
    }
  });

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !selectedUserId) return;
    sendMutation.mutate({ data: { receiverId: selectedUserId, content: message } });
  };

  const selectedConv = convs?.find(c => c.userId === selectedUserId);

  return (
    <AppLayout allowedRoles={["admin"]}>
      <div className="p-6 h-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Ho tro chat</h1>
        <div className="flex gap-4 h-[calc(100vh-180px)] bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="w-72 border-r border-gray-100 flex flex-col">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-700">Nguoi dung</p>
              <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">{convs?.length ?? 0}</span>
            </div>
            <div className="flex-1 overflow-y-auto">
              {(convs?.length ?? 0) === 0 ? (
                <div className="p-4 text-sm text-gray-400 text-center mt-8">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  Chua co tin nhan
                </div>
              ) : convs?.map(c => (
                <div key={c.userId} onClick={() => setSelectedUserId(c.userId)}
                  className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${selectedUserId === c.userId ? "bg-purple-50 border-r-2 border-purple-500" : ""}`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-sm flex-shrink-0 ${c.userRole === "doctor" ? "bg-blue-100 text-blue-700" : "bg-teal-100 text-teal-700"}`}>
                      {c.userName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-900 truncate">{c.userName}</p>
                        {c.unreadCount > 0 && (
                          <span className="ml-1 w-5 h-5 bg-purple-600 text-white text-xs rounded-full flex items-center justify-center flex-shrink-0">{c.unreadCount}</span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 truncate">{c.lastMessage}</p>
                      <p className={`text-xs mt-0.5 ${c.userRole === "doctor" ? "text-blue-500" : "text-teal-500"}`}>{c.userRole === "doctor" ? "Bac si" : "Benh nhan"}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {!selectedUserId ? (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              <div className="text-center">
                <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>Chon nguoi dung de xem tin nhan</p>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="p-4 border-b border-gray-100">
                <p className="font-semibold text-gray-900">{selectedConv?.userName}</p>
                <p className="text-xs text-gray-400">{selectedConv?.userRole === "doctor" ? "Bac si" : "Benh nhan"}</p>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {msgs?.messages?.map(m => {
                  const isMine = m.senderId === user?.id;
                  return (
                    <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-xs px-4 py-2.5 rounded-2xl text-sm ${isMine ? "bg-purple-600 text-white rounded-br-sm" : "bg-gray-100 text-gray-800 rounded-bl-sm"}`}>
                        <p>{m.content}</p>
                        <p className={`text-xs mt-1 ${isMine ? "text-purple-200" : "text-gray-400"}`}>{format(new Date(m.createdAt), "HH:mm")}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <form onSubmit={handleSend} className="p-4 border-t border-gray-100 flex gap-3">
                <input type="text" value={message} onChange={e => setMessage(e.target.value)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  placeholder="Nhan tin ho tro..." />
                <button type="submit" disabled={!message.trim() || sendMutation.isPending}
                  className="px-4 py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 transition-colors">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
