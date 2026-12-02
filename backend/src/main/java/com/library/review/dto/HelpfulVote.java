package com.library.review.dto;

// state of the "helpful" button after a vote or un-vote
public record HelpfulVote(int helpfulCount, boolean votedByMe) {
}
