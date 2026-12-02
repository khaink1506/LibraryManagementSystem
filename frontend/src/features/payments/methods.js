// CASH / TRANSFER: recorded by staff at the desk (fines only), shown in the reader's history too
export const METHOD_LABELS = {
  CARD: 'Thẻ ngân hàng',
  EWALLET: 'Ví điện tử',
  BANK: 'Chuyển khoản ngân hàng',
  CASH: 'Tiền mặt tại quầy',
  TRANSFER: 'Chuyển khoản (thư viện xác nhận)',
}

export const formatMethod = (payment) => `${METHOD_LABELS[payment.method]}${payment.cardLast4 ? ` •••• ${payment.cardLast4}` : ''}`
