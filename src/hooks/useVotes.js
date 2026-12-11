// src/hooks/useVotes.js
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { voteAPI } from "../api/votes";
import { electionKeys } from "./useElections";
import { candidateKeys } from "./useCandidates";

export const voteKeys = {
  all: ["votes"],
  status: (electionId) => [...voteKeys.all, "status", electionId],
  history: () => [...voteKeys.all, "history"],
  receipt: (electionId) => [...voteKeys.all, "receipt", electionId],
};

// ============================================================
// Vote status
// ============================================================
export const useVoteStatus = (electionId, options = {}) => {
  return useQuery({
    queryKey: voteKeys.status(electionId),
    queryFn: async () => {
      const response = await voteAPI.checkStatus(electionId);
      return response.data;
    },
    enabled: !!electionId,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    ...options,
  });
};

// ============================================================
// Vote history
// ============================================================
export const useVoteHistory = (options = {}) => {
  return useQuery({
    queryKey: voteKeys.history(),
    queryFn: async () => {
      const response = await voteAPI.getHistory();
      return response.data?.history || [];
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    ...options,
  });
};

// ============================================================
// Receipt (per-election) — includes location + abstains
// ============================================================
export const useReceipt = (electionId, options = {}) => {
  return useQuery({
    queryKey: voteKeys.receipt(electionId),
    queryFn: async () => {
      const response = await voteAPI.getReceipt(electionId);
      return response.data;
    },
    enabled: !!electionId,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    ...options,
  });
};

// ============================================================
// Cast vote — passes through location + OTP token
// ============================================================
export const useCastVote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ electionId, votes, otpToken, location }) => {
      const response = await voteAPI.castVote(
        electionId,
        votes,
        otpToken,
        location,
      );
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: voteKeys.status(variables.electionId),
      });
      queryClient.invalidateQueries({ queryKey: voteKeys.history() });
      queryClient.invalidateQueries({
        queryKey: electionKeys.results(variables.electionId),
      });
      queryClient.invalidateQueries({
        queryKey: ["live-results", variables.electionId],
      });
      queryClient.invalidateQueries({
        queryKey: candidateKeys.ballot(variables.electionId),
      });
      queryClient.invalidateQueries({
        queryKey: voteKeys.receipt(variables.electionId),
      });
    },
  });
};