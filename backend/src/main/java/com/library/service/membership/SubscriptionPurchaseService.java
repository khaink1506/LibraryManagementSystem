package com.library.service.membership;

import com.library.dto.request.membership.PurchaseRequest;
import com.library.dto.response.membership.PurchaseResponse;

public interface SubscriptionPurchaseService {

	PurchaseResponse purchase(Long userId, PurchaseRequest request);

}
