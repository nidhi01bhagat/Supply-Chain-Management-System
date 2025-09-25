// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract MedicineTracking {
    struct Medicine {
        string name;
        string manufacturer;
        string batchNumber;
        string expiryDate;
        uint256 timestamp;
        address addedBy;
        bool exists;
        string verificationCode;
    }

    mapping(string => Medicine) private medicines;

    event MedicineAdded(
        string verificationCode,
        string name,
        string manufacturer
    );

    function generateVerificationCode(
        string memory name,
        string memory manufacturer,
        string memory batchNumber
    ) private view returns (string memory) {
        bytes32 hash = keccak256(
            abi.encodePacked(name, manufacturer, batchNumber, block.timestamp, msg.sender)
        );
        bytes memory code = new bytes(10);
        bytes memory charset = "0123456789ABCDEF";
        for (uint i = 0; i < 10; i++) {
            code[i] = charset[uint8(hash[i]) % 16];
        }
        return string(code);
    }

    function addMedicine(
        string memory name,
        string memory manufacturer,
        string memory batchNumber,
        string memory expiryDate
    ) public returns (string memory) {
        require(bytes(name).length > 0, "Name cannot be empty");
        require(bytes(manufacturer).length > 0, "Manufacturer cannot be empty");
        require(bytes(batchNumber).length > 0, "Batch number cannot be empty");
        require(bytes(expiryDate).length > 0, "Expiry date cannot be empty");

        string memory verificationCode = generateVerificationCode(name, manufacturer, batchNumber);
        require(!medicines[verificationCode].exists, "Please try again (collision)");

        medicines[verificationCode] = Medicine({
            name: name,
            manufacturer: manufacturer,
            batchNumber: batchNumber,
            expiryDate: expiryDate,
            timestamp: block.timestamp,
            addedBy: msg.sender,
            exists: true,
            verificationCode: verificationCode
        });

        emit MedicineAdded(verificationCode, name, manufacturer);

        return verificationCode;
    }

    function getMedicine(string memory verificationCode) public view returns (
        string memory name,
        string memory manufacturer,
        string memory batchNumber,
        string memory expiryDate,
        uint256 timestamp,
        address addedBy
    ) {
        require(medicines[verificationCode].exists, "Medicine not found");

        Medicine memory medicine = medicines[verificationCode];
        return (
            medicine.name,
            medicine.manufacturer,
            medicine.batchNumber,
            medicine.expiryDate,
            medicine.timestamp,
            medicine.addedBy
        );
    }
    
    function verifyMedicine(string memory verificationCode) public view returns (bool) {
        return medicines[verificationCode].exists;
    }
}