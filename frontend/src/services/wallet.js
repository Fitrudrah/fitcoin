import { ethers } from 'ethers';
import api from './api';

export class WalletService {
  static async connectMetaMask() {
    if (!window.ethereum) {
      throw new Error('MetaMask not installed');
    }

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const signer = await provider.getSigner();
      const address = accounts[0];

      return { provider, signer, address };
    } catch (error) {
      throw new Error(`Connection failed: ${error.message}`);
    }
  }

  static async authenticateWallet(address, signer) {
    try {
      const challengeRes = await api.post('/auth/challenge', { address });
      const { challenge } = challengeRes.data;

      const signature = await signer.signMessage(challenge);

      const verifyRes = await api.post('/auth/verify', {
        address,
        challenge,
        signature,
      });

      const { access_token } = verifyRes.data;
      localStorage.setItem('authToken', access_token);
      localStorage.setItem('walletAddress', address);

      return access_token;
    } catch (error) {
      throw new Error(`Authentication failed: ${error.message}`);
    }
  }

  static disconnect() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('walletAddress');
  }

  static isConnected() {
    return !!localStorage.getItem('authToken');
  }

  static getAddress() {
    return localStorage.getItem('walletAddress');
  }
}