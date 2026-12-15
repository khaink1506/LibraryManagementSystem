package com.library.dto.response.fine;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FineStats {

	private long unpaidAmountMinor;
	private long unpaidCount;
	private long waivedAmountMinor;
	private long waivedCount;
}
