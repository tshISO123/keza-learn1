
import { useEffect, useCallback, useRef } from 'react';
import { eventBus, AppEventType, AppEvent } from '../core/events/bus';

export const useEvent = () => {
  /**
   * Broadcast a signal to the entire application.
   */
  const emit = useCallback((type: AppEventType, payload: any, metadata?: Record<string, any>) => {
    eventBus.emit(type, payload, metadata);
  }, []);

  /**
   * Listen for signals within a component with automatic cleanup.
   */
  const useEventListener = (type: AppEventType, handler: (event: AppEvent) => void) => {
    const handlerRef = useRef(handler);
    handlerRef.current = handler;

    useEffect(() => {
      const listener = (event: AppEvent) => handlerRef.current(event);
      const unsubscribe = eventBus.on(type, listener);
      return unsubscribe;
    }, [type]);
  };

  return { emit, useEventListener };
};
