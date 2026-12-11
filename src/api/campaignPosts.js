// src/api/campaignPosts.js
import axios from "./axios";

export const campaignPostAPI = {
    /**
     * Get all campaign posts for an election.
     * Backend: GET /mobile/campaign-posts/election/{electionId}
     *
     * NOTE: Mobile API doesn't currently expose campaign-posts routes,
     * so we fall back to the shared web endpoint.
     */
    getPosts: (electionId, page = 1) =>
        axios.get(`/mobile/campaign-posts/election/${electionId}`, {
            params: { page, per_page: 20 },
        }),

    getCandidatePosts: (candidateId, page = 1) =>
        axios.get(`/mobile/campaign-posts/candidate/${candidateId}`, {
            params: { page, per_page: 20 },
        }),

    addComment: (postId, content) =>
        axios.post(`/mobile/campaign-posts/${postId}/comments`, { content }),

    deleteComment: (commentId) =>
        axios.delete(`/mobile/campaign-posts/comments/${commentId}`),

    addReaction: (postId, type) =>
        axios.post(`/mobile/campaign-posts/${postId}/reactions`, { type }),

    removeReaction: (postId) =>
        axios.delete(`/mobile/campaign-posts/${postId}/reactions`),
};