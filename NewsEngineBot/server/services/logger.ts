import winston from "winston";
import { storage } from "../storage";

const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    }),
  ],
});

// WebSocket broadcast callback (set by routes.ts)
let wsbroadcastCallback: ((message: any) => void) | null = null;

export function setWebSocketBroadcast(callback: (message: any) => void) {
  wsbroadcastCallback = callback;
}

// Custom logger that also stores in database and broadcasts via WebSocket
export const log = {
  info: async (message: string, source?: string, metadata?: any) => {
    logger.info(message);
    const logEntry = await storage.createActivityLog({
      level: "INFO",
      message,
      source: source || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
    
    if (wsbroadcastCallback) {
      wsbroadcastCallback({ type: "log", data: logEntry });
    }
  },
  
  success: async (message: string, source?: string, metadata?: any) => {
    logger.info(`✓ ${message}`);
    const logEntry = await storage.createActivityLog({
      level: "SUCCESS",
      message,
      source: source || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
    
    if (wsbroadcastCallback) {
      wsbroadcastCallback({ type: "log", data: logEntry });
    }
  },
  
  warning: async (message: string, source?: string, metadata?: any) => {
    logger.warn(message);
    const logEntry = await storage.createActivityLog({
      level: "WARNING",
      message,
      source: source || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
    
    if (wsbroadcastCallback) {
      wsbroadcastCallback({ type: "log", data: logEntry });
    }
  },
  
  error: async (message: string, source?: string, metadata?: any) => {
    logger.error(message);
    const logEntry = await storage.createActivityLog({
      level: "ERROR",
      message,
      source: source || null,
      metadata: metadata ? JSON.stringify(metadata) : null,
    });
    
    if (wsbroadcastCallback) {
      wsbroadcastCallback({ type: "log", data: logEntry });
    }
  },
};
