require("@nomicfoundation/hardhat-toolbox");

YOUR_PRIVATE_KEY = '99f72cd67125ad75c1ca1ad42643816cdef330d6db32b04aeb83c90f60b7451f'

module.exports = {
    solidity: "0.8.27",
    networks: {
        holesky: {
            url: "https://ethereum-holesky-rpc.publicnode.com",
            accounts: [YOUR_PRIVATE_KEY] // Use a private key from your MetaMask
        }
    }
};
