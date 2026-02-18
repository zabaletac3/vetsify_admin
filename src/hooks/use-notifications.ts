import { useState, useCallback } from "react";

export function useNotifications() {
  const [isOpen, setIsOpen] = useState(false);

  const openNotifications = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeNotifications = useCallback(() => {
    setIsOpen(false);
  }, []);

  return {
    isOpen,
    openNotifications,
    closeNotifications,
  };
}
