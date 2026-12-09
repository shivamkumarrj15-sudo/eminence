import { createContext, useContext, useState, useEffect, useRef } from 'react';
import type { FC, ReactNode } from 'react';
import { SEED_FEEDBACKS } from '../config/eminenceData';
import type { ClientFeedback } from '../config/eminenceData';
import { computeFeedbackMetrics } from '../utils/feedbackMetrics';
import type { FeedbackMetrics } from '../utils/feedbackMetrics';

interface SelectedScope {
  name: string;
  priceTag: string;
}

interface EminenceContextType {
  selectedServices: string[];
  toggleService: (title: string) => void;
  setSelectedServices: (services: string[]) => void;
  selectedScope: SelectedScope | null;
  setSelectedScope: (scope: SelectedScope | null) => void;
  selectedProblemId: string;
  setSelectedProblemId: (id: string) => void;
  isQuickModalOpen: boolean;
  modalMode: 'inquiry' | 'pricing' | 'support';
  openQuickModal: (mode?: 'inquiry' | 'pricing' | 'support') => void;
  closeQuickModal: () => void;
  clearSelections: () => void;

  // Dynamic Client Feedback State
  feedbacks: ClientFeedback[];
  feedbackMetrics: FeedbackMetrics;
  isFeedbackModalOpen: boolean;
  feedbackTriggerReason: 'returning' | 'duration' | 'manual';
  feedbackInitialRating: number;
  openFeedbackModal: (reason?: 'returning' | 'duration' | 'manual', initialRating?: number) => void;
  closeFeedbackModal: () => void;
  submitFeedback: (input: {
    name: string;
    brandOrRole?: string;
    rating: number;
    recommend: boolean;
    serviceTag?: string;
    message: string;
  }) => ClientFeedback;
  lastAddedFeedbackId: string | null;
}

const FEEDBACK_STORAGE_KEY = 'eminence_client_feedbacks_v1';
const VISIT_COUNT_KEY = 'eminence_visit_count_v1';
const FEEDBACK_HANDLED_KEY = 'eminence_feedback_prompt_handled_v4';
const SESSION_ACTIVE_KEY = 'eminence_session_active_v1';

const EminenceContext = createContext<EminenceContextType | undefined>(undefined);

function loadStoredFeedbacks(): ClientFeedback[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Explicitly filter out any test rating with name "Shivam" (case-insensitive)
        const cleaned = parsed.filter(
          (item: ClientFeedback) => !item.name?.toLowerCase().includes('shivam')
        );
        try {
          localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(cleaned));
        } catch {
          // Ignore storage quota
        }
        return cleaned.length > 0 ? cleaned : SEED_FEEDBACKS;
      }
    }
  } catch {
    // Fallback to seed feedbacks
  }
  return SEED_FEEDBACKS;
}

export const EminenceProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedScope, setSelectedScope] = useState<SelectedScope | null>(null);
  const [selectedProblemId, setSelectedProblemId] = useState<string>('general-info');
  const [isQuickModalOpen, setIsQuickModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'inquiry' | 'pricing' | 'support'>('inquiry');

  const [feedbacks, setFeedbacks] = useState<ClientFeedback[]>(loadStoredFeedbacks);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [feedbackTriggerReason, setFeedbackTriggerReason] = useState<
    'returning' | 'duration' | 'manual'
  >('manual');
  const [feedbackInitialRating, setFeedbackInitialRating] = useState<number>(5);
  const [lastAddedFeedbackId, setLastAddedFeedbackId] = useState<string | null>(null);

  const returnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const feedbackMetrics = computeFeedbackMetrics(feedbacks);

  const clearAutoFeedbackTimers = () => {
    if (returnTimerRef.current) {
      clearTimeout(returnTimerRef.current);
      returnTimerRef.current = null;
    }
    if (stayTimerRef.current) {
      clearTimeout(stayTimerRef.current);
      stayTimerRef.current = null;
    }
  };

  const lockAutoFeedbackForever = () => {
    clearAutoFeedbackTimers();
    try {
      localStorage.setItem(FEEDBACK_HANDLED_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  // Sync feedbacks to persistent localStorage
  useEffect(() => {
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(feedbacks));
    } catch {
      // Ignore storage quota errors
    }
  }, [feedbacks]);

  // Strict One-Time Auto-Prompt: fires ONCE ever (either on 8s returning visit OR 90s active stay)
  // Once triggered, submitted, or dismissed with X, it NEVER pops up automatically again.
  useEffect(() => {
    try {
      const alreadyHandled = localStorage.getItem(FEEDBACK_HANDLED_KEY) === 'true';
      if (alreadyHandled) return undefined;

      const win = window as unknown as {
        __eminenceBootChecked?: boolean;
        __eminenceIsReturning?: boolean;
      };

      if (!win.__eminenceBootChecked) {
        win.__eminenceBootChecked = true;
        const hasSession = sessionStorage.getItem(SESSION_ACTIVE_KEY) === 'true';
        let visitCount = Number(localStorage.getItem(VISIT_COUNT_KEY) || '0');
        win.__eminenceIsReturning = !hasSession && visitCount >= 1;

        if (!hasSession) {
          visitCount += 1;
          localStorage.setItem(VISIT_COUNT_KEY, String(visitCount));
          sessionStorage.setItem(SESSION_ACTIVE_KEY, 'true');
        }
      }

      if (win.__eminenceIsReturning) {
        returnTimerRef.current = setTimeout(() => {
          if (localStorage.getItem(FEEDBACK_HANDLED_KEY) === 'true') return;
          lockAutoFeedbackForever();
          setFeedbackTriggerReason('returning');
          setFeedbackInitialRating(5);
          setIsFeedbackModalOpen(true);
        }, 8000);
      }

      // 10-second hold auto-trigger: 10 seconds (10,000 ms)
      stayTimerRef.current = setTimeout(() => {
        if (localStorage.getItem(FEEDBACK_HANDLED_KEY) === 'true') return;
        lockAutoFeedbackForever();
        setFeedbackTriggerReason('duration');
        setFeedbackInitialRating(5);
        setIsFeedbackModalOpen(true);
      }, 10 * 1000);

      return () => {
        clearAutoFeedbackTimers();
      };
    } catch {
      return undefined;
    }
  }, []);

  const toggleService = (title: string) => {
    setSelectedServices((prev) =>
      prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title]
    );
    if (selectedProblemId === 'general-info') {
      setSelectedProblemId('new-project');
    }
  };

  const openQuickModal = (mode: 'inquiry' | 'pricing' | 'support' = 'inquiry') => {
    setModalMode(mode);
    if (mode === 'pricing') {
      setSelectedProblemId('pricing-quote');
    } else if (
      mode === 'support' &&
      (selectedProblemId === 'general-info' ||
        selectedProblemId === 'new-project' ||
        selectedProblemId === 'pricing-quote')
    ) {
      setSelectedProblemId('thumbnail-ctr');
    }
    setIsQuickModalOpen(true);
  };

  const closeQuickModal = () => {
    setIsQuickModalOpen(false);
  };

  const clearSelections = () => {
    setSelectedServices([]);
    setSelectedScope(null);
    setSelectedProblemId('general-info');
  };

  const openFeedbackModal = (
    reason: 'returning' | 'duration' | 'manual' = 'manual',
    initialRating = 5
  ) => {
    setFeedbackTriggerReason(reason);
    setFeedbackInitialRating(initialRating);
    setIsFeedbackModalOpen(true);
  };

  const closeFeedbackModal = () => {
    // Closing once permanently suppresses future automatic prompts
    lockAutoFeedbackForever();
    setIsFeedbackModalOpen(false);
  };

  const submitFeedback = (input: {
    name: string;
    brandOrRole?: string;
    rating: number;
    recommend: boolean;
    serviceTag?: string;
    message: string;
  }): ClientFeedback => {
    const newEntry: ClientFeedback = {
      id: `FB-EM-${Math.floor(100 + Math.random() * 900)}`,
      name: input.name.trim() || 'Verified Creator',
      brandOrRole: input.brandOrRole?.trim() || 'Partner Client',
      rating: Math.min(5, Math.max(1, input.rating)),
      recommend: input.recommend,
      serviceTag:
        input.serviceTag?.trim() ||
        (selectedServices.length > 0 ? selectedServices.join(', ') : 'Eminence Agency'),
      message: input.message.trim(),
      createdAt: new Date().toISOString(),
      isNew: true,
    };

    setFeedbacks((prev) => [newEntry, ...prev]);
    setLastAddedFeedbackId(newEntry.id);
    // Submitting permanently suppresses any future automatic prompts
    lockAutoFeedbackForever();

    return newEntry;
  };

  return (
    <EminenceContext.Provider
      value={{
        selectedServices,
        toggleService,
        setSelectedServices,
        selectedScope,
        setSelectedScope,
        selectedProblemId,
        setSelectedProblemId,
        isQuickModalOpen,
        modalMode,
        openQuickModal,
        closeQuickModal,
        clearSelections,
        feedbacks,
        feedbackMetrics,
        isFeedbackModalOpen,
        feedbackTriggerReason,
        feedbackInitialRating,
        openFeedbackModal,
        closeFeedbackModal,
        submitFeedback,
        lastAddedFeedbackId,
      }}
    >
      {children}
    </EminenceContext.Provider>
  );
};

export const useEminence = () => {
  const ctx = useContext(EminenceContext);
  if (!ctx) {
    throw new Error('useEminence must be used within EminenceProvider');
  }
  return ctx;
};
