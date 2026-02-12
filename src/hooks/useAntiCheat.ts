// ============================================================
// useAntiCheat - Anti-Cheat Detection Hook
// 
// Monitors for cheating behavior during the exam:
// 1. Tab switching (visibilitychange event)
// 2. Window blur/focus (blur event on window)
// 3. Browser minimize (visibilitychange + document.hidden)
// 4. Right-click prevention (contextmenu event)
// 5. Copy/Paste prevention (copy, paste, cut events)
// 
// On detection, immediately disqualifies the student by:
// - Auto-submitting the exam
// - Marking attempt as DISQUALIFIED
// - Storing the reason and timestamp
// - Locking further access
// ============================================================

import { useEffect, useRef, useCallback } from 'react';
import { disqualifyStudent } from '@/services/database';
import type { DisqualificationReason, DisqualificationLog } from '@/types';

interface UseAntiCheatOptions {
  attemptId: string;
  isActive: boolean; // Only monitor when exam is in progress
  onDisqualification: (log: DisqualificationLog) => void;
}

export function useAntiCheat({ attemptId, isActive, onDisqualification }: UseAntiCheatOptions) {
  const isDisqualified = useRef(false);

  const handleDisqualification = useCallback(
    (reason: DisqualificationReason, description: string) => {
      // Prevent multiple disqualification calls
      if (isDisqualified.current || !isActive) return;
      isDisqualified.current = true;

      const log: DisqualificationLog = {
        reason,
        description,
        timestamp: new Date().toISOString(),
      };

      // Call the database service to mark the attempt as disqualified
      disqualifyStudent(attemptId, log);

      // Notify the parent component
      onDisqualification(log);
    },
    [attemptId, isActive, onDisqualification]
  );

  useEffect(() => {
    if (!isActive) return;

    // --------------------------------------------------------
    // 1. Visibility Change Detection
    // Fires when user switches tabs, minimizes browser, or
    // switches to another application
    // --------------------------------------------------------
    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleDisqualification(
          'tab_switch',
          'Tab switch or browser minimize detected via visibilitychange event'
        );
      }
    };

    // --------------------------------------------------------
    // 2. Window Blur Detection
    // Fires when the browser window loses focus (clicking
    // outside, alt-tabbing, etc.)
    // --------------------------------------------------------
    const handleWindowBlur = () => {
      handleDisqualification(
        'window_blur',
        'Window lost focus detected via blur event'
      );
    };

    // --------------------------------------------------------
    // 3. Right-Click Prevention
    // Prevents students from right-clicking to inspect
    // elements or copy content
    // --------------------------------------------------------
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      // Don't disqualify for right-click, just prevent it
    };

    // --------------------------------------------------------
    // 4. Copy/Paste/Cut Prevention
    // Prevents copying question text or pasting answers
    // --------------------------------------------------------
    const handleCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    // --------------------------------------------------------
    // 5. Keyboard Shortcut Prevention
    // Block common shortcuts that could be used to cheat
    // --------------------------------------------------------
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent Ctrl+C, Ctrl+V, Ctrl+A, Ctrl+P, F12
      if (
        (e.ctrlKey && ['c', 'v', 'a', 'p', 'u'].includes(e.key.toLowerCase())) ||
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && ['i', 'j'].includes(e.key.toLowerCase()))
      ) {
        e.preventDefault();
      }
    };

    // Register all event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('cut', handleCopyPaste);
    document.addEventListener('keydown', handleKeyDown);

    // Cleanup on unmount
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('cut', handleCopyPaste);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isActive, handleDisqualification]);

  return { isDisqualified: isDisqualified.current };
}
