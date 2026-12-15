package com.library.dto.response.review;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

// state of the "helpful" button after a vote or un-vote
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class HelpfulVote {

	private int helpfulCount;
	private boolean votedByMe;
}
