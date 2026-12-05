# Proof of Tomorrow

A time capsule is a promise backed by ETH. Users choose a duration, check-in interval, and response window. The single TimeCapsule contract handles the entire lifecycle.

1. Connect a wallet and seal “I promise to tidy my room” with 0.001 local test ETH.
2. Choose 60 seconds, 15-second intervals, and a 10-second response window.
3. At 15, 30, 45, and 60 seconds, show the expiring Yes/No card and approve transactions promptly.
4. Deliberately miss or answer No once to demonstrate proportional returns.
5. After 70 seconds, open the capsule. Three Yes reports earn 75% of the deposit; 25% enters the personal reserve.
6. Withdraw earned ETH. A subsequent perfect capsule can release a bonus from the reserve. The reserve also has a 30-day exit.

Explain: self-reporting relies on honesty; the chain enforces timing and custody. Every check-in is a transaction. Bonuses come from the user's own reserve, not outside income. The local blockchain uses valueless test ETH; the same contract can be newly deployed to Sepolia with longer windows.
