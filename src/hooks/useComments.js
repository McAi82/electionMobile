// src/hooks/useComments.js
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { commentAPI } from "../api/comments";

export const commentKeys = {
  all: ["comments"],
  list: (electionId) => [...commentKeys.all, "list", electionId],
};

export const useComments = (electionId, options = {}) => {
  return useQuery({
    queryKey: commentKeys.list(electionId),
    queryFn: async () => {
      const response = await commentAPI.getByElection(electionId);
      return response.data?.comments || response.data?.data || [];
    },
    enabled: !!electionId,
    staleTime: 1 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    ...options,
  });
};

export const usePostComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ electionId, commentText }) => {
      const response = await commentAPI.create({
        election_id: electionId,
        comment_text: commentText,
      });
      return response.data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: commentKeys.list(variables.electionId),
      });
    },
  });
};
