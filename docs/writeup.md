# Proof of Tomorrow

Proof of Tomorrow turns a personal promise into a time capsule backed by ETH. Users seal a public promise, choose its duration and check-in schedule, and deposit ETH into one Solidity contract. Timed cards ask whether they carried out the promise. Answers must be confirmed onchain before each response window expires; unanswered check-ins count as missed.

When the final response window ends, the capsule can be opened. Timely Yes reports earn a proportional return of the original deposit. The remainder enters the owner's personal reserve. Consecutive perfect capsules unlock bonuses from that reserve, and a 30-day cooldown provides a separate exit. Bonuses redistribute the user's own funds rather than generate returns.

The React interface reads capsule history and balances from Ethereum through ethers.js. The contract enforces deadlines, ownership, duplicate prevention, settlement, and withdrawals. It cannot verify real-world behavior: the system records self-reported accountability. Promises and answers are public, and every check-in requires a wallet transaction and gas.

A local Ethereum chain supports short examples using test ETH. Contract tests verify timing, proportional accounting, reserves, streaks, and withdrawals. Public network use requires a new deployment and practical response windows that accommodate block confirmation times.
