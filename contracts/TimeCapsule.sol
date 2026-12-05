pragma solidity ^0.8.24;

contract TimeCapsule {
    uint256 public constant COOLDOWN = 30 days;
    struct Capsule {
        address owner;
        string title;
        uint256 deposit;
        uint256 start;
        uint256 interval;
        uint256 window;
        uint256 count;
        uint256 yesCount;
        bool settled;
    }
    Capsule[] private promises;
    mapping(uint256 => mapping(uint256 => uint8)) public reports;
    mapping(address => uint256[]) private owned;
    mapping(address => uint256) public available;
    mapping(address => uint256) public reserve;
    mapping(address => uint256) public reserveUnlockAt;
    mapping(address => uint256) public streak;
    mapping(address => uint256) public active;
    bool private entered;
    event Created(uint256 indexed id, address indexed owner);
    event CheckedIn(uint256 indexed id, uint256 indexed index, bool completed);
    event Settled(uint256 indexed id, uint256 earned, uint256 reserved, uint256 bonus);
    event Withdrawn(address indexed owner, uint256 amount);
    modifier guarded() { require(!entered, "Reentrancy"); entered = true; _; entered = false; }

    function createCapsule(string calldata title, uint256 interval, uint256 count, uint256 window) external payable returns (uint256 id) {
        require(active[msg.sender] == 0, "Settle your active promise first");
        require(bytes(title).length > 0 && bytes(title).length <= 160, "Invalid title");
        require(interval >= 15 && count > 0 && count <= 100 && window > 0 && window <= interval, "Invalid schedule");
        require(interval * count <= 365 days && msg.value >= count, "Invalid duration or deposit");
        id = promises.length;
        promises.push(Capsule(msg.sender,title,msg.value,block.timestamp,interval,window,count,0,false));
        owned[msg.sender].push(id); active[msg.sender] = id + 1;
        emit Created(id,msg.sender);
    }
    function checkIn(uint256 id, uint256 index, bool completed) external {
        Capsule storage p = promises[id];
        require(p.owner == msg.sender && !p.settled, "Not your active promise");
        require(index < p.count && reports[id][index] == 0, "Invalid or duplicate report");
        uint256 opens = p.start + (index + 1) * p.interval;
        require(block.timestamp >= opens && block.timestamp < opens + p.window, "Outside response window");
        reports[id][index] = completed ? 1 : 2;
        if (completed) p.yesCount++;
        emit CheckedIn(id,index,completed);
    }
    function openCapsule(uint256 id) external {
        Capsule storage p = promises[id];
        require(!p.settled, "Already settled");
        require(block.timestamp >= p.start + p.interval * p.count + p.window, "Promise still running");
        p.settled = true; active[p.owner] = 0;
        uint256 earned = p.deposit * p.yesCount / p.count;
        uint256 withheld = p.deposit - earned;
        uint256 bonus;
        if (p.yesCount == p.count) {
            streak[p.owner]++;
            uint256 rate = streak[p.owner] > 5 ? 5 : streak[p.owner];
            bonus = p.deposit * rate / 10;
            if (bonus > reserve[p.owner]) bonus = reserve[p.owner];
            reserve[p.owner] -= bonus;
        } else { streak[p.owner] = 0; }
        available[p.owner] += earned + bonus;
        if (withheld > 0) {
            if (reserve[p.owner] == 0) reserveUnlockAt[p.owner] = block.timestamp + COOLDOWN;
            reserve[p.owner] += withheld;
        }
        emit Settled(id,earned,withheld,bonus);
    }
    function releaseReserve() external {
        require(reserve[msg.sender] > 0 && block.timestamp >= reserveUnlockAt[msg.sender], "Reserve still locked");
        available[msg.sender] += reserve[msg.sender];
        reserve[msg.sender] = 0; reserveUnlockAt[msg.sender] = 0;
    }
    function withdraw() external guarded {
        uint256 amount = available[msg.sender]; require(amount > 0, "Nothing to withdraw");
        available[msg.sender] = 0;
        (bool ok,) = payable(msg.sender).call{value:amount}(""); require(ok,"Transfer failed");
        emit Withdrawn(msg.sender,amount);
    }
    function getCapsule(uint256 id) external view returns (Capsule memory) { return promises[id]; }
    function getOwnedIds(address owner) external view returns (uint256[] memory) { return owned[owner]; }
}
