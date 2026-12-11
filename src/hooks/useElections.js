// src/hooks/useElections.js
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { electionAPI } from "../api/elections";
import { extractArray, extractObject } from "../api/helpers";

// ✅ Query Keys
export const electionKeys = {
  all: ["elections"],
  lists: () => [...electionKeys.all, "list"],
  list: (filters) => [...electionKeys.lists(), filters],
  details: () => [...electionKeys.all, "detail"],
  detail: (id) => [...electionKeys.details(), id],
  results: (id) => [...electionKeys.detail(id), "results"],
  active: () => [...electionKeys.all, "active"],
};

// ✅ Hook: Get all elections
export const useElections = (options = {}) => {
  return useQuery({
    queryKey: electionKeys.lists(),
    queryFn: async () => {
      const response = await electionAPI.getAll();
      const data = response.data?.elections || response.data?.data || [];
      return data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 2,
    retryDelay: 1000,
    structuralSharing: true,
    ...options,
  });
};

export const useElectionWithResults = (electionId, options = {}) => {
  return useQuery({
    queryKey: electionKeys.results(electionId),
    queryFn: async () => {
      // Fetch election — REQUIRED
      const electionRes = await electionAPI.getById(electionId);
      const election =
        electionRes.data?.election || electionRes.data || {};

      // Fetch results — OPTIONAL, don't fail if it errors
      let results = [];
      let summary = {};
      try {
        const resultsRes = await electionAPI.getResults(electionId);
        const data = resultsRes.data;
        results = data?.results || [];
        summary = data?.summary || {};
      } catch (err) {
        console.warn("Results fetch failed (non-fatal):", err?.message);
      }

      return { ...election, results, summary };
    },
    enabled: !!electionId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    ...options,
  });
};

// ✅ Hook: Get live results for an election
export const useLiveResults = (electionId, options = {}) => {
  return useQuery({
    queryKey: ["live-results", electionId],
    queryFn: async () => {
      const response = await electionAPI.getResults(electionId);
      return response.data;
    },
    enabled: !!electionId,
    refetchInterval: 10000,
    staleTime: 5000,
    gcTime: 30000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    ...options,
  });
};

// ✅ Hook: Get active election
export const useActiveElection = (options = {}) => {
  return useQuery({
    queryKey: electionKeys.active(),
    queryFn: async () => {
      const response = await electionAPI.getActive();
      return response.data?.election || response.data || null;
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    ...options,
  });
};

// ✅ Hook: Prefetch election data
export const usePrefetchElection = () => {
  const queryClient = useQueryClient();

  const prefetchElection = (electionId) => {
    return queryClient.prefetchQuery({
      queryKey: electionKeys.results(electionId),
      queryFn: async () => {
        const [electionRes, resultsRes] = await Promise.all([
          electionAPI.getById(electionId),
          electionAPI.getResults(electionId),
        ]);

        const election = electionRes.data?.election || electionRes.data || {};
        const results = resultsRes.data;

        return {
          ...election,
          results: results?.results || [],
          summary: results?.summary || {},
        };
      },
    });
  };

  return { prefetchElection };
};
