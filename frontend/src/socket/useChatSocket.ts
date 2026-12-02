import { useEffect } from 'react'
import { useChat } from "@/hooks/useChat";
import type { Socket } from 'socket.io-client'
import type { Message } from '@/types/chat';


export const useChatSocket = (socket: Socket | undefined) => {
  const { addMessage, setTyping } = useChat();

  useEffect(() => {
    if (!socket) return
    const onMessage = (msg: Message) => {
      addMessage(msg);
    };
    const onTyping = ({ from, isTyping }: { from?: string; isTyping?: boolean }) => {
      if (!from) return;
      setTyping({ id: from, isTyping: Boolean(isTyping) });
    };
    socket.on("chat-message", onMessage);
    socket.on("typing", onTyping);
    return () => {
      socket.off("chat-message", onMessage);
      socket.off("typing", onTyping);
    };
  }, [addMessage, setTyping, socket]);

}
