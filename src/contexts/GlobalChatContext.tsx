import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

interface GlobalChatState {
  isOpen: boolean;
  initialQuery: string;
  taskMode: boolean;
}

interface GlobalChatContextValue {
  chatState: GlobalChatState;
  openChat: (query?: string, taskMode?: boolean) => void;
  closeChat: () => void;
}

const GlobalChatContext = createContext<GlobalChatContextValue>({
  chatState: { isOpen: false, initialQuery: "", taskMode: false },
  openChat: () => {},
  closeChat: () => {},
});

export function GlobalChatProvider({ children }: { children: ReactNode }) {
  const [chatState, setChatState] = useState<GlobalChatState>({
    isOpen: false,
    initialQuery: "",
    taskMode: false,
  });

  const openChat = useCallback((query = "", taskMode = false) => {
    setChatState({ isOpen: true, initialQuery: query, taskMode });
  }, []);

  const closeChat = useCallback(() => {
    setChatState(prev => ({ ...prev, isOpen: false }));
  }, []);

  return (
    <GlobalChatContext.Provider value={{ chatState, openChat, closeChat }}>
      {children}
    </GlobalChatContext.Provider>
  );
}

export const useGlobalChat = () => useContext(GlobalChatContext);
