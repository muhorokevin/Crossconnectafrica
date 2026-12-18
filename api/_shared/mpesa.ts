// Paying straight to the NCBA Paybill. Nobody tells the website when money arrives there,
// so customers type their M-Pesa code and staff check the codes against the NCBA statement.
export const PAYBILL = { number: '880100', account: '9331550012', bank: 'NCBA' };

// Finds the transaction code in what the customer pasted: the code alone, or the whole M-Pesa message
export const mpesaCode = (raw: unknown) => {
  const words = String(raw ?? '').toUpperCase().match(/\b[A-Z0-9]{10}\b/g) || [];
  return words.find(w => /[A-Z]/.test(w) && /\d/.test(w)) || '';
};
