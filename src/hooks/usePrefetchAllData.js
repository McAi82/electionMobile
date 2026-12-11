// src/hooks/usePrefetchAllData.js
import { useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { electionKeys } from "./useElections";
import { candidateKeys } from "./useCandidates";
import { voteKeys } from "./useVotes";
import { commentKeys } from "./useComments";
import { electionAPI } from "../api/elections";
import { candidateAPI } from "../api/candidates";
import { voteAPI } from "../api/votes";
import { commentAPI } from "../api/comments";

export const usePrefetchAllData = () => {
  const queryClient = useQueryClient();

  const prefetchAllData = async () => {
    try {
      console.log("🚀 Starting data prefetch...");

      // ✅ 1. Prefetch Elections
      console.log("📊 Prefetching elections...");
      try {
        await queryClient.prefetchQuery({
          queryKey: electionKeys.lists(),
          queryFn: async () => {
            const response = await electionAPI.getAll();
            return response.data?.elections || response.data?.data || [];
          },
          staleTime: 5 * 60 * 1000,
        });
      } catch (e) {
        console.warn("⚠️ Failed to prefetch elections:", e.message);
      }

      // ✅ 2. Get elections list for prefetching their details
      const electionsData =
        queryClient.getQueryData(electionKeys.lists()) || [];
      const electionIds = electionsData.map((e) => e.election_id);

      if (electionIds.length > 0) {
        console.log(`📊 Prefetching ${electionIds.length} election results...`);
        for (const electionId of electionIds) {
          try {
            await queryClient.prefetchQuery({
              queryKey: electionKeys.results(electionId),
              queryFn: async () => {
                const [electionRes, resultsRes] = await Promise.all([
                  electionAPI.getById(electionId),
                  electionAPI.getResults(electionId),
                ]);
                const election =
                  electionRes.data?.election || electionRes.data || {};
                const results = resultsRes.data;
                return {
                  ...election,
                  results: results?.results || [],
                  summary: results?.summary || {},
                };
              },
              staleTime: 2 * 60 * 1000,
            });
          } catch (e) {
            console.warn(
              `⚠️ Failed to prefetch results for election ${electionId}:`,
              e.message,
            );
          }
        }
      }

      // ✅ 3. Prefetch candidates for each election
      if (electionIds.length > 0) {
        console.log("📊 Prefetching candidates for each election...");
        for (const electionId of electionIds) {
          try {
            await queryClient.prefetchQuery({
              queryKey: candidateKeys.list(electionId),
              queryFn: async () => {
                const response = await candidateAPI.getByElection(electionId);
                const candidates =
                  response.data?.candidates || response.data?.data || [];
                return candidates.filter((c) => c.is_approved);
              },
              staleTime: 5 * 60 * 1000,
            });
          } catch (e) {
            console.warn(
              `⚠️ Failed to prefetch candidates for election ${electionId}:`,
              e.message,
            );
          }
        }
      }

      // ✅ 4. Prefetch live results for ongoing elections
      const ongoingElections = electionsData.filter((e) => {
        const now = new Date();
        const start = new Date(e.voting_start);
        const end = new Date(e.voting_end);
        return now >= start && now <= end;
      });

      if (ongoingElections.length > 0) {
        console.log(
          `📊 Prefetching live results for ${ongoingElections.length} ongoing elections...`,
        );
        for (const election of ongoingElections) {
          try {
            await queryClient.prefetchQuery({
              queryKey: ["live-results", election.election_id],
              queryFn: async () => {
                const response = await electionAPI.getResults(
                  election.election_id,
                );
                return response.data;
              },
              staleTime: 5000,
            });
          } catch (e) {
            console.warn(
              `⚠️ Failed to prefetch live results for election ${election.election_id}:`,
              e.message,
            );
          }
        }
      }

      // ✅ 5. Prefetch vote history (if user is logged in)
      try {
        const token = await AsyncStorage.getItem("access_token");
        if (token) {
          console.log("📊 Prefetching vote history...");
          await queryClient.prefetchQuery({
            queryKey: voteKeys.history(),
            queryFn: async () => {
              const response = await voteAPI.getHistory();
              return response.data?.history || [];
            },
            staleTime: 5 * 60 * 1000,
          });
        } else {
          console.log("⏭️ Skipping vote history prefetch (user not logged in)");
        }
      } catch (e) {
        console.warn("⚠️ Failed to prefetch vote history:", e.message);
      }

      // ✅ 6. Prefetch comments for each election (only if there are elections)
      if (electionIds.length > 0) {
        console.log("📊 Prefetching comments...");
        for (const electionId of electionIds) {
          try {
            await queryClient.prefetchQuery({
              queryKey: commentKeys.list(electionId),
              queryFn: async () => {
                const response = await commentAPI.getByElection(electionId);
                return response.data?.comments || response.data?.data || [];
              },
              staleTime: 1 * 60 * 1000,
            });
          } catch (e) {
            console.warn(
              `⚠️ Failed to prefetch comments for election ${electionId}:`,
              e.message,
            );
          }
        }
      }

      console.log("✅ All data prefetched successfully!");
      return { success: true };
    } catch (error) {
      console.error("❌ Data prefetch error:", error);
      return { success: false, error: error.message };
    }
  };

  return { prefetchAllData };
};
