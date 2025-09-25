const hre = require("hardhat");

async function main() {
    const MedicineTracking = await hre.ethers.getContractFactory("MedicineTracking");
    const contract = await MedicineTracking.deploy();
    await contract.waitForDeployment();

    console.log("MedicineTracking deployed to:", contract.target);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
