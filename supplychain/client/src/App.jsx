import React, { useState, useEffect, useRef } from 'react';
import { ethers } from 'ethers';
import JsBarcode from 'jsbarcode';
import './App.css';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from './config';


function App() {
  // State variables
  const [activeTab, setActiveTab] = useState('register');
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  // Register form state
  const [medicineName, setMedicineName] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [registrationResult, setRegistrationResult] = useState(null);
  
  // Verify form state
  const [verifyCode, setVerifyCode] = useState('');
  const [verificationResult, setVerificationResult] = useState(null);
  
  // Details form state
  const [detailsCode, setDetailsCode] = useState('');
  const [medicineDetails, setMedicineDetails] = useState(null);
  
  // Refs
  const barcodeRef = useRef(null);
  
  // Connect to Ethereum wallet
  const connectWallet = async () => {
    try {
      if (window.ethereum) {
        const newProvider = new ethers.providers.Web3Provider(window.ethereum);
        await window.ethereum.request({ method: 'eth_requestAccounts' });
        const newSigner = newProvider.getSigner();
        const newContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, newSigner);
        
        setProvider(newProvider);
        setSigner(newSigner);
        setContract(newContract);
        setIsConnected(true);
      } else {
        alert("Please install MetaMask to use this application!");
      }
    } catch (error) {
      console.error("Error connecting to wallet:", error);
      alert("Error connecting to wallet: " + error.message);
    }
  };
  
  // Initialize connection on component mount
  useEffect(() => {
    connectWallet();
  }, []);
  
  // Generate barcode when registration result changes
  useEffect(() => {
    if (registrationResult && barcodeRef.current) {
      JsBarcode(barcodeRef.current, registrationResult.verificationCode, {
        format: "CODE128",
        width: 2,
        height: 100,
        displayValue: true,
        text: registrationResult.verificationCode,
        lineColor: "#000",
        background: "#fff",
        fontSize: 16,
        margin: 10
      });
    }
  }, [registrationResult]);
  
  // Register new medicine
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!contract) {
      await connectWallet();
      if (!contract) return;
    }
    
    setIsLoading(true);
    
    try {
      const tx = await contract.addMedicine(medicineName, manufacturer, batchNumber, expiryDate);
      await tx.wait();
      
      // Get verification code from event
      const receipt = await provider.getTransactionReceipt(tx.hash);
      const event = receipt.logs
        .map(log => {
          try {
            return contract.interface.parseLog(log);
          } catch (e) {
            return null;
          }
        })
        .find(event => event && event.name === 'MedicineAdded');
      
      const verificationCode = event.args.verificationCode;
      
      setRegistrationResult({
        verificationCode,
        name: medicineName,
        manufacturer,
        batchNumber,
        expiryDate
      });
    } catch (error) {
      console.error("Error registering medicine:", error);
      alert("Error registering medicine: " + error.message);
    }
    
    setIsLoading(false);
  };
  
  // Verify medicine
  const handleVerify = async (e) => {
    e.preventDefault();
    if (!contract) {
      await connectWallet();
      if (!contract) return;
    }
    
    setIsLoading(true);
    setVerificationResult(null);
    
    try {
      const isVerified = await contract.verifyMedicine(verifyCode);
      setVerificationResult({
        isVerified,
        message: isVerified 
          ? "Verification Successful! This medicine is authentic and registered on the blockchain."
          : "Verification Failed! This medicine is not found in the registry. It might be counterfeit."
      });
    } catch (error) {
      console.error("Error verifying medicine:", error);
      setVerificationResult({
        isVerified: false,
        message: "Error: " + error.message
      });
    }
    
    setIsLoading(false);
  };
  
  // Get medicine details
  const handleGetDetails = async (e) => {
    e.preventDefault();
    if (!contract) {
      await connectWallet();
      if (!contract) return;
    }
    
    setIsLoading(true);
    setMedicineDetails(null);
    
    try {
      const medicine = await contract.getMedicine(detailsCode);
      
      setMedicineDetails({
        name: medicine[0],
        manufacturer: medicine[1],
        batchNumber: medicine[2],
        expiryDate: medicine[3],
        timestamp: new Date(medicine[4].toNumber() * 1000).toLocaleString(),
        addedBy: medicine[5]
      });
    } catch (error) {
      console.error("Error fetching medicine details:", error);
      setMedicineDetails({
        error: error.message
      });
    }
    
    setIsLoading(false);
  };
  
  // Download barcode
  const handleDownloadBarcode = () => {
    if (!barcodeRef.current) return;
    
    const svgElement = barcodeRef.current;
    
    // Create a canvas element
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    
    // Get the dimensions of the SVG
    const bbox = svgElement.getBBox ? svgElement.getBBox() : { width: 300, height: 100 };
    const width = bbox.width + 40; // Add some padding
    const height = bbox.height + 40;
    
    // Set canvas dimensions
    canvas.width = width;
    canvas.height = height;
    
    // Draw white background
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, width, height);
    
    // Convert SVG to data URL
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], {type: 'image/svg+xml;charset=utf-8'});
    const url = URL.createObjectURL(svgBlob);
    
    // Create image from SVG and draw to canvas when loaded
    const img = new Image();
    img.onload = function() {
      ctx.drawImage(img, 20, 20, width - 40, height - 40);
      
      // Convert canvas to PNG and trigger download
      const link = document.createElement('a');
      link.download = 'medicine-verification-barcode.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
      
      // Clean up
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };
  
  // Clear form data
  const resetForm = () => {
    setMedicineName('');
    setManufacturer('');
    setBatchNumber('');
    setExpiryDate('');
    setRegistrationResult(null);
  };
  
  return (
    <div className="app-container">
      <h1>Supply Chain Medicine Verification System</h1>
      
      {!isConnected && (
        <div className="connect-wallet">
          <p>Please connect your wallet to use this application</p>
          <button onClick={connectWallet}>Connect Wallet</button>
        </div>
      )}
      
      <div className="tabs">
        <div 
          className={`tab ${activeTab === 'register' ? 'active' : ''}`}
          onClick={() => setActiveTab('register')}
        >
          Register Medicine
        </div>
        <div 
          className={`tab ${activeTab === 'verify' ? 'active' : ''}`}
          onClick={() => setActiveTab('verify')}
        >
          Verify Medicine
        </div>
        <div 
          className={`tab ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
        >
          Medicine Details
        </div>
      </div>
      
      <div className="card">
        {activeTab === 'register' && (
          <div className="register-tab">
            <h2>Register New Medicine</h2>
            
            {!registrationResult ? (
              <form onSubmit={handleRegister}>
                <div className="form-group">
                  <label htmlFor="name">Medicine Name:</label>
                  <input 
                    type="text" 
                    id="name" 
                    value={medicineName}
                    onChange={(e) => setMedicineName(e.target.value)}
                    required 
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="manufacturer">Manufacturer:</label>
                  <input 
                    type="text" 
                    id="manufacturer" 
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                    required 
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="batchNumber">Batch Number:</label>
                  <input 
                    type="text" 
                    id="batchNumber" 
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    required 
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="expiryDate">Expiry Date:</label>
                  <input 
                    type="text" 
                    id="expiryDate" 
                    placeholder="MM/YYYY"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    required 
                  />
                </div>
                
                <button type="submit" disabled={isLoading}>
                  {isLoading ? 'Registering...' : 'Register Medicine'}
                </button>
              </form>
            ) : (
              <div className="barcode-container">
                <h3>Registration Successful!</h3>
                <p>Use this barcode to verify the medicine authenticity:</p>
                
                <svg ref={barcodeRef}></svg>
                
                <div className="barcode-info">
                  <p><strong>Verification Code:</strong> {registrationResult.verificationCode}</p>
                  <p><strong>Medicine:</strong> {registrationResult.name}</p>
                  <p><strong>Manufacturer:</strong> {registrationResult.manufacturer}</p>
                  <p><strong>Batch Number:</strong> {registrationResult.batchNumber}</p>
                  <p><strong>Expiry Date:</strong> {registrationResult.expiryDate}</p>
                </div>
                
                <div className="button-group">
                  <button onClick={handleDownloadBarcode}>Download Barcode</button>
                  <button onClick={resetForm}>Register Another</button>
                </div>
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'verify' && (
          <div className="verify-tab">
            <h2>Verify Medicine</h2>
            
            <form onSubmit={handleVerify}>
              <div className="form-group">
                <label htmlFor="verificationCodeInput">Enter Verification Code:</label>
                <input 
                  type="text" 
                  id="verificationCodeInput" 
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  required 
                />
              </div>
              
              <button type="submit" disabled={isLoading}>
                {isLoading ? 'Verifying...' : 'Verify'}
              </button>
            </form>
            
            {verificationResult && (
              <div className={`result ${verificationResult.isVerified ? 'success' : 'error'}`}>
                <p>{verificationResult.message}</p>
              </div>
            )}
          </div>
        )}
        
        {activeTab === 'details' && (
          <div className="details-tab">
            <h2>Get Medicine Details</h2>
            
            <form onSubmit={handleGetDetails}>
              <div className="form-group">
                <label htmlFor="detailsCodeInput">Enter Verification Code:</label>
                <input 
                  type="text" 
                  id="detailsCodeInput" 
                  value={detailsCode}
                  onChange={(e) => setDetailsCode(e.target.value)}
                  required 
                />
              </div>
              
              <button type="submit" disabled={isLoading}>
                {isLoading ? 'Fetching Details...' : 'Get Details'}
              </button>
            </form>
            
            {medicineDetails && (
              <div className="medicine-details">
                {medicineDetails.error ? (
                  <p className="error">Error: {medicineDetails.error}</p>
                ) : (
                  <>
                    <h3>Medicine Information</h3>
                    <p><strong>Medicine Name:</strong> {medicineDetails.name}</p>
                    <p><strong>Manufacturer:</strong> {medicineDetails.manufacturer}</p>
                    <p><strong>Batch Number:</strong> {medicineDetails.batchNumber}</p>
                    <p><strong>Expiry Date:</strong> {medicineDetails.expiryDate}</p>
                    <p><strong>Registered On:</strong> {medicineDetails.timestamp}</p>
                    <p><strong>Registered By:</strong> {medicineDetails.addedBy}</p>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;