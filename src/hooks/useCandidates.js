// src/hooks/useCandidates.js
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { candidateAPI } from "../api/candidates";
import { extractArray, extractObject } from "../api/helpers";

// ✅ Query Keys
export const candidateKeys = {
  all: ["candidates"],
  lists: () => [...candidateKeys.all, "list"],
  list: (electionId) => [...candidateKeys.lists(), electionId],
  details: () => [...candidateKeys.all, "detail"],
  detail: (id) => [...candidateKeys.details(), id],
  ballot: (electionId) => [...candidateKeys.all, "ballot", electionId],
};

// ✅ Hook: Get candidates by election
export const useCandidates = (electionId, options = {}) => {
  return useQuery({
    queryKey: candidateKeys.list(electionId),
    queryFn: async () => {

      const response = await candidateAPI.getByElection(electionId);

      const candidates = response.data?.candidates || response.data?.data || [];

      // ✅ Log each candidate's ID
      candidates.forEach((c, index) => {
      });

      // ✅ Filter approved candidates
      const approvedCandidates = candidates.filter((c) => c.is_approved);

      // ✅ Check for missing IDs
      const missingIds = approvedCandidates.filter((c) => !c.candidate_id);
      if (missingIds.length > 0) {
        console.warn(
          `⚠️ [useCandidates] ${missingIds.length} candidates missing ID:`,
          missingIds,
        );
      }

      // ✅ Return with IDs intact
      return approvedCandidates;
    },
    enabled: !!electionId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    structuralSharing: true,
    ...options,
  });
};

// ✅ Hook: Get candidate by ID
export const useCandidate = (candidateId, options = {}) => {
  return useQuery({
    queryKey: candidateKeys.detail(candidateId),
    queryFn: async () => {
      if (!candidateId) {
        console.error("❌ [useCandidate] No candidate ID provided");
        throw new Error("Candidate ID is required");
      }

      const response = await candidateAPI.getById(candidateId);

      const data = response.data?.candidate || response.data || {};

      return data;
    },
    enabled: !!candidateId,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    structuralSharing: true,
    ...options,
  });
};

// ✅ Hook: Get ballot for voting
export const useBallot = (electionId, options = {}) => {
  return useQuery({
    queryKey: candidateKeys.ballot(electionId),
    queryFn: async () => {
      const response = await candidateAPI.getBallot(electionId);
      const ballot = response.data?.ballot || [];

      // ✅ Log candidate IDs in ballot
      ballot.forEach((position, idx) => {
        position.candidates?.forEach((c, cIdx) => {});
      });

      return ballot;
    },
    enabled: !!electionId,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    ...options,
  });
};

// ✅ Hook: Prefetch candidates
export const usePrefetchCandidates = () => {
  const queryClient = useQueryClient();

  const prefetchCandidates = (electionId) => {
    return queryClient.prefetchQuery({
      queryKey: candidateKeys.list(electionId),
      queryFn: async () => {
        const response = await candidateAPI.getByElection(electionId);
        const candidates =
          response.data?.candidates || response.data?.data || [];
        const approved = candidates.filter((c) => c.is_approved);
        return approved;
      },
    });
  };

  return { prefetchCandidates };
};
