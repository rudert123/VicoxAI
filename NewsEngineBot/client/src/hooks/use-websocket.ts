import { useEffect, useRef, useState } from "react";
import { queryClient } from "@/lib/queryClient";
import type { WSMessage, Stats } from "@shared/schema";

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    const connect = () => {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
        console.log("WebSocket connected");
      };

      ws.onmessage = (event) => {
        try {
          const message: WSMessage = JSON.parse(event.data);
          handleMessage(message);
        } catch (error) {
          console.error("Failed to parse WebSocket message:", error);
        }
      };

      ws.onerror = (error) => {
        console.error("WebSocket error:", error);
      };

      ws.onclose = () => {
        setIsConnected(false);
        console.log("WebSocket disconnected, reconnecting...");
        // Reconnect after 3 seconds
        setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  const handleMessage = (message: WSMessage) => {
    switch (message.type) {
      case "stats":
        queryClient.setQueryData(["/api/stats"], message.data as Stats);
        break;
      case "log":
        queryClient.invalidateQueries({ queryKey: ["/api/logs"] });
        break;
      case "status":
      case "scraping_update":
        queryClient.invalidateQueries({ queryKey: ["/api/schedule"] });
        queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
        break;
    }
  };

  return { isConnected };
}
